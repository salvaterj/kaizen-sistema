import type { Prisma } from "@prisma/client";
import Link from "next/link";
import { z } from "zod";
import { db } from "~/server/db";
import { diaUtc, hojeLisboa, UM_DIA } from "../calendario/datas";
import { data, dataPt, membroAtual } from "../dossies/lib";
import { apagarTarefa, concluirTarefa, guardarTarefa } from "./actions";
import { filtroPrazo, prazos, separadores, situacaoTarefa, tarefasVisiveis, urlTarefas, type ContextoTarefas } from "./lib";
import { Painel } from "./painel";

const selecao = {
  id: true, titulo: true, responsavelId: true, vencimento: true, eventoId: true,
  clienteId: true, notas: true, feito: true, parentId: true,
  parent: { select: { titulo: true, responsavelId: true } },
  responsavel: { select: { nome: true } },
  evento: { select: { numero: true, ocasiao: true, cliente: { select: { nome: true } } } },
  cliente: { select: { nome: true } },
} satisfies Prisma.TarefaSelect;

type Tarefa = Prisma.TarefaGetPayload<{ select: typeof selecao }>;
type Pesquisa = ContextoTarefas & { erro?: string; guardado?: string; abrir?: string; nova?: string; subtarefa?: string };

const botao = "inline-flex min-h-11 items-center rounded-md bg-primary px-3 font-medium text-on-primary";

function Linha({
  tarefa, hoje, contexto, editar, mostrarResponsavel, membro,
}: {
  tarefa: Tarefa; hoje: Date; contexto: ContextoTarefas; editar: boolean;
  mostrarResponsavel: boolean; membro: Awaited<ReturnType<typeof membroAtual>>;
}) {
  const t = tarefa;
  const prazo = situacaoTarefa(t, hoje);
  const parent = t.parent && (membro.papel !== "LEITURA" || t.parent.responsavelId === membro.id) ? t.parent : null;
  const classePrazo = prazo === "Atrasada" ? "bg-red-bg text-red" : "bg-[var(--amber-bg)] text-[var(--amber)]";
  return (
    <li id={`tarefa-${t.id}`} className="grid scroll-mt-20 grid-cols-[auto_1fr] items-start gap-x-3 gap-y-1 py-2.5 sm:grid-cols-[auto_1fr_auto]">
      {editar ? (
        <form action={concluirTarefa.bind(null, contexto)}>
          <input type="hidden" name="id" value={t.id} />
          <input type="hidden" name="feito" value={t.feito ? "0" : "1"} />
          <button
            className="grid size-8 place-items-center rounded-md border border-line bg-surface font-semibold text-[var(--ok)]"
            aria-label={`${t.feito ? "Reabrir" : "Concluir"} ${t.titulo}`}
          >
            {t.feito ? "✓" : <span className="size-3 rounded-sm border border-current text-muted" />}
          </button>
        </form>
      ) : <span aria-hidden>{t.feito ? "✓" : "○"}</span>}
      <div className="min-w-0">
        {editar
          ? <Link href={urlTarefas({ ...contexto, abrir: t.id })} scroll={false} className={`font-medium hover:underline ${t.feito ? "text-muted line-through" : ""}`}>{t.titulo}</Link>
          : <span className={t.feito ? "text-muted line-through" : "font-medium"}>{t.titulo}</span>}
        <p className="text-sm text-muted">
          {[
            parent && `Subtarefa de ${parent.titulo}`,
            mostrarResponsavel && t.responsavel.nome,
            t.vencimento ? dataPt(t.vencimento) : "Sem prazo",
            t.evento && `#${t.evento.numero} · ${t.evento.ocasiao ?? "Evento"} · ${t.evento.cliente.nome}`,
            !t.evento && t.cliente?.nome,
          ].filter(Boolean).join(" · ")}
        </p>
      </div>
      <div className="col-start-2 flex flex-wrap items-center gap-2 text-xs sm:col-start-3">
        {prazo && <span className={`rounded-md px-2 py-1 font-medium ${classePrazo}`}>{prazo}</span>}
        {t.eventoId && <Link className="rounded-md border border-line px-2 py-1" href={`/dossies/${t.eventoId}`}>Dossiê</Link>}
        {t.clienteId && <Link className="rounded-md border border-line px-2 py-1" href={`/clientes/${t.clienteId}`}>Cliente</Link>}
        {editar && !t.parentId && !t.feito && (
          <Link href={urlTarefas({ ...contexto, subtarefa: t.id })} scroll={false} className="rounded-md border border-line px-2 py-1">+ Subtarefa</Link>
        )}
      </div>
    </li>
  );
}

async function Formulario({
  tarefa, parent, contexto, membro, hoje, erro,
}: {
  tarefa?: Tarefa; parent?: Tarefa; contexto: ContextoTarefas; membro: Awaited<ReturnType<typeof membroAtual>>; hoje: string; erro?: string;
}) {
  const [membros, clientes, eventos, subtarefas] = await Promise.all([
    db.membro.findMany({
      where: { OR: [{ ativo: true }, ...(tarefa ? [{ id: tarefa.responsavelId }] : [])] },
      select: { id: true, nome: true, ativo: true },
      orderBy: { nome: "asc" },
    }),
    db.cliente.findMany({
      where: { OR: [{ apagadoEm: null }, ...(tarefa?.clienteId ? [{ id: tarefa.clienteId }] : [])] },
      select: { id: true, nome: true },
      orderBy: { nome: "asc" },
    }),
    db.evento.findMany({
      select: { id: true, numero: true, ocasiao: true, cliente: { select: { nome: true } } },
      orderBy: { numero: "desc" },
    }),
    tarefa ? db.tarefa.findMany({
      where: { parentId: tarefa.id, ...tarefasVisiveis(membro) },
      select: { id: true, titulo: true, feito: true, responsavel: { select: { nome: true } } },
      orderBy: { criadoEm: "asc" },
    }) : [],
  ]);
  const fechar = urlTarefas({ ...contexto });
  const clienteInicial = tarefa?.clienteId ?? parent?.clienteId ?? contexto.cliente ?? "";
  const eventoInicial = tarefa?.eventoId ?? parent?.eventoId ?? contexto.evento ?? "";
  const mensagem = erro === "subtarefas" ? "Apague primeiro as subtarefas desta tarefa." : "Verifique os dados da tarefa e as ligações ao cliente e ao dossiê.";
  return (
    <Painel fechar={fechar} titulo={tarefa ? "Editar tarefa" : parent ? `Subtarefa de ${parent.titulo}` : "Nova tarefa"}>
      {erro && <p role="alert" className="mb-4 rounded-md bg-red-bg p-3 text-red">{mensagem}</p>}
      <form action={guardarTarefa.bind(null, contexto)} className="form-seccoes">
        {tarefa && <input type="hidden" name="id" value={tarefa.id} />}
        {parent && <input type="hidden" name="parentId" value={parent.id} />}
        <h3 className="grupo">Tarefa e prazo</h3>
        <label className="campo cheio">Tarefa
          <input name="titulo" required maxLength={200} defaultValue={tarefa?.titulo} />
        </label>
        <label className="campo">Responsável
          <select name="responsavelId" required defaultValue={tarefa?.responsavelId ?? parent?.responsavelId ?? membro.id}>
            {membros.map((m) => <option key={m.id} value={m.id}>{m.nome}{m.ativo ? "" : " (inativo)"}</option>)}
          </select>
        </label>
        <label className="campo">Vencimento
          <input type="date" name="vencimento" defaultValue={tarefa ? data(tarefa.vencimento) : hoje} />
        </label>
        <h3 className="grupo">Ligações</h3>
        <label className="campo">Evento (dossiê)
          <select name="eventoId" defaultValue={eventos.some((e) => e.id === eventoInicial) ? eventoInicial : ""}>
            <option value="">Sem evento</option>
            {eventos.map((e) => <option key={e.id} value={e.id}>#{e.numero} · {e.ocasiao ?? "Evento"} · {e.cliente.nome}</option>)}
          </select>
        </label>
        <label className="campo">Cliente
          <select name="clienteId" defaultValue={clientes.some((c) => c.id === clienteInicial) ? clienteInicial : ""}>
            <option value="">Sem cliente</option>
            {clientes.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
          </select>
        </label>
        <label className="campo cheio">Notas<textarea name="notas" maxLength={5000} defaultValue={tarefa?.notas ?? ""} /></label>
        {subtarefas.length > 0 && (
          <section className="col-span-full">
            <h3 className="secao-rotulo">Subtarefas</h3>
            <ul className="space-y-1 text-sm">
              {subtarefas.map((s) => (
                <li key={s.id}>
                  <Link className="underline" href={urlTarefas({ ...contexto, abrir: s.id })} scroll={false}>{s.titulo}</Link>
                  {` · ${s.responsavel.nome}`}{s.feito && " · Concluída"}
                </li>
              ))}
            </ul>
          </section>
        )}
        <div className="rodape-form">
          <Link href={fechar} replace scroll={false}>Cancelar</Link>
          <button type="submit">Guardar tarefa</button>
        </div>
      </form>
      {tarefa && (
        <details className="mt-6 border-t border-line pt-3 text-red">
          <summary className="cursor-pointer">Apagar tarefa</summary>
          <form action={apagarTarefa.bind(null, { ...contexto, abrir: tarefa.id })} className="mt-2 flex flex-wrap items-center gap-3">
            <input type="hidden" name="id" value={tarefa.id} />
            <p>Confirma que quer apagar esta tarefa?</p>
            <button className="rounded-md bg-red-bg px-3 py-2 font-medium">Confirmar</button>
          </form>
        </details>
      )}
    </Painel>
  );
}

export default async function Tarefas({ searchParams }: { searchParams: Promise<Pesquisa> }) {
  const [membro, params] = await Promise.all([membroAtual(), searchParams]);
  const editar = membro.papel !== "LEITURA";
  const tab = params.tab === "feitas" || (editar && params.tab === "equipa") ? params.tab : "minhas";
  const prazo = tab !== "feitas" && prazos.some(([chave]) => chave === params.prazo) ? params.prazo : undefined;
  const diaFiltro = z.iso.date().safeParse(params.dia).data;
  const contexto = { tab, prazo, dia: diaFiltro, evento: params.evento, cliente: params.cliente };
  const hoje = hojeLisboa();
  const dia = diaUtc(hoje);
  const visiveis = tarefasVisiveis(membro);
  const associadas = {
    ...(params.evento ? { eventoId: params.evento } : {}),
    ...(params.cliente ? { OR: [{ clienteId: params.cliente }, { evento: { clienteId: params.cliente } }] } : {}),
    ...(diaFiltro ? { vencimento: diaUtc(diaFiltro) } : {}),
  };
  const abertas = { ...visiveis, ...associadas, ...(tab === "minhas" ? { responsavelId: membro.id } : {}), feito: false };
  const equipa = tab === "equipa";
  const alvo = editar ? params.abrir || params.subtarefa : undefined;
  const ordem: Prisma.TarefaOrderByWithRelationInput[] = [
    tab === "feitas" ? { feitoEm: { sort: "desc", nulls: "last" } } : { vencimento: "asc" },
    { criadoEm: "desc" },
  ];
  const [tarefas, membros, ultimosSeteDias, pendentes, selecionada] = await Promise.all([
    db.tarefa.findMany({
      where: tab === "feitas"
        ? { ...visiveis, ...associadas, feito: true }
        : { ...abertas, AND: [filtroPrazo(prazo, dia)] },
      orderBy: ordem,
      take: tab === "feitas" ? 50 : undefined,
      select: selecao,
    }),
    equipa ? db.membro.findMany({
      where: membro.papel !== "LEITURA" ? {} : { id: membro.id },
      select: { id: true, nome: true, funcao: true, ativo: true },
      orderBy: { nome: "asc" },
    }) : [],
    equipa ? db.tarefa.groupBy({
      by: ["responsavelId"],
      where: { ...visiveis, ...associadas, feito: true, feitoEm: { gte: new Date(dia.getTime() - 7 * UM_DIA) } },
      _count: { _all: true },
    }) : [],
    equipa ? db.tarefa.findMany({ where: abertas, select: { responsavelId: true, vencimento: true } }) : [],
    alvo ? db.tarefa.findFirst({ where: { id: alvo, ...visiveis }, select: selecao }) : null,
  ]);

  const subtarefa = params.subtarefa && selecionada && !selecionada.feito && !selecionada.parentId ? selecionada : undefined;
  const tarefa = params.abrir ? selecionada ?? undefined : undefined;
  const abrir = editar && (params.nova === "1" || tarefa || subtarefa);
  const linhas = (lista: Tarefa[], vazio: string) => lista.length ? (
    <ul className="divide-y divide-line">
      {lista.map((t) => <Linha key={t.id} tarefa={t} hoje={dia} contexto={contexto} membro={membro} editar={editar} mostrarResponsavel={tab === "feitas"} />)}
    </ul>
  ) : <p className="text-sm text-muted">{vazio}</p>;

  return (
    <main>
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1>Tarefas</h1>
        {editar && <Link href={urlTarefas({ ...contexto, nova: "1" })} scroll={false} className={botao}>Nova tarefa</Link>}
      </header>
      {params.guardado && <p role="status" className="mt-3 text-sm text-[var(--ok)]">Alteração guardada.</p>}
      {(params.erro && !abrir || alvo && !selecionada) && (
        <p role="alert" className="mt-3 rounded-md bg-red-bg p-3 text-red">
          {params.erro === "subtarefas" ? "Apague primeiro as subtarefas desta tarefa." :
            params.erro === "acesso" || !selecionada && alvo ? "Esta tarefa não está disponível para a sua conta." : "Verifique os dados da tarefa."}
        </p>
      )}
      <nav className="work-tabs" aria-label="Listas de tarefas">
        {separadores.filter(([chave]) => editar || chave !== "equipa").map(([chave, nome]) => (
          <Link key={chave} href={urlTarefas({ ...contexto, tab: chave, prazo: undefined })} aria-current={tab === chave ? "page" : undefined}>{nome}</Link>
        ))}
      </nav>
      {(tab !== "feitas" || diaFiltro || params.evento || params.cliente) && (
        <nav className="filtros mb-4" aria-label="Filtrar tarefas">
          {tab !== "feitas" && (
            <>
              <Link href={urlTarefas({ ...contexto, prazo: undefined })} aria-pressed={!prazo}>Todos os prazos</Link>
              {prazos.map(([chave, nome]) => (
                <Link key={chave} href={urlTarefas({ ...contexto, prazo: chave })} aria-pressed={prazo === chave}>{nome}</Link>
              ))}
            </>
          )}
          {params.evento && <Link href={urlTarefas({ ...contexto, evento: undefined })}>Limpar filtro de dossiê ×</Link>}
          {params.cliente && <Link href={urlTarefas({ ...contexto, cliente: undefined })}>Limpar filtro de cliente ×</Link>}
          {diaFiltro && <Link href={urlTarefas({ ...contexto, dia: undefined })}>{dataPt(diaUtc(diaFiltro))} ×</Link>}
        </nav>
      )}
      {equipa ? (
        <div className="grid items-start gap-3 lg:grid-cols-2 xl:grid-cols-3">
          {membros.filter((m) => m.ativo || pendentes.some((t) => t.responsavelId === m.id)).map((m) => {
            const porMembro = pendentes.filter((t) => t.responsavelId === m.id);
            const atrasadas = porMembro.filter((t) => t.vencimento && t.vencimento < dia).length;
            const feitas = ultimosSeteDias.find((t) => t.responsavelId === m.id)?._count._all ?? 0;
            return (
              <section key={m.id} className="rounded-lg bg-surface p-4 shadow-elev">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2>{m.nome}{m.ativo ? "" : " (inativo)"}</h2>
                  {atrasadas > 0 && <span className="rounded-md bg-red-bg px-2 py-1 text-xs font-medium text-red">{atrasadas} {atrasadas === 1 ? "atrasada" : "atrasadas"}</span>}
                </div>
                <p className="my-2 text-sm text-muted">{[m.funcao, `${porMembro.length} em aberto`, `${feitas} concluídas nos últimos 7 dias`].filter(Boolean).join(" · ")}</p>
                {linhas(tarefas.filter((t) => t.responsavelId === m.id), "Sem tarefas para mostrar.")}
              </section>
            );
          })}
        </div>
      ) : (
        <section className="rounded-lg bg-surface px-4 py-2 shadow-elev">
          {linhas(tarefas, tab === "feitas" ? "Ainda sem tarefas concluídas." : "Sem tarefas para mostrar.")}
        </section>
      )}
      {abrir && <Formulario key={tarefa?.id ?? subtarefa?.id ?? "nova"} tarefa={tarefa} parent={subtarefa} contexto={contexto} membro={membro} hoje={diaFiltro ?? hoje} erro={params.erro} />}
    </main>
  );
}
