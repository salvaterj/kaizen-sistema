import type { Ocorrencia } from "@prisma/client";
import { db } from "~/server/db";
import { acessoOperacional, dataInput, dataPt } from "../parceiros/lib";
import { apagarOcorrencia, guardarOcorrencia } from "./actions";

export const metadata = { title: "Ocorrências" };
export const dynamic = "force-dynamic";
const input = "mt-1 min-h-10 w-full rounded-md border border-line bg-surface px-3";
const button = "min-h-10 rounded-md bg-primary px-4 text-on-primary";
type Cliente = { id: string; nome: string; codigo: string };
type Evento = { id: string; numero: number; cliente: { nome: string } };
function Campos({ ocorrencia, clientes, eventos, hoje }: { ocorrencia?: Ocorrencia; clientes: Cliente[]; eventos: Evento[]; hoje: string }) {
  return <>{ocorrencia && <input type="hidden" name="id" value={ocorrencia.id} />}<div className="grid gap-3 sm:grid-cols-2">
    <label>Data<input className={input} name="data" type="date" required defaultValue={dataInput(ocorrencia?.data) || hoje} /></label>
    <label>Cliente<select className={input} name="clienteId" defaultValue={ocorrencia?.clienteId ?? ""}><option value="">Sem cliente</option>{clientes.map(c => <option key={c.id} value={c.id}>{c.codigo} · {c.nome}</option>)}</select></label>
    <label>Serviço<select className={input} name="eventoId" defaultValue={ocorrencia?.eventoId ?? ""}><option value="">Sem serviço</option>{eventos.map(e => <option key={e.id} value={e.id}>#{e.numero} · {e.cliente.nome}</option>)}</select></label>
    <label>Tipo<input className={input} name="tipo" list="tipos-ocorrencia" required maxLength={200} defaultValue={ocorrencia?.tipo ?? ""} /></label>
    <label>Gravidade<input className={input} name="gravidade" list="gravidades" maxLength={200} defaultValue={ocorrencia?.gravidade ?? ""} /></label>
    <label>Estado<select className={input} name="estado" defaultValue={ocorrencia?.estado ?? "Aberta"}>{["Aberta", "Em curso", "Resolvida"].map(s => <option key={s}>{s}</option>)}</select></label>
    <label className="sm:col-span-2">Descrição<textarea className={input} name="descricao" required maxLength={5000} defaultValue={ocorrencia?.descricao ?? ""} /></label>
    <label className="sm:col-span-2">Ação tomada<textarea className={input} name="acao" maxLength={5000} defaultValue={ocorrencia?.acao ?? ""} /></label>
    <label>Data de resolução<input className={input} name="dataResolucao" type="date" defaultValue={dataInput(ocorrencia?.dataResolucao)} /></label>
    <label className="sm:col-span-2">Lição aprendida<textarea className={input} name="licao" maxLength={5000} defaultValue={ocorrencia?.licao ?? ""} /></label>
  </div><p className="mt-2 text-sm text-muted">Se selecionar cliente e serviço, devem corresponder. Ao resolver sem data, será usada a data de hoje; para reabrir, limpe a data de resolução.</p><button className={`mt-4 ${button}`}>Guardar ocorrência</button></>;
}
export default async function Ocorrencias({ searchParams }: { searchParams: Promise<{ estado?: string; cliente?: string; erro?: string; guardado?: string; apagado?: string }> }) {
  await acessoOperacional();
  const p = await searchParams;
  const estado = ["todas", "resolvidas", "abertas"].includes(p.estado ?? "") ? p.estado : "abertas";
  const [clientes, eventos, opcoes, ocorrencias] = await Promise.all([
    db.cliente.findMany({ where: { apagadoEm: null }, select: { id: true, nome: true, codigo: true }, orderBy: { nome: "asc" } }),
    db.evento.findMany({ select: { id: true, numero: true, cliente: { select: { nome: true } } }, orderBy: { numero: "desc" } }),
    db.listaOpcao.findMany({ where: { lista: { in: ["tipoOc", "gravidade"] } }, orderBy: { ordem: "asc" } }),
    db.ocorrencia.findMany({ where: { ...(estado === "abertas" ? { estado: { not: "Resolvida" } } : estado === "resolvidas" ? { estado: "Resolvida" } : {}), ...(p.cliente ? { clienteId: p.cliente } : {}) }, include: { cliente: { select: { nome: true } }, evento: { select: { numero: true } } }, orderBy: { data: "desc" } }),
  ]);
  const hoje = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Lisbon", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  const hojeData = new Date(`${hoje}T00:00:00Z`);
  return <main className="mx-auto max-w-5xl px-4 py-10"><h1 className="text-4xl">Ocorrências</h1><p className="mt-2 text-muted">Acompanhe situações até à resolução e registe as lições para a equipa.</p>
    {p.erro && <p role="alert" className="mt-4 rounded-md bg-red-bg p-3 text-red">{p.erro === "ligacao" ? "O cliente e o serviço selecionados não correspondem ou já não estão disponíveis." : "Não foi possível guardar. Confira os campos, o estado e as datas."}</p>}
    {(p.guardado || p.apagado) && <p role="status" className="mt-4 rounded-md bg-sunk p-3">{p.apagado ? "Ocorrência apagada." : "Ocorrência guardada."}</p>}
    <form className="mt-6 flex flex-wrap items-end gap-3"><label>Estado<select className={input} name="estado" defaultValue={estado}><option value="abertas">Por resolver</option><option value="resolvidas">Resolvidas</option><option value="todas">Todas</option></select></label><label className="min-w-52 flex-1">Cliente<select className={input} name="cliente" defaultValue={p.cliente ?? ""}><option value="">Todos</option>{clientes.map(c => <option key={c.id} value={c.id}>{c.codigo} · {c.nome}</option>)}</select></label><button className={button}>Filtrar</button></form>
    <datalist id="tipos-ocorrencia">{opcoes.filter(o => o.lista === "tipoOc").map(o => <option key={o.id} value={o.valor} />)}</datalist><datalist id="gravidades">{opcoes.filter(o => o.lista === "gravidade").map(o => <option key={o.id} value={o.valor} />)}</datalist>
    <details className="mt-6 rounded-lg bg-surface p-5 shadow-elev"><summary className="cursor-pointer font-medium">+ Registar ocorrência</summary><form action={guardarOcorrencia} className="mt-4"><Campos clientes={clientes} eventos={eventos} hoje={hoje} /></form></details>
    <div className="mt-5 space-y-3">{ocorrencias.length === 0 && <p className="text-muted">Nenhuma ocorrência encontrada.</p>}{ocorrencias.map(o => { const dias = Math.max(0, Math.floor(((o.estado === "Resolvida" && o.dataResolucao ? o.dataResolucao : hojeData).getTime() - o.data.getTime()) / 86400000)); return <details key={o.id} className="rounded-lg bg-surface p-5 shadow-elev"><summary className="cursor-pointer"><strong>{o.tipo} · {o.cliente?.nome ?? "Sem cliente"}</strong><span className="ml-2 text-sm text-muted">{dataPt(o.data)} · {o.estado} · {o.gravidade || "Sem gravidade"} · {dias} dias{o.evento ? ` · Serviço #${o.evento.numero}` : ""}</span></summary><p className="mt-3 whitespace-pre-wrap">{o.descricao}</p><form action={guardarOcorrencia} className="mt-4"><Campos ocorrencia={o} clientes={clientes} eventos={eventos} hoje={hoje} /></form><form action={apagarOcorrencia} className="mt-4"><input type="hidden" name="id" value={o.id} /><button className="text-sm text-red">Apagar ocorrência</button></form></details>; })}</div>
  </main>;
}
