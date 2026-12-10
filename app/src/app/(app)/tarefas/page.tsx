import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "~/server/auth";
import { db } from "~/server/db";
import { apagarTarefa, concluirTarefa, guardarTarefa } from "./actions";
import { membroEmCache } from "~/server/membro-cache";

const input = "mt-1 w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-sm";
const button = "rounded-md border border-stone-300 px-3 py-2 text-sm font-medium hover:bg-stone-100";
type Membro = { id: string; nome: string; ativo: boolean };
type Opcao = { id: string; nome: string };
type Tarefa = { id: string; titulo: string; responsavelId: string; vencimento: Date | null; eventoId: string | null; clienteId: string | null; notas: string | null; feito: boolean; feitoEm: Date | null; parentId: string | null; parent: { titulo: string } | null; responsavel: { nome: string }; evento: { numero: number } | null; cliente: { nome: string } | null; subtarefas: { id: string; titulo: string; feito: boolean; responsavel: { nome: string } }[] };
const data = (d: Date | null) => d ? d.toISOString().slice(0, 10) : "";
function Formulario({ tarefa, parent, membros, clientes, eventos, atual }: { tarefa?: Tarefa; parent?: Tarefa; membros: Membro[]; clientes: Opcao[]; eventos: Opcao[]; atual: string }) {
  return <form action={guardarTarefa} className="mt-4 space-y-3">
    {tarefa && <input type="hidden" name="id" value={tarefa.id} />}{parent && <input type="hidden" name="parentId" value={parent.id} />}
    <label className="block text-sm">Tarefa<input className={input} name="titulo" required maxLength={200} defaultValue={tarefa?.titulo} /></label>
    <div className="grid gap-3 sm:grid-cols-2"><label className="text-sm">Responsável<select className={input} name="responsavelId" required defaultValue={tarefa?.responsavelId ?? parent?.responsavelId ?? atual}>{membros.filter(m => m.ativo || m.id === tarefa?.responsavelId).map(m => <option key={m.id} value={m.id} disabled={!m.ativo}>{m.nome}{!m.ativo ? " (inativo)" : ""}</option>)}</select></label>
    <label className="text-sm">Vencimento<input className={input} type="date" name="vencimento" defaultValue={data(tarefa?.vencimento ?? null)} /></label>
    <label className="text-sm">Evento (dossiê)<select className={input} name="eventoId" defaultValue={tarefa?.eventoId ?? parent?.eventoId ?? ""}><option value="">Sem evento</option>{eventos.map(e => <option key={e.id} value={e.id}>{e.nome}</option>)}</select></label>
    <label className="text-sm">Cliente<select className={input} name="clienteId" defaultValue={tarefa?.clienteId ?? parent?.clienteId ?? ""}><option value="">Sem cliente</option>{clientes.map(c => <option key={c.id} value={c.id}>{c.nome}</option>)}</select></label></div>
    <label className="block text-sm">Notas<textarea className={input} name="notas" maxLength={5000} defaultValue={tarefa?.notas ?? ""} /></label>
    <button className="rounded-md bg-stone-900 px-4 py-2 text-sm text-white">Guardar</button>
  </form>;
}
function Linha({ t, membros, clientes, eventos, atual, editar, abrir }: { t: Tarefa; membros: Membro[]; clientes: Opcao[]; eventos: Opcao[]; atual: string; editar: boolean; abrir: boolean }) {
  return <div id={`tarefa-${t.id}`} className="scroll-mt-6 border-t border-stone-200 py-3 first:border-0"><div className="flex items-start gap-3">
    {editar && <form action={concluirTarefa}><input type="hidden" name="id" value={t.id} /><input type="hidden" name="feito" value={t.feito ? "0" : "1"} /><button className="mt-1 h-5 w-5 rounded border border-stone-400" aria-label={`${t.feito ? "Reabrir" : "Concluir"} ${t.titulo}`}>{t.feito ? "✓" : ""}</button></form>}
    <div className="min-w-0 flex-1"><span className={t.feito ? "line-through text-stone-500" : "font-medium"}>{t.titulo}</span><p className="text-sm text-stone-500">{[t.parent && `Subtarefa de ${t.parent.titulo}`, t.responsavel.nome, t.vencimento ? new Intl.DateTimeFormat("pt-PT", { timeZone: "UTC" }).format(t.vencimento) : "Sem prazo", ].filter(Boolean).join(" · ")}</p><div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">{t.evento && t.eventoId && <Link className="text-blue-700 underline underline-offset-2" href={`/dossies/${t.eventoId}`}>Dossiê #{t.evento.numero} →</Link>}{t.cliente && t.clienteId && <Link className="text-blue-700 underline underline-offset-2" href={`/clientes/${t.clienteId}`}>{t.cliente.nome} →</Link>}</div></div></div>
    {editar && <details open={abrir || undefined} className="ml-8 mt-2"><summary className="cursor-pointer text-sm text-stone-600">Editar tarefa</summary><Formulario tarefa={t} membros={membros} clientes={clientes} eventos={eventos} atual={atual} />{t.subtarefas.length > 0 && <div className="mt-4 text-sm"><strong>Subtarefas</strong><ul className="list-disc pl-5">{t.subtarefas.map(s => <li key={s.id}>{s.titulo} · {s.responsavel.nome}{s.feito && " · concluída"}</li>)}</ul></div>}<form action={apagarTarefa} className="mt-4"><input type="hidden" name="id" value={t.id} /><button className="text-sm text-red-700">Apagar tarefa</button></form></details>}
    {editar && !t.parentId && !t.feito && <details className="ml-8 mt-2"><summary className="cursor-pointer text-sm text-stone-600">+ Subtarefa</summary><Formulario parent={t} membros={membros} clientes={clientes} eventos={eventos} atual={atual} /></details>}
  </div>;
}
export default async function Tarefas({ searchParams }: { searchParams: Promise<{ tab?: string; erro?: string; guardado?: string; abrir?: string; nova?: string; evento?: string; cliente?: string }> }) {
  const session = await auth();
  if (!session?.user.membroId) redirect("/entrar");
  const membro = await membroEmCache(session.user.membroId);
  if (!membro?.ativo) redirect("/entrar");
  const editar = membro.papel !== "LEITURA";
  const params = await searchParams;
  const tab = editar && (params.tab === "equipa" || params.tab === "feitas") ? params.tab : "minhas";
  const [tarefas, membros, clientes, eventos] = await Promise.all([
    db.tarefa.findMany({ where: !editar ? { responsavelId: membro.id } : {}, select: { id: true, titulo: true, responsavelId: true, vencimento: true, eventoId: true, clienteId: true, notas: true, feito: true, feitoEm: true, parentId: true, parent: { select: { titulo: true } }, responsavel: { select: { nome: true } }, evento: { select: { numero: true } }, cliente: { select: { nome: true } }, subtarefas: { where: editar ? {} : { responsavelId: membro.id }, select: { id: true, titulo: true, feito: true, responsavel: { select: { nome: true } } } } }, orderBy: [{ vencimento: "asc" }, { criadoEm: "desc" }] }),
    editar ? db.membro.findMany({ select: { id: true, nome: true, ativo: true }, orderBy: { nome: "asc" } }) : [],
    editar ? db.cliente.findMany({ select: { id: true, nome: true }, orderBy: { nome: "asc" } }) : [],
    editar ? db.evento.findMany({ select: { id: true, numero: true }, orderBy: { numero: "desc" } }) : [],
  ]);
  const es = eventos.map(e => ({ id: e.id, nome: `Dossiê #${e.numero}` }));
  // Read-only users never receive the list of other people's subtasks.
  const linhas = tarefas.filter(t => (!params.evento || t.eventoId === params.evento) && (!params.cliente || t.clienteId === params.cliente));
  const mostrar = (lista: Tarefa[]) => lista.length ? lista.map(t => <Linha key={t.id} t={t} membros={membros} clientes={clientes} eventos={es} atual={membro.id} editar={editar} abrir={params.abrir === t.id} />) : <p className="text-sm text-stone-500">Sem tarefas nesta lista.</p>;
  return <main className="mx-auto max-w-6xl px-5 py-8 text-stone-900"><div className="flex items-center justify-between"><h1 className="text-3xl font-semibold">Tarefas</h1></div><p className="mt-2 text-stone-500">Acompanhe as suas tarefas e o trabalho da equipa.</p>
    {params.erro && <p role="alert" className="mt-4 rounded bg-red-50 p-3 text-red-800">{params.erro === "subtarefas" ? "Apague primeiro as subtarefas desta tarefa." : params.erro === "acesso" ? "Sem permissão para alterar tarefas." : "Confira os dados da tarefa e tente novamente."}</p>}{params.guardado && <p className="mt-4 text-sm text-green-700">Alteração guardada.</p>}
    {(params.evento || params.cliente) && <p className="mt-4 rounded-md bg-stone-100 p-3 text-sm">A mostrar tarefas associadas {params.evento ? "ao evento" : "ao cliente"}. <Link className="underline" href="/tarefas">Ver todas</Link></p>}
    {editar && <details open={params.nova === "1" || undefined} className="mt-5 rounded-lg border border-stone-200 bg-white p-4"><summary className="cursor-pointer font-medium">+ Nova tarefa</summary><Formulario membros={membros} clientes={clientes} eventos={es} atual={membro.id} /></details>}
    <nav className="my-5 flex gap-2" aria-label="Listas de tarefas">{([ ["minhas", "As minhas"], ...(editar ? [["equipa", "Equipa"], ["feitas", "Concluídas"]] : []) ] as [string, string][]).map(([k, label]) => <Link key={k} href={`/tarefas?${new URLSearchParams({ tab: k, ...(params.evento ? { evento: params.evento } : {}), ...(params.cliente ? { cliente: params.cliente } : {}) }).toString()}`} aria-current={tab === k ? "page" : undefined} className={`${button} ${tab === k ? "bg-stone-900 text-white hover:bg-stone-800" : ""}`}>{label}</Link>)}</nav>
    {tab === "equipa" ? <div className="grid items-start gap-4 md:grid-cols-2 lg:grid-cols-3">{membros.filter(m => m.ativo || linhas.some(t => t.responsavelId === m.id && !t.feito)).map(m => { const abertas = linhas.filter(t => t.responsavelId === m.id && !t.feito); return <section key={m.id} className="rounded-lg border border-stone-200 bg-white p-4"><h2 className="font-semibold">{m.nome}{!m.ativo && " (inativo)"}</h2><p className="mb-2 text-sm text-stone-500">{abertas.length} abertas</p>{mostrar(abertas)}</section>; })}</div> : <section className="rounded-lg border border-stone-200 bg-white p-4">{mostrar(tab === "minhas" ? linhas.filter(t => t.responsavelId === membro.id && !t.feito) : linhas.filter(t => t.feito).sort((a,b) => (b.feitoEm?.getTime() ?? 0) - (a.feitoEm?.getTime() ?? 0)).slice(0, 50))}</section>}
  </main>;
}
