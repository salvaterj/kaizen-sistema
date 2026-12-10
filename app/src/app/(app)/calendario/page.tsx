import type { Prisma } from "@prisma/client";
import Link from "next/link";
import { z } from "zod";
import { estadoDossie, portoesFeitos, type EstadoDossie } from "~/server/calc/evento";
import { db } from "~/server/db";
import { guardarDossie } from "../dossies/actions";
import { acessoEvento, data, dataPt, listasDossie, membroAtual } from "../dossies/lib";
import { urlTarefas } from "../tarefas/lib";
import { Painel } from "../tarefas/painel";
import { diaUtc, hojeLisboa, UM_DIA } from "./datas";
import "./calendario.css";

export const metadata = { title: "Calendário" };

const diasSemana = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];
const mesPt = new Intl.DateTimeFormat("pt-PT", { month: "long", year: "numeric", timeZone: "UTC" });
const diaPt = new Intl.DateTimeFormat("pt-PT", { dateStyle: "long", timeZone: "UTC" });
const diaAgendaPt = new Intl.DateTimeFormat("pt-PT", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
const curto = new Intl.DateTimeFormat("pt-PT", { day: "numeric", month: "short", timeZone: "UTC" });
const botao = "inline-flex min-h-11 items-center justify-center rounded-md border border-line bg-surface px-3 font-medium";
const tons: Record<EstadoDossie, string> = {
  "Pré-dossiê": "bg-sunk text-muted",
  Vendido: "bg-amber-bg text-amber",
  "Sinal recebido": "bg-ok-bg text-ok",
  Pago: "bg-ok-bg text-ok",
  Executado: "bg-sunk text-muted",
  "Pagamento pendente": "bg-red-bg text-red",
  Cancelado: "bg-sunk text-muted",
};

function urlCalendario(mes: string, meus: boolean, nova?: string) {
  const query = new URLSearchParams({ mes });
  if (meus) query.set("meus", "1");
  if (nova) query.set("nova", nova);
  return `/calendario?${query}`;
}

async function FormularioDia({ inicio, fechar, atual }: { inicio: string; fechar: string; atual: string }) {
  const [clientes, membros, listas] = await Promise.all([
    db.cliente.findMany({ where: { apagadoEm: null }, select: { id: true, nome: true }, orderBy: { nome: "asc" } }),
    db.membro.findMany({ where: { ativo: true }, select: { id: true, nome: true }, orderBy: { nome: "asc" } }),
    listasDossie(),
  ]);
  return (
    <Painel titulo="Novo dossiê · comercial" fechar={fechar}>
      {clientes.length === 0 ? (
        <p>Registe um cliente antes de criar o dossiê. <Link className="underline" href="/clientes/novo">Novo cliente</Link></p>
      ) : (
        <form action={guardarDossie} className="form-seccoes">
          <input type="hidden" name="fase" value="CONFIRMADO" />
          <h3 className="grupo">Cliente e equipa</h3>
          <label className="campo">Cliente
            <select name="clienteId" defaultValue="" required>
              <option value="">Escolher cliente…</option>
              {clientes.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
            </select>
          </label>
          <label className="campo">Quem prospectou
            <select name="prospectouId" defaultValue={atual}>
              <option value="">Por indicar</option>
              {membros.map((m) => <option key={m.id} value={m.id}>{m.nome}</option>)}
            </select>
          </label>
          <label className="campo">Chef responsável
            <select name="chefId" defaultValue="">
              <option value="">Por indicar</option>
              {membros.map((m) => <option key={m.id} value={m.id}>{m.nome}</option>)}
            </select>
          </label>
          <h3 className="grupo">Evento</h3>
          <label className="campo">Data de início<input name="dataInicio" type="date" required defaultValue={inicio} /></label>
          <label className="campo">Data de fim<input name="dataFim" type="date" /></label>
          <label className="campo">Ocasião
            <select name="ocasiao" defaultValue="">
              <option value="">Por indicar</option>
              {listas.ocasiao.map((o) => <option key={o} value={o}>{o}</option>)}
            </select>
          </label>
          <label className="campo">Horário
            <select name="horario" defaultValue="">
              <option value="">Por indicar</option>
              {listas.horario.map((o) => <option key={o} value={o}>{o}</option>)}
            </select>
          </label>
          <label className="campo">Cidade / localidade<input name="cidade" maxLength={5000} /></label>
          <label className="campo">N.º de pessoas<input name="pessoas" type="number" min="0" max="999999" /></label>
          <div className="rodape-form">
            <Link href={fechar} replace scroll={false}>Cancelar</Link>
            <button type="submit">Guardar dossiê</button>
          </div>
        </form>
      )}
    </Painel>
  );
}

function Prontidao({ marcados, total }: { marcados: number; total: number }) {
  const segmento = 100 / total;
  return (
    <svg viewBox="0 0 28 28" width="28" height="28" role="img" aria-label={`${marcados} de ${total} portões de prontidão`}>
      {Array.from({ length: total }, (_, i) => (
        <circle
          key={i}
          cx="14" cy="14" r="11" pathLength="100"
          fill="none" strokeWidth="3" strokeLinecap="round"
          stroke={i < marcados ? "var(--brass)" : "var(--line)"}
          strokeDasharray={`${segmento - 6} ${100 - segmento + 6}`}
          strokeDashoffset={-segmento * i}
          transform="rotate(-90 14 14)"
        />
      ))}
    </svg>
  );
}

type Pesquisa = { mes?: string; meus?: string; nova?: string };

export default async function Calendario({ searchParams }: { searchParams: Promise<Pesquisa> }) {
  const [membro, params] = await Promise.all([membroAtual(), searchParams]);
  const hoje = hojeLisboa();
  const diaHoje = diaUtc(hoje);
  const mesValido = /^(19\d{2}|[2-9]\d{3})-(0[1-9]|1[0-2])$/.test(params.mes ?? "") && params.mes! <= "9998-12";
  const mes = mesValido ? params.mes! : hoje.slice(0, 7);
  const primeiro = diaUtc(`${mes}-01`);
  const inicio = new Date(primeiro.getTime() - ((primeiro.getUTCDay() + 6) % 7) * UM_DIA);
  const fim = new Date(inicio.getTime() + 42 * UM_DIA);
  const desvioMes = (n: number) => new Date(Date.UTC(primeiro.getUTCFullYear(), primeiro.getUTCMonth() + n, 1));
  const fimMes = desvioMes(1);
  const editar = membro.papel !== "LEITURA";
  const meus = editar && params.meus === "1";
  const acesso: Prisma.EventoWhereInput = meus ? {
    OR: [
      { prospectouId: membro.id },
      { chefId: membro.id },
      { staffCozinha: { some: { membroId: membro.id } } },
      { staffSala: { some: { membroId: membro.id } } },
    ],
  } : acessoEvento(membro);
  const novoDia = editar && z.iso.date().safeParse(params.nova).success ? params.nova : undefined;

  const [eventos, tarefas] = await Promise.all([
    db.evento.findMany({
      where: {
        fase: { not: "CANCELADO" },
        dataInicio: { lt: fim },
        OR: [{ dataFim: { gte: inicio } }, { dataFim: null, dataInicio: { gte: inicio } }],
        AND: [acesso],
      },
      select: {
        id: true, numero: true, dataInicio: true, dataFim: true, ocasiao: true, cidade: true, horario: true, fase: true,
        cliente: { select: { nome: true } },
        chef: { select: { nome: true } },
        menuAprovado: true, grupoFeito: true, horarioAvisado: true, briefingDado: true,
        sinalRecebido: editar, pagoFinal: editar,
      },
      orderBy: [{ dataInicio: "asc" }, { numero: "asc" }],
    }),
    db.tarefa.findMany({
      where: { responsavelId: membro.id, feito: false, vencimento: { gte: inicio, lt: fim } },
      select: { id: true, titulo: true, vencimento: true },
      orderBy: [{ titulo: "asc" }, { id: "asc" }],
    }),
  ]);

  const listagem = eventos.map((evento) => {
    const estado = editar ? estadoDossie(evento, diaHoje) : evento.fase === "PRE_DOSSIE" ? "Pré-dossiê" : null;
    const feitos = portoesFeitos({ ...evento, sinalRecebido: editar && evento.sinalRecebido });
    return { ...evento, estado, feitos, rotulo: `#${evento.numero} · ${evento.ocasiao ?? "Evento"} · ${evento.cliente.nome}` };
  });
  const agenda = listagem.filter((e) => e.dataInicio < fimMes && (e.dataFim ?? e.dataInicio) >= primeiro);
  const dias = Array.from({ length: 42 }, (_, indice) => {
    const dia = new Date(inicio.getTime() + indice * UM_DIA);
    const chave = data(dia);
    return {
      dia,
      chave,
      diaDoMes: dia >= primeiro && dia < fimMes,
      eventosDoDia: listagem.filter((e) => e.dataInicio <= dia && (e.dataFim ?? e.dataInicio) >= dia),
      tarefasDoDia: tarefas.filter((t) => data(t.vencimento) === chave),
    };
  });
  const agendaPorDia = dias.filter(({ chave, diaDoMes, eventosDoDia, tarefasDoDia }) =>
    diaDoMes && (chave === hoje || eventosDoDia.length > 0 || tarefasDoDia.length > 0),
  );
  const anterior = data(desvioMes(-1)).slice(0, 7);
  const seguinte = data(fimMes).slice(0, 7);
  const fechar = urlCalendario(mes, meus);

  return (
    <main>
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="first-letter:uppercase">{mesPt.format(primeiro)}</h1>
        <nav className="flex gap-2" aria-label="Navegar por mês">
          {anterior >= "1900-01" && <Link className={botao} href={urlCalendario(anterior, meus)} aria-label="Mês anterior">‹</Link>}
          <Link className={botao} href={urlCalendario(hoje.slice(0, 7), meus)}>Hoje</Link>
          {seguinte <= "9998-12" && <Link className={botao} href={urlCalendario(seguinte, meus)} aria-label="Mês seguinte">›</Link>}
        </nav>
      </header>
      <p className="calendario-desktop my-2 text-sm text-muted">
        Os pontos assinalam as suas tarefas. {editar && "Para criar um dossiê, selecione o dia no calendário."}
      </p>
      {editar && (
        <div className="filtros mb-4">
          <Link href={urlCalendario(mes, !meus)} aria-pressed={meus}>Só onde estou na equipa</Link>
          <Link href={urlCalendario(mes, meus, hoje)} scroll={false} className="ml-auto" style={{ background: "var(--primary)", color: "var(--on-primary)" }}>Novo dossiê</Link>
        </div>
      )}
      <div className="calendario-desktop overflow-hidden rounded-lg bg-surface shadow-elev" role="region" aria-label="Calendário mensal">
        <div className="calendario-semana bg-sunk text-center text-xs text-muted">
          {diasSemana.map((nome) => <span className="py-2" key={nome}>{nome}</span>)}
        </div>
        <div className="calendario-grelha">
          {dias.map(({ dia, chave, diaDoMes, eventosDoDia, tarefasDoDia }) => {
            const dataExtenso = diaPt.format(dia);
            const rotulo = `${tarefasDoDia.length} ${tarefasDoDia.length === 1 ? "tarefa" : "tarefas"} em ${dataExtenso}`;
            const classeNumero = `inline-flex min-h-6 min-w-6 items-center justify-center rounded-md px-1 text-xs font-medium tabular-nums ${
              chave === hoje ? "bg-primary text-on-primary" : diaDoMes ? "text-ink" : "text-muted"
            }`;
            return (
              <div className={`calendario-dia ${diaDoMes ? "" : "bg-bg"}`} key={chave}>
                <div className="flex items-center gap-1">
                  {editar && z.iso.date().safeParse(chave).success ? (
                    <Link href={urlCalendario(mes, meus, chave)} scroll={false}
                      className={`${classeNumero} hover:underline`} aria-current={chave === hoje ? "date" : undefined}
                      aria-label={`Novo dossiê para ${dataExtenso}`} title={`Novo dossiê para ${dataExtenso}`}>
                      {dia.getUTCDate()}
                    </Link>
                  ) : <time className={classeNumero} dateTime={chave} aria-current={chave === hoje ? "date" : undefined}>{dia.getUTCDate()}</time>}
                  {tarefasDoDia.length > 0 && (
                    <Link
                      href={editar && tarefasDoDia.length === 1 ? urlTarefas({ abrir: tarefasDoDia[0]!.id }) : urlTarefas({ dia: chave })}
                      className="grid size-5 place-items-center"
                      aria-label={rotulo}
                      title={rotulo}
                    >
                      <span aria-hidden className="size-1.5 rounded-full bg-[var(--brass)]" />
                    </Link>
                  )}
                </div>
                {eventosDoDia.map((e) => (
                  <Link key={e.id} className={`calendario-evento hover:underline ${e.estado ? tons[e.estado] : "bg-sunk text-ink"}`}
                    href={`/dossies/${e.id}`} title={e.rotulo} aria-label={e.rotulo}>
                    {e.cliente.nome}
                  </Link>
                ))}
              </div>
            );
          })}
        </div>
      </div>
      <section className="calendario-desktop mt-5">
        <h2 className="secao-rotulo">Agenda do mês</h2>
        {agenda.length ? (
          <ul className="divide-y divide-line rounded-lg bg-surface shadow-elev">
            {agenda.map((e) => (
              <li key={e.id}>
                <Link href={`/dossies/${e.id}`} className="flex items-center justify-between gap-3 px-3 py-2.5 hover:bg-sunk">
                  <div>
                    <p className="font-medium">{e.rotulo}</p>
                    <p className="text-sm text-muted">
                      {[
                        e.dataFim && data(e.dataFim) !== data(e.dataInicio)
                          ? `${curto.format(e.dataInicio)} – ${curto.format(e.dataFim)}`
                          : dataPt(e.dataInicio),
                        e.horario, e.cidade, e.chef?.nome && `Chef ${e.chef.nome}`,
                      ].filter(Boolean).join(" · ")}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-wrap items-center justify-end gap-2">
                    {e.estado && <span className={`rounded-md px-2 py-1 text-xs font-medium ${tons[e.estado]}`}>{e.estado}</span>}
                    <Prontidao marcados={e.feitos} total={editar ? 5 : 4} />
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        ) : <p className="rounded-lg bg-surface p-4 text-sm text-muted shadow-elev">Sem eventos neste mês.</p>}
      </section>
      <section className="calendario-mobile mt-4" aria-labelledby="agenda-por-dia">
        <h2 id="agenda-por-dia" className="secao-rotulo">Agenda por dia</h2>
        {agendaPorDia.length > 0 ? (
          <div className="space-y-3">
            {agendaPorDia.map(({ dia, chave, eventosDoDia, tarefasDoDia }) => (
              <section key={chave} className="rounded-lg bg-surface shadow-elev">
                <header className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b border-line px-3 py-2">
                  <h3 className="flex flex-wrap items-center gap-2">
                    <time dateTime={chave} className="first-letter:uppercase" aria-current={chave === hoje ? "date" : undefined}>
                      {diaAgendaPt.format(dia)}
                    </time>
                    {chave === hoje && <span className="rounded-md bg-primary px-2 py-0.5 text-xs text-on-primary">Hoje</span>}
                  </h3>
                  {editar && (
                    <Link href={urlCalendario(mes, meus, chave)} scroll={false}
                      className="inline-flex min-h-11 items-center text-sm underline"
                      aria-label={`Novo dossiê para ${diaPt.format(dia)}`}>
                      Novo dossiê
                    </Link>
                  )}
                </header>
                <ul className="divide-y divide-line">
                  {eventosDoDia.map((e) => (
                    <li key={e.id}>
                      <Link href={`/dossies/${e.id}`} className="block px-3 py-2.5 hover:bg-sunk">
                        <p className="wrap-anywhere font-medium">{e.rotulo}</p>
                        <p className="wrap-anywhere text-sm text-muted">
                          {[e.horario, e.cidade, e.chef?.nome && `Chef ${e.chef.nome}`].filter(Boolean).join(" · ")}
                        </p>
                        <div className="mt-1 flex flex-wrap items-center gap-2">
                          {e.estado && <span className={`rounded-md px-2 py-1 text-xs font-medium ${tons[e.estado]}`}>{e.estado}</span>}
                          <Prontidao marcados={e.feitos} total={editar ? 5 : 4} />
                        </div>
                      </Link>
                    </li>
                  ))}
                  {tarefasDoDia.map((t) => (
                    <li key={t.id}>
                      <Link href={editar ? urlTarefas({ abrir: t.id }) : urlTarefas({ dia: chave })}
                        className="block min-h-11 px-3 py-2.5 hover:bg-sunk">
                        <span className="block text-xs text-muted">Tarefa</span>
                        <span className="wrap-anywhere font-medium">{t.titulo}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
                {!eventosDoDia.length && !tarefasDoDia.length && <p className="px-3 py-2 text-sm text-muted">Sem eventos ou tarefas.</p>}
              </section>
            ))}
          </div>
        ) : <p className="rounded-lg bg-surface p-4 text-sm text-muted shadow-elev">Sem eventos ou tarefas neste mês.</p>}
      </section>
      {novoDia && <FormularioDia key={novoDia} inicio={novoDia} fechar={fechar} atual={membro.id} />}
    </main>
  );
}
