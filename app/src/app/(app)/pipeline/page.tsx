import type { Etapa, Prisma } from "@prisma/client";
import Link from "next/link";
import { redirect } from "next/navigation";
import { etapaAberta, probabilidadesEtapa, resumoPipeline } from "~/server/calc/pipeline";
import { num } from "~/server/calc/numero";
import { db } from "~/server/db";
import { diaUtc, hojeLisboa } from "../calendario/datas";
import { data, dataPt, listasDossie, membroAtual } from "../dossies/lib";
import { Painel } from "../tarefas/painel";
import { apagarOportunidade, criarDossie, guardarOportunidade, moverOportunidade } from "./actions";
import { etapas, euros, percentagem, situacaoFollowUp, urlPipeline } from "./lib";
import { Quadro } from "./quadro";

const relacoes = {
  cliente: { select: { nome: true, apagadoEm: true } },
  parceiro: { select: { nome: true } },
  evento: { select: { id: true, numero: true } },
} satisfies Prisma.OportunidadeInclude;

type Oportunidade = Prisma.OportunidadeGetPayload<{ include: typeof relacoes }>;
type Pesquisa = {
  erro?: string;
  guardado?: string;
  apagado?: string;
  novo?: string;
  editar?: string;
  apagar?: string;
  perder?: string;
  dossie?: string;
  ganho?: string;
};

const principal = "inline-flex min-h-11 items-center rounded-md bg-primary px-3 font-medium text-on-primary";
const botaoCartao = "inline-flex min-h-8 items-center rounded-md border border-line px-2 text-xs hover:border-muted sm:min-h-7";

function nomeLead(p: Oportunidade) {
  return p.cliente?.nome ?? p.nomeLead ?? "Lead sem nome";
}

function urlNovoCliente(p: Oportunidade) {
  return `/clientes/novo?${new URLSearchParams({ nome: p.nomeLead ?? "", oportunidade: p.id })}`;
}

function Rodape({ acao, cancelar = "/pipeline" }: { acao: string; cancelar?: string }) {
  return (
    <div className="rodape-form">
      <Link href={cancelar} replace scroll={false}>Cancelar</Link>
      <button type="submit">{acao}</button>
    </div>
  );
}

function Erro({ erro }: { erro?: string }) {
  if (!erro) return null;
  const mensagem = erro === "motivo" ? "Indique o motivo da perda." :
    erro === "alterado" ? "A oportunidade foi alterada ou apagada. Reveja os dados antes de continuar." :
      "Verifique os campos e as ligações do formulário.";
  return <p role="alert" className="my-3 rounded-md bg-red-bg p-3 text-red">{mensagem}</p>;
}

async function FormularioLead({ p, hoje, atual, erro }: { p?: Oportunidade; hoje: string; atual: string; erro?: string }) {
  const [clientes, membros, parceiros, eventos] = await Promise.all([
    db.cliente.findMany({
      where: { OR: [{ apagadoEm: null }, ...(p?.clienteId ? [{ id: p.clienteId }] : [])] },
      orderBy: { nome: "asc" },
      select: { id: true, nome: true, apagadoEm: true },
    }),
    db.membro.findMany({
      where: { OR: [{ ativo: true }, ...(p?.prospectouId ? [{ id: p.prospectouId }] : [])] },
      orderBy: { nome: "asc" },
      select: { id: true, nome: true, ativo: true },
    }),
    db.parceiro.findMany({ orderBy: { nome: "asc" }, select: { id: true, nome: true } }),
    db.evento.findMany({
      where: { OR: [{ oportunidade: null }, ...(p?.eventoId ? [{ id: p.eventoId }] : [])] },
      orderBy: { dataInicio: "desc" },
      select: { id: true, numero: true, cliente: { select: { nome: true } } },
    }),
  ]);
  return (
    <Painel titulo={p ? `Oportunidade n.º ${p.numero}` : "Novo lead"} fechar="/pipeline">
      <Erro erro={erro} />
      {p && (
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <Link href={`/modelos/escrever?${new URLSearchParams({ oportunidade: p.id })}`} className={botaoCartao}>
            Escrever mensagem
          </Link>
          {!p.clienteId && <Link href={urlNovoCliente(p)} className={botaoCartao}>Criar cliente e associar à oportunidade</Link>}
          <Link href={urlPipeline({ apagar: p.id })} replace scroll={false} className={`${botaoCartao} text-red`}>Apagar</Link>
        </div>
      )}
      <form action={guardarOportunidade} className="form-seccoes">
        {p && (
          <>
            <input type="hidden" name="id" value={p.id} />
            <input type="hidden" name="clienteAnterior" value={p.clienteId ?? ""} />
            <input type="hidden" name="eventoAnterior" value={p.eventoId ?? ""} />
            <input type="hidden" name="etapaAnterior" value={p.etapa} />
          </>
        )}
        <h3 className="grupo">Cliente e origem</h3>
        <label className="campo">Cliente
          <select name="clienteId" defaultValue={p?.clienteId ?? ""}>
            <option value="">Sem ficha de cliente</option>
            {clientes.map((c) => <option key={c.id} value={c.id}>{c.nome}{c.apagadoEm ? " (arquivado)" : ""}</option>)}
          </select>
        </label>
        <label className="campo">Nome do lead
          <input name="nomeLead" maxLength={5000} defaultValue={p?.nomeLead ?? ""} />
        </label>
        <label className="campo">Quem prospectou
          <select name="prospectouId" defaultValue={p ? p.prospectouId ?? "" : atual}>
            <option value="">Por indicar</option>
            {membros.map((m) => <option key={m.id} value={m.id}>{m.nome}{m.ativo ? "" : " (inativo)"}</option>)}
          </select>
        </label>
        <label className="campo">Origem<input name="origem" maxLength={5000} defaultValue={p?.origem ?? ""} /></label>
        <label className="campo">Parceiro
          <select name="parceiroId" defaultValue={p?.parceiroId ?? ""}>
            <option value="">Nenhum</option>
            {parceiros.map((parceiro) => <option key={parceiro.id} value={parceiro.id}>{parceiro.nome}</option>)}
          </select>
        </label>
        <h3 className="grupo">Evento</h3>
        <label className="campo">Tipo de evento<input name="tipoEvento" maxLength={5000} defaultValue={p?.tipoEvento ?? ""} /></label>
        <label className="campo">Data do evento<input name="dataEvento" type="date" defaultValue={data(p?.dataEvento ?? null)} /></label>
        <label className="campo">N.º de pessoas<input name="pessoas" type="number" min="0" max="999999" defaultValue={p?.pessoas ?? ""} /></label>
        <label className="campo">Valor proposto (€)
          <input name="valor" type="number" min="0" max="99999999.99" step="0.01" defaultValue={p?.valor?.toString() ?? ""} />
        </label>
        <label className="campo cheio">Dossiê associado
          <select name="eventoId" defaultValue={p?.eventoId ?? ""}>
            <option value="">Nenhum</option>
            {eventos.map((e) => <option key={e.id} value={e.id}>#{e.numero} · {e.cliente.nome}</option>)}
          </select>
        </label>
        <h3 className="grupo">Acompanhamento</h3>
        <label className="campo">Data de entrada<input name="entrada" type="date" required defaultValue={data(p?.entrada ?? null) || hoje} /></label>
        <label className="campo">Etapa
          <select name="etapa" defaultValue={p?.etapa ?? "LEAD"}>
            {etapas.map((e) => <option key={e.id} value={e.id}>{e.nome}</option>)}
          </select>
        </label>
        <label className="campo">Próximo follow-up<input name="followUp" type="date" defaultValue={data(p?.followUp ?? null)} /></label>
        <label className="campo">Motivo da perda<input name="motivoPerda" maxLength={5000} defaultValue={p?.motivoPerda ?? ""} /></label>
        <label className="campo cheio">Notas<textarea name="notas" maxLength={5000} defaultValue={p?.notas ?? ""} /></label>
        <Rodape acao="Guardar oportunidade" />
      </form>
    </Painel>
  );
}

function ConfirmarEliminacao({ p }: { p: Oportunidade }) {
  const editar = urlPipeline({ editar: p.id });
  return (
    <Painel fechar={editar} titulo="Apagar oportunidade">
      <p>Quer apagar a oportunidade n.º {p.numero} de {nomeLead(p)}?</p>
      <form action={apagarOportunidade} className="mt-4 flex flex-wrap justify-end gap-2">
        <input type="hidden" name="id" value={p.id} />
        <Link href={editar} replace scroll={false}
          className="inline-flex min-h-11 items-center rounded-md border border-line px-3">Cancelar</Link>
        <button className="min-h-11 rounded-md bg-red-bg px-3 font-semibold text-red" type="submit">Apagar oportunidade</button>
      </form>
    </Painel>
  );
}

function Movimento({ p, etapa, rotulo, children }: { p: Oportunidade; etapa: Etapa; rotulo?: string; children: string }) {
  return (
    <form action={moverOportunidade}>
      <input type="hidden" name="id" value={p.id} />
      <input type="hidden" name="de" value={p.etapa} />
      <input type="hidden" name="etapa" value={etapa} />
      <button className={botaoCartao} aria-label={rotulo} title={rotulo}>{children}</button>
    </form>
  );
}

function Cartao({ p, hoje, probabilidade }: { p: Oportunidade; hoje: Date; probabilidade: number }) {
  const aberta = etapaAberta(p.etapa);
  const posicao = etapas.findIndex((e) => e.id === p.etapa);
  const anterior = etapas[posicao - 1];
  const seguinte = etapas[posicao + 1];
  const situacao = aberta && p.followUp ? situacaoFollowUp(p.followUp, hoje) : null;
  const metadados = [
    p.tipoEvento,
    p.dataEvento && dataPt(p.dataEvento),
    p.pessoas != null && `${p.pessoas} p.`,
  ].filter(Boolean).join(" · ");
  return (
    <article data-lead={p.id} data-etapa={p.etapa} draggable className="pipeline-cartao min-w-0 break-words rounded-lg bg-surface p-3 shadow-elev">
      <Link href={urlPipeline({ editar: p.id })} scroll={false} draggable={false} className="block font-semibold hover:underline">
        {nomeLead(p)}
      </Link>
      {metadados && <p className="text-sm text-muted">{metadados}</p>}
      <p className="text-sm text-muted">
        {euros.format(num(p.valor))}{aberta && ` · ${percentagem.format(probabilidade / 100)}`}{p.parceiro && ` · via ${p.parceiro.nome}`}
      </p>
      {aberta && p.followUp && (
        <p className="mt-1 flex flex-wrap items-center gap-1 text-sm">
          Follow-up {dataPt(p.followUp)}
          {situacao && (
            <strong className={`rounded-md px-1.5 py-0.5 text-xs ${situacao === "Atrasado" ? "bg-red-bg text-red" : "bg-[var(--amber-bg)] text-[var(--amber)]"}`}>{situacao}</strong>
          )}
        </p>
      )}
      {p.etapa === "PERDIDO" && p.motivoPerda && <p className="mt-1 text-sm text-muted">Motivo da perda · {p.motivoPerda}</p>}
      <div className="mt-2 flex flex-wrap items-center gap-1">
        {anterior && p.etapa !== "PERDIDO" && (
          <Movimento p={p} etapa={anterior.id} rotulo={`Etapa anterior: ${anterior.nome}`}>‹</Movimento>
        )}
        {seguinte && etapaAberta(seguinte.id) && (
          <Movimento p={p} etapa={seguinte.id} rotulo={`Etapa seguinte: ${seguinte.nome}`}>›</Movimento>
        )}
        {aberta && (
          <>
            <Movimento p={p} etapa="GANHO">Ganho</Movimento>
            <Link href={urlPipeline({ perder: p.id })} scroll={false} className={botaoCartao}>Perdido</Link>
          </>
        )}
        {p.evento && <Link href={`/dossies/${p.evento.id}`} className={botaoCartao}>Dossiê #{p.evento.numero}</Link>}
        {!p.clienteId && <Link href={urlNovoCliente(p)} className={botaoCartao}>Criar cliente e associar à oportunidade</Link>}
        {!p.eventoId && p.clienteId && !p.cliente?.apagadoEm && p.etapa !== "PERDIDO" && (
          <Link href={urlPipeline({ dossie: p.id })} scroll={false} className={botaoCartao}>{aberta ? "Pré-dossiê" : "Criar dossiê"}</Link>
        )}
      </div>
    </article>
  );
}

function Perda({ p, erro }: { p: Oportunidade; erro?: string }) {
  return (
    <Painel fechar="/pipeline" titulo={`Marcar como perdido · ${nomeLead(p)}`}>
      <Erro erro={erro} />
      <form action={moverOportunidade} className="form-seccoes">
        <input type="hidden" name="id" value={p.id} />
        <input type="hidden" name="de" value={p.etapa} />
        <input type="hidden" name="etapa" value="PERDIDO" />
        <label className="campo cheio">Motivo da perda<textarea name="motivoPerda" maxLength={5000} required /></label>
        <Rodape acao="Marcar como perdido" />
      </form>
    </Painel>
  );
}

async function Conversao({ p, hoje, atual, erro }: { p: Oportunidade; hoje: string; atual: string; erro?: string }) {
  const [listas, membros] = await Promise.all([
    listasDossie(),
    db.membro.findMany({
      where: { OR: [{ ativo: true }, ...(p.prospectouId ? [{ id: p.prospectouId }] : [])] },
      orderBy: { nome: "asc" },
      select: { id: true, nome: true, ativo: true },
    }),
  ]);
  const ocasioes = p.tipoEvento && !listas.ocasiao.includes(p.tipoEvento) ? [p.tipoEvento, ...listas.ocasiao] : listas.ocasiao;
  const acao = p.etapa === "GANHO" ? "Criar dossiê" : "Criar pré-dossiê";
  return (
    <Painel fechar="/pipeline" titulo={acao}>
      <Erro erro={erro} />
      <form action={criarDossie} className="form-seccoes">
        <input type="hidden" name="id" value={p.id} />
        <input type="hidden" name="etapa" value={p.etapa} />
        <input type="hidden" name="clienteId" value={p.clienteId ?? ""} />
        <h3 className="grupo">{nomeLead(p)}</h3>
        <label className="campo">Data de início
          <input name="dataInicio" type="date" required defaultValue={data(p.dataEvento) || hoje} />
        </label>
        <label className="campo">Data de fim<input name="dataFim" type="date" /></label>
        <label className="campo">Ocasião
          <select name="ocasiao" defaultValue={p.tipoEvento ?? ""}>
            <option value="">Por indicar</option>
            {ocasioes.map((o) => <option key={o} value={o}>{o}</option>)}
          </select>
        </label>
        <label className="campo">Quem prospectou
          <select name="prospectouId" defaultValue={p.prospectouId ?? atual}>
            <option value="">Por indicar</option>
            {membros.map((m) => <option key={m.id} value={m.id}>{m.nome}{m.ativo ? "" : " (inativo)"}</option>)}
          </select>
        </label>
        <label className="campo">N.º de pessoas<input name="pessoas" type="number" min="0" max="999999" defaultValue={p.pessoas ?? ""} /></label>
        <label className="campo">Valor proposto (€)
          <input name="valor" type="number" min="0" max="99999999.99" step="0.01" defaultValue={p.valor?.toString() ?? ""} />
        </label>
        <Rodape acao={acao} />
      </form>
    </Painel>
  );
}

function ClienteDoLead({ p }: { p: Oportunidade }) {
  return (
    <Painel fechar="/pipeline" titulo="Criar e associar cliente">
      <p>Associe um cliente a {nomeLead(p)} para criar o dossiê.</p>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <Link href={urlNovoCliente(p)} className={principal}>Criar cliente e associar à oportunidade</Link>
        <Link href={urlPipeline({ editar: p.id })} replace scroll={false} className="underline">Associar um cliente existente</Link>
      </div>
    </Painel>
  );
}

function FormularioPipeline({ params, p, hoje, atual }: { params: Pesquisa; p?: Oportunidade; hoje: string; atual: string }) {
  if (params.novo === "1" || p && params.editar === p.id) return <FormularioLead p={p} hoje={hoje} atual={atual} erro={params.erro} />;
  if (!p) return null;
  if (params.apagar === p.id) return <ConfirmarEliminacao p={p} />;
  if (params.perder === p.id && p.etapa !== "PERDIDO") return <Perda p={p} erro={params.erro} />;
  if (params.ganho === p.id && p.etapa === "GANHO" && !p.clienteId) {
    return <ClienteDoLead p={p} />;
  }
  if ((params.dossie === p.id || params.ganho === p.id && p.etapa === "GANHO") && p.cliente && !p.cliente.apagadoEm && !p.eventoId && p.etapa !== "PERDIDO") {
    return <Conversao p={p} hoje={hoje} atual={atual} erro={params.erro} />;
  }
  return null;
}

export default async function Pipeline({ searchParams }: { searchParams: Promise<Pesquisa> }) {
  const [membro, params] = await Promise.all([membroAtual(), searchParams]);
  if (membro.papel === "LEITURA") redirect("/");
  const [oportunidades, parametros] = await Promise.all([
    db.oportunidade.findMany({
      include: relacoes,
      orderBy: [{ followUp: { sort: "asc", nulls: "last" } }, { numero: "desc" }],
    }),
    db.parametro.findMany({ where: { chave: { in: etapas.map((e) => `prob_${e.id}`) } } }),
  ]);
  const hoje = hojeLisboa();
  const datas = diaUtc(hoje);
  const probabilidades = probabilidadesEtapa(parametros);
  const resumo = resumoPipeline(oportunidades, probabilidades);
  const id = params.editar || params.apagar || params.perder || params.dossie || params.ganho;
  const selecionada = oportunidades.find((p) => p.id === id);
  const formulario = FormularioPipeline({ params, p: selecionada, hoje, atual: membro.id });

  return (
    <main>
      <header className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <h1>Pipeline</h1>
        <Link href="/pipeline?novo=1" scroll={false} className={principal}>Novo lead</Link>
      </header>
      {!formulario && <Erro erro={params.erro} />}
      {params.guardado && <p role="status" className="mb-3 text-sm text-[var(--ok)]">Oportunidade guardada.</p>}
      {params.apagado && <p role="status" className="mb-3 text-sm text-[var(--ok)]">Oportunidade apagada.</p>}
      <dl className="kpis-blocos mb-3 tabular-nums">
        <div className="flex flex-col-reverse"><dt className="text-sm text-muted">Em aberto</dt><dd className="text-lg font-semibold">{resumo.abertas}</dd></div>
        <div className="flex flex-col-reverse"><dt className="text-sm text-muted">Valor em aberto</dt><dd className="text-lg font-semibold">{euros.format(resumo.valorAberto)}</dd></div>
        <div className="flex flex-col-reverse"><dt className="text-sm text-muted">Valor ponderado</dt><dd className="text-lg font-semibold">{euros.format(resumo.ponderado)}</dd></div>
        <div className="flex flex-col-reverse"><dt className="text-sm text-muted">Conversão</dt><dd className="text-lg font-semibold">{resumo.conversao === null ? "—" : percentagem.format(resumo.conversao)}</dd></div>
      </dl>
      <p className="mb-3 text-sm text-muted">Para mudar de etapa, arraste um cartão ou use os botões no cartão.</p>
      <Quadro>
        {etapas.map((etapa) => {
          const lista = oportunidades.filter((p) => p.etapa === etapa.id);
          const total = lista.reduce((soma, p) => soma + num(p.valor), 0);
          return (
            <section key={etapa.id} data-etapa-destino={etapa.id} className="pipeline-coluna rounded-lg bg-sunk p-2.5">
              <header className="mb-2 flex flex-wrap items-baseline justify-between gap-x-2">
                <h2 className="secao-rotulo">{etapa.nome}</h2>
                <p className="text-xs text-muted">{lista.length} · {euros.format(total)}</p>
              </header>
              <div className="space-y-2">
                {lista.length ? lista.map((p) => <Cartao key={p.id} p={p} hoje={datas} probabilidade={probabilidades[p.etapa]} />)
                  : <p className="px-1 text-sm text-muted">Sem oportunidades.</p>}
              </div>
            </section>
          );
        })}
      </Quadro>
      {formulario}
    </main>
  );
}
