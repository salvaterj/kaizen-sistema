import type { Parceiro } from "@prisma/client";
import { db } from "~/server/db";
import { acessoOperacional, dataInput, dataPt } from "./lib";
import { apagarParceiro, contactado, guardarParceiro } from "./actions";

export const metadata = { title: "Parceiros" };
export const dynamic = "force-dynamic";
const input = "mt-1 min-h-10 w-full rounded-md border border-line bg-surface px-3";
const button = "min-h-10 rounded-md bg-primary px-4 text-on-primary";
function Campos({ parceiro, tipos }: { parceiro?: Parceiro; tipos: string[] }) {
  return <>
    {parceiro && <input type="hidden" name="id" value={parceiro.id} />}
    <div className="grid gap-3 sm:grid-cols-2">
      <label>Parceiro<input className={input} name="nome" required maxLength={200} defaultValue={parceiro?.nome} /></label>
      <label>Pessoa de contacto<input className={input} name="contacto" maxLength={200} defaultValue={parceiro?.contacto ?? ""} /></label>
      <label>Tipo<input className={input} name="tipo" list="tipos-parceiro" maxLength={200} defaultValue={parceiro?.tipo ?? ""} /></label>
      <label>Zona<input className={input} name="zona" maxLength={200} defaultValue={parceiro?.zona ?? ""} /></label>
      <label>Email<input className={input} name="email" type="email" maxLength={200} defaultValue={parceiro?.email ?? ""} /></label>
      <label>Telefone<input className={input} name="telefone" type="tel" maxLength={200} defaultValue={parceiro?.telefone ?? ""} /></label>
      <label>Último contacto<input className={input} name="ultimoContacto" type="date" defaultValue={dataInput(parceiro?.ultimoContacto)} /></label>
      <label className="sm:col-span-2">Notas<textarea className={input} name="notas" maxLength={5000} defaultValue={parceiro?.notas ?? ""} /></label>
    </div><button className={`mt-4 ${button}`}>Guardar parceiro</button>
  </>;
}
export default async function Parceiros({ searchParams }: { searchParams: Promise<{ q?: string; situacao?: string; erro?: string; guardado?: string; apagado?: string }> }) {
  await acessoOperacional();
  const p = await searchParams;
  const q = (p.q ?? "").trim().slice(0, 200);
  const [parceiros, opcoes, parametro] = await Promise.all([
    db.parceiro.findMany({ where: q ? { OR: [ { nome: { contains: q, mode: "insensitive" } }, { contacto: { contains: q, mode: "insensitive" } }, { zona: { contains: q, mode: "insensitive" } }, { tipo: { contains: q, mode: "insensitive" } } ] } : {}, include: { oportunidades: { select: { etapa: true, valor: true } } }, orderBy: { nome: "asc" } }),
    db.listaOpcao.findMany({ where: { lista: "tipoParceiro" }, orderBy: { ordem: "asc" } }),
    db.parametro.findUnique({ where: { chave: "cadenciaParceiroDias" } }),
  ]);
  const cadencia = Number(parametro?.valor) > 0 ? Number(parametro?.valor) : 30;
  const hoje = new Date(`${new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Lisbon", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date())}T00:00:00Z`);
  const lista = parceiros.map(parceiro => {
    const prox = parceiro.ultimoContacto ? new Date(parceiro.ultimoContacto.getTime() + cadencia * 86400000) : null;
    const dias = prox ? Math.round((prox.getTime() - hoje.getTime()) / 86400000) : null;
    const situacao = dias === null ? "Sem registo" : dias < 0 ? "Atrasado" : dias <= 7 ? "Esta semana" : "Em dia";
    return { parceiro, prox, situacao };
  }).filter(x => !p.situacao || x.situacao === p.situacao).sort((a, b) => (a.prox?.getTime() ?? 0) - (b.prox?.getTime() ?? 0));
  return <main className="mx-auto max-w-5xl px-4 py-10">
    <h1 className="text-4xl">Parceiros</h1><p className="mt-2 text-muted">Relações e oportunidades · contacto a cada {cadencia} dias.</p>
    {p.erro && <p role="alert" className="mt-4 rounded-md bg-red-bg p-3 text-red">{p.erro === "associado" ? "Não foi possível apagar o parceiro; verifique os registos associados." : p.erro === "guardar" ? "Não foi possível guardar. Verifique se o nome já existe." : "Confira os campos e a data."}</p>}
    {(p.guardado || p.apagado) && <p role="status" className="mt-4 rounded-md bg-sunk p-3">{p.apagado ? "Parceiro apagado." : "Parceiro guardado."}</p>}
    <form className="mt-6 flex flex-wrap items-end gap-3"><label className="min-w-52 flex-1">Pesquisa<input className={input} name="q" defaultValue={q} placeholder="Nome, contacto, tipo ou zona" /></label><label>Situação<select className={input} name="situacao" defaultValue={p.situacao ?? ""}><option value="">Todas</option>{["Sem registo", "Atrasado", "Esta semana", "Em dia"].map(s => <option key={s}>{s}</option>)}</select></label><button className={button}>Filtrar</button></form>
    <datalist id="tipos-parceiro">{opcoes.map(o => <option key={o.id} value={o.valor} />)}</datalist>
    <details className="mt-6 rounded-lg bg-surface p-5 shadow-elev"><summary className="cursor-pointer font-medium">+ Novo parceiro</summary><form action={guardarParceiro} className="mt-4"><Campos tipos={opcoes.map(o => o.valor)} /></form></details>
    <div className="mt-5 space-y-3">{lista.length === 0 && <p className="text-muted">Nenhum parceiro encontrado.</p>}{lista.map(({ parceiro, prox, situacao }) => { const ganhos = parceiro.oportunidades.filter(o => o.etapa === "GANHO"); return <details key={parceiro.id} className="rounded-lg bg-surface p-5 shadow-elev"><summary className="cursor-pointer"><strong>{parceiro.nome}</strong><span className="ml-2 text-sm text-muted">{parceiro.tipo || "Sem tipo"} · {situacao} · Próximo contacto: {dataPt(prox)}</span></summary><p className="mt-3 text-sm text-muted">Último contacto: {dataPt(parceiro.ultimoContacto)} · {parceiro.oportunidades.length} leads · {ganhos.length} ganhos · {new Intl.NumberFormat("pt-PT", { style: "currency", currency: "EUR" }).format(ganhos.reduce((s, o) => s + Number(o.valor ?? 0), 0))} em ganhos</p><form action={contactado} className="mt-3"><input type="hidden" name="id" value={parceiro.id} /><button className="text-sm underline">Registar contacto hoje</button></form><form action={guardarParceiro} className="mt-4"><Campos parceiro={parceiro} tipos={opcoes.map(o => o.valor)} /></form><form action={apagarParceiro} className="mt-4"><input type="hidden" name="id" value={parceiro.id} /><button className="text-sm text-red">Apagar parceiro</button></form></details>; })}</div>
  </main>;
}
