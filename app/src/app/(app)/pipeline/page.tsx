import Link from "next/link";
import { Etapa } from "@prisma/client";
import { redirect } from "next/navigation";
import { db } from "~/server/db";
import { membroAtual } from "../dossies/lib";
import { criarDossie, guardarOportunidade } from "./actions";

export const metadata = { title: "Pipeline" };
export const dynamic = "force-dynamic";
const etapas: { id: Etapa; nome: string; prob: number }[] = [
  { id: "LEAD", nome: "Lead", prob: 10 }, { id: "PROPOSTA_ENVIADA", nome: "Proposta enviada", prob: 30 }, { id: "NEGOCIACAO", nome: "Negociação", prob: 60 }, { id: "GANHO", nome: "Ganho", prob: 100 }, { id: "PERDIDO", nome: "Perdido", prob: 0 },
];
const input = "mt-1 min-h-10 w-full rounded-md border border-line bg-surface px-3";
const button = "min-h-10 rounded-md bg-primary px-4 text-on-primary";
const fmt = (d: Date | null) => d?.toISOString().slice(0, 10) ?? "";
const moeda = (v: number) => new Intl.NumberFormat("pt-PT", { style: "currency", currency: "EUR" }).format(v);
async function carregar() {
  const [oportunidades, clientes, membros, parceiros, eventos, parametros] = await Promise.all([
    db.oportunidade.findMany({ orderBy: [{ followUp: "asc" }, { numero: "desc" }], include: { cliente: { select: { nome: true } }, parceiro: { select: { nome: true } }, evento: { select: { id: true, numero: true } } } }),
    db.cliente.findMany({ where: { apagadoEm: null }, orderBy: { nome: "asc" }, select: { id: true, nome: true } }),
    db.membro.findMany({ orderBy: { nome: "asc" }, select: { id: true, nome: true, ativo: true } }),
    db.parceiro.findMany({ orderBy: { nome: "asc" }, select: { id: true, nome: true } }),
    db.evento.findMany({ orderBy: { dataInicio: "desc" }, select: { id: true, numero: true, cliente: { select: { nome: true } } } }),
    db.parametro.findMany({ where: { chave: { in: etapas.map(e => `prob_${e.id}`) } } }),
  ]);
  return { oportunidades, clientes, membros, parceiros, eventos, parametros };
}
type Dados = Awaited<ReturnType<typeof carregar>>;
type Oportunidade = Dados["oportunidades"][number];
function Campos({ p, dados, hoje }: { p?: Oportunidade; dados: Dados; hoje: string }) {
  const { clientes, membros, parceiros, eventos } = dados;
  const opcoes = p?.cliente && !clientes.some(c => c.id === p.clienteId) ? [...clientes, { id: p.clienteId!, nome: `${p.cliente.nome} (arquivado)` }] : clientes;
  return <>
    {p && <input type="hidden" name="id" value={p.id} />}
    <div className="grid gap-3 sm:grid-cols-2">
      <label>Data de entrada<input className={input} name="entrada" type="date" required defaultValue={fmt(p?.entrada ?? null) || hoje} /></label>
      <label>Cliente<select className={input} name="clienteId" defaultValue={p?.clienteId ?? ""}><option value="">Sem cliente cadastrado</option>{opcoes.map(c => <option key={c.id} value={c.id}>{c.nome}</option>)}</select></label>
      <label>Nome do lead<input className={input} name="nomeLead" maxLength={5000} defaultValue={p?.nomeLead ?? ""} /></label>
      <label>Quem prospectou<select className={input} name="prospectouId" defaultValue={p?.prospectouId ?? ""}><option value="">Não informado</option>{membros.filter(m => m.ativo || m.id === p?.prospectouId).map(m => <option key={m.id} value={m.id}>{m.nome}{!m.ativo ? " (inativo)" : ""}</option>)}</select></label>
      <label>Origem<input className={input} name="origem" maxLength={5000} defaultValue={p?.origem ?? ""} /></label>
      <label>Parceiro<select className={input} name="parceiroId" defaultValue={p?.parceiroId ?? ""}><option value="">Nenhum</option>{parceiros.map(c => <option key={c.id} value={c.id}>{c.nome}</option>)}</select></label>
      <label>Tipo de evento<input className={input} name="tipoEvento" maxLength={5000} defaultValue={p?.tipoEvento ?? ""} /></label>
      <label>Data do evento<input className={input} name="dataEvento" type="date" defaultValue={fmt(p?.dataEvento ?? null)} /></label>
      <label>Nº pessoas<input className={input} name="pessoas" type="number" min="0" max="999999" defaultValue={p?.pessoas ?? ""} /></label>
      <label>Valor proposto (€)<input className={input} name="valor" type="number" min="0" max="99999999.99" step="0.01" defaultValue={p?.valor?.toString() ?? ""} /></label>
      <label>Etapa<select className={input} name="etapa" defaultValue={p?.etapa ?? "LEAD"}>{etapas.map(e => <option key={e.id} value={e.id}>{e.nome}</option>)}</select></label>
      <label>Próximo follow-up<input className={input} name="followUp" type="date" defaultValue={fmt(p?.followUp ?? null)} /></label>
      <label>Motivo da perda<input className={input} name="motivoPerda" maxLength={5000} defaultValue={p?.motivoPerda ?? ""} /></label>
      <label>Dossiê vinculado<select className={input} name="eventoId" defaultValue={p?.eventoId ?? ""}><option value="">Nenhum</option>{eventos.map(e => <option key={e.id} value={e.id}>#{e.numero} · {e.cliente.nome}</option>)}</select></label>
      <label className="sm:col-span-2">Notas<textarea className={input} name="notas" maxLength={5000} defaultValue={p?.notas ?? ""} /></label>
    </div><p className="mt-2 text-sm text-muted">Informe um cliente ou nome do lead. O dossiê deve pertencer ao cliente escolhido. Para marcar como perdido, indique o motivo.</p>
    <button className={`mt-4 ${button}`}>Guardar oportunidade</button>
  </>;
}
export default async function Pipeline({ searchParams }: { searchParams: Promise<{ erro?: string; guardado?: string; novo?: string }> }) {
  const membro = await membroAtual();
  if (membro.papel === "LEITURA") redirect("/");
  const params = await searchParams;
  const dados = await carregar();
  const { oportunidades, parametros } = dados;
  const hoje = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Lisbon", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  const prob = (e: typeof etapas[number]) => { const valor = parametros.find(p => p.chave === `prob_${e.id}`)?.valor; const n = valor == null || valor.trim() === "" ? NaN : Number(valor); return Number.isFinite(n) && n >= 0 && n <= 100 ? n : e.prob; };
  const abertas = oportunidades.filter(p => p.etapa !== "GANHO" && p.etapa !== "PERDIDO");
  const ganhos = oportunidades.filter(p => p.etapa === "GANHO").length, perdidos = oportunidades.filter(p => p.etapa === "PERDIDO").length;
  return <main className="mx-auto max-w-7xl px-4 py-10">
    <Link href="/" className="text-sm text-muted">← Voltar ao início</Link><h1 className="mt-4 text-4xl">Pipeline</h1>
    <p className="mt-2 text-muted">{abertas.length} em aberto · {moeda(abertas.reduce((s, p) => s + Number(p.valor ?? 0), 0))} · ponderado {moeda(abertas.reduce((s, p) => s + Number(p.valor ?? 0) * prob(etapas.find(e => e.id === p.etapa)!) / 100, 0))} · conversão {ganhos + perdidos ? `${Math.round(ganhos / (ganhos + perdidos) * 100)}%` : "—"}</p>
    {params.erro && <p role="alert" className="mt-4 rounded-md bg-red-bg p-3 text-red">Confira os dados: escolha cliente ou informe o lead, indique o motivo da perda e verifique o vínculo do dossiê.</p>}{params.guardado && <p role="status" className="mt-4 rounded-md bg-sunk p-3">Oportunidade guardada.</p>}
    <details open={params.novo === "1" || undefined} className="mt-6 rounded-lg bg-surface p-5 shadow-elev"><summary className="cursor-pointer font-medium">+ Novo lead</summary><form action={guardarOportunidade} className="mt-4"><Campos dados={dados} hoje={hoje} /></form></details>
    <div className="mt-6 grid items-start gap-4 md:grid-cols-2 xl:grid-cols-5">{etapas.map(e => { const items = oportunidades.filter(p => p.etapa === e.id); return <section key={e.id} className="rounded-lg bg-sunk p-3"><h2 className="font-semibold">{e.nome}</h2><p className="mb-3 text-sm text-muted">{items.length} · {moeda(items.reduce((s, p) => s + Number(p.valor ?? 0), 0))}</p><div className="space-y-3">{items.length === 0 && <p className="text-sm text-muted">Vazio.</p>}{items.map(p => { const aberta = e.id !== "GANHO" && e.id !== "PERDIDO"; const dias = p.followUp ? Math.round((p.followUp.getTime() - new Date(`${hoje}T00:00:00Z`).getTime()) / 86400000) : null; const situacao = dias == null ? "" : dias < 0 ? "ATRASADO" : dias === 0 ? "HOJE" : dias <= 7 ? "Esta semana" : ""; return <article key={p.id} className="rounded-md bg-surface p-3 shadow-elev"><details><summary className="cursor-pointer font-medium">{p.cliente?.nome ?? p.nomeLead ?? "Lead sem nome"} · #{p.numero}</summary><p className="mt-2 text-sm text-muted">{p.tipoEvento || "Evento por definir"}{p.dataEvento ? ` · ${p.dataEvento.toLocaleDateString("pt-PT", { timeZone: "UTC" })}` : ""}{p.pessoas != null ? ` · ${p.pessoas} pessoas` : ""}</p><p className="text-sm">{moeda(Number(p.valor ?? 0))} · {prob(e)}%{p.parceiro ? ` · via ${p.parceiro.nome}` : ""}</p>{aberta && p.followUp && <p className="mt-1 text-sm">Follow-up {p.followUp.toLocaleDateString("pt-PT", { timeZone: "UTC" })} {situacao && <strong>{situacao}</strong>}</p>}{p.etapa === "PERDIDO" && p.motivoPerda && <p className="text-sm">Motivo: {p.motivoPerda}</p>}{p.evento && <Link href={`/dossies/${p.evento.id}`} className="text-sm underline">Dossiê #{p.evento.numero}</Link>}<form action={guardarOportunidade} className="mt-4"><Campos p={p} dados={dados} hoje={hoje} /></form></details>{!p.eventoId && p.clienteId && p.etapa !== "PERDIDO" && <form action={criarDossie} className="mt-3"><input type="hidden" name="id" value={p.id} /><button className="text-sm underline">{p.etapa === "GANHO" ? "Criar dossiê" : "Criar pré-dossiê"}</button>{!p.dataEvento && <p className="text-xs text-muted">Sem data do evento, será usada a data de hoje.</p>}</form>}{!p.clienteId && <Link className="mt-3 block text-sm underline" href="/clientes/novo">Criar cliente e associar à oportunidade</Link>}</article>; })}</div></section>; })}</div>
  </main>;
}
