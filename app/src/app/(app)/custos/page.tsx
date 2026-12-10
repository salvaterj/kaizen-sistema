import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "~/server/auth";
import { db } from "~/server/db";
import { apagarCusto, guardarCusto } from "./actions";

export const metadata = { title: "Custos" };
export const dynamic = "force-dynamic";
const input = "mt-1 min-h-10 w-full rounded-md border border-line bg-surface px-3";
const button = "min-h-10 rounded-md bg-primary px-4 text-on-primary";
const moeda = (n: number) => new Intl.NumberFormat("pt-PT", { style: "currency", currency: "EUR" }).format(n);
type Evento = { id: string; numero: number; cliente: { nome: string } };
type Fornecedor = { id: string; nome: string };
type CustoForm = { id: string; data: Date; eventoId: string | null; fornecedorId: string | null; fornecedorAvulso: string | null; categoria: string; descricao: string; valor: { toString(): string }; pago: boolean };
function Campos({ eventos, fornecedores, custo, eventoSelecionado }: { eventos: Evento[]; fornecedores: Fornecedor[]; custo?: CustoForm; eventoSelecionado?: string }) {
  const partes = custo?.descricao.match(/^Fornecedor avulso: ([^\n]+)\n([\s\S]*)$/);
  return <>
    {custo && <input type="hidden" name="id" value={custo.id} />}
    <div className="grid gap-3 sm:grid-cols-2">
      <label>Data<input className={input} type="date" name="data" required defaultValue={custo?.data.toISOString().slice(0, 10) ?? new Date().toISOString().slice(0, 10)} /></label>
      <label>Evento<select className={input} name="eventoId" defaultValue={custo?.eventoId ?? eventoSelecionado ?? ""}><option value="">Gasto da empresa</option>{eventos.map(e => <option key={e.id} value={e.id}>#{e.numero} · {e.cliente.nome}</option>)}</select></label>
      <label>Categoria<input className={input} name="categoria" required maxLength={120} list="categorias-custo" defaultValue={custo?.categoria} /></label>
      <label>Valor (€)<input className={input} name="valor" type="number" required min="0.01" max="99999999.99" step="0.01" defaultValue={custo?.valor.toString()} /></label>
      <label>Fornecedor cadastrado<select className={input} name="fornecedorId" defaultValue={custo?.fornecedorId ?? ""}><option value="">Nenhum</option>{fornecedores.map(f => <option key={f.id} value={f.id}>{f.nome}</option>)}</select></label>
      <label>Fornecedor avulso<input className={input} name="fornecedorAvulso" maxLength={120} defaultValue={custo?.fornecedorAvulso ?? partes?.[1] ?? ""} placeholder="Opcional, sem cadastro" /></label>
      <label className="sm:col-span-2">Descrição<textarea className={input} name="descricao" required maxLength={2000} defaultValue={custo?.fornecedorAvulso ? custo.descricao : partes?.[2] ?? custo?.descricao ?? ""} /></label>
    </div>
    <p className="mt-2 text-sm text-muted">Escolha um fornecedor cadastrado ou escreva um nome avulso.</p>
    <label className="mt-3 flex items-center gap-2"><input type="checkbox" name="pago" defaultChecked={custo?.pago} /> Pago</label>
    <button className={`mt-4 ${button}`}>Guardar lançamento</button>
  </>;
}
export default async function Custos({ searchParams }: { searchParams: Promise<{ evento?: string; erro?: string; guardado?: string; apagado?: string }> }) {
  const session = await auth();
  if (!session?.user.membroId || session.user.papel !== "DIRECAO") redirect("/");
  const membro = await db.membro.findUnique({ where: { id: session.user.membroId }, select: { ativo: true, papel: true } });
  if (!membro?.ativo || membro.papel !== "DIRECAO") redirect("/");
  const params = await searchParams;
  const [eventos, fornecedores, categorias, custos] = await Promise.all([
    db.evento.findMany({ orderBy: { dataInicio: "desc" }, select: { id: true, numero: true, cliente: { select: { nome: true } }, valorVendido: true, comFatura: true, taxaIva: true } }),
    db.fornecedor.findMany({ orderBy: { nome: "asc" }, select: { id: true, nome: true } }),
    db.listaOpcao.findMany({ where: { lista: "catCusto" }, orderBy: { ordem: "asc" }, select: { valor: true } }),
    db.custo.findMany({ where: params.evento ? { eventoId: params.evento } : {}, orderBy: { data: "desc" }, include: { evento: { select: { numero: true, cliente: { select: { nome: true } } } }, fornecedor: { select: { nome: true } } } }),
  ]);
  const evento = eventos.find(e => e.id === params.evento);
  const total = custos.reduce((s, c) => s + Number(c.valor), 0);
  const aberto = custos.filter(c => !c.pago).reduce((s, c) => s + Number(c.valor), 0);
  const receita = evento?.valorVendido == null ? null : Number(evento.valorVendido) / (evento.comFatura ? 1 + Number(evento.taxaIva) / 100 : 1);
  const margem = receita == null ? null : receita - total;
  return <main className="mx-auto max-w-5xl px-4 py-10">
    <Link href="/" className="text-sm text-muted">← Voltar ao início</Link><h1 className="mt-4 text-4xl">Custos e margens</h1>
    <p className="mt-2 text-muted">Lançamentos de eventos e gastos da empresa · acesso reservado à direção.</p>
    {params.erro && <p role="alert" className="mt-4 rounded-md bg-red-bg p-3 text-red">{params.erro === "ausente" ? "O lançamento já não está disponível." : "Confira a data, o valor, os campos obrigatórios e escolha apenas um fornecedor."}</p>}
    {params.guardado && <p role="status" className="mt-4 rounded-md bg-sunk p-3">Lançamento guardado.</p>}{params.apagado && <p role="status" className="mt-4 rounded-md bg-sunk p-3">Lançamento apagado.</p>}
    <form className="mt-6 flex flex-wrap items-end gap-3" action="/custos"><label className="min-w-64 flex-1">Filtrar por evento<select className={input} name="evento" defaultValue={params.evento ?? ""}><option value="">Todos os lançamentos</option>{eventos.map(e => <option key={e.id} value={e.id}>#{e.numero} · {e.cliente.nome}</option>)}</select></label><button className={button}>Filtrar</button></form>
    <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4"><div className="rounded-lg bg-surface p-4 shadow-elev">Custos<br /><strong>{moeda(total)}</strong></div><div className="rounded-lg bg-surface p-4 shadow-elev">Por pagar<br /><strong>{moeda(aberto)}</strong></div>{evento && <><div className="rounded-lg bg-surface p-4 shadow-elev">Receita sem IVA<br /><strong>{receita == null ? "Não definida" : moeda(receita)}</strong></div><div className="rounded-lg bg-surface p-4 shadow-elev">Margem real<br /><strong>{margem == null ? "Não disponível" : `${moeda(margem)}${receita ? ` · ${(margem / receita * 100).toFixed(1)}%` : ""}`}</strong></div></>}</div>
    {evento && custos.length === 0 && <p className="mt-3 text-sm text-muted">Ainda não há custos lançados; a margem apresentada pode ser irreal.</p>}
    <datalist id="categorias-custo">{categorias.map(c => <option key={c.valor} value={c.valor} />)}</datalist>
    <details className="mt-6 rounded-lg bg-surface p-5 shadow-elev"><summary className="cursor-pointer font-medium">+ Novo lançamento</summary><form action={guardarCusto} className="mt-4"><Campos eventos={eventos} fornecedores={fornecedores} eventoSelecionado={evento?.id} /></form></details>
    <div className="mt-5 space-y-3">{custos.length === 0 && <p className="text-muted">Nenhum lançamento encontrado.</p>}{custos.map(c => <details key={c.id} className="rounded-lg bg-surface p-5 shadow-elev"><summary className="cursor-pointer"><span className="font-medium">{c.categoria} · {moeda(Number(c.valor))}</span><span className="ml-2 text-sm text-muted">{c.data.toLocaleDateString("pt-PT", { timeZone: "UTC" })} · {c.pago ? "Pago" : "Por pagar"} · {c.evento ? `#${c.evento.numero} · ${c.evento.cliente.nome}` : "Empresa"}{c.fornecedor || c.fornecedorAvulso ? ` · ${c.fornecedor?.nome ?? c.fornecedorAvulso}` : ""}</span></summary><form action={guardarCusto} className="mt-4"><Campos eventos={eventos} fornecedores={fornecedores} custo={c} /></form><form action={apagarCusto} className="mt-4"><input type="hidden" name="id" value={c.id} /><button className="text-sm text-red" type="submit">Apagar lançamento</button></form></details>)}</div>
  </main>;
}
