import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "~/server/auth";
import { db } from "~/server/db";
import { guardarFornecedor, apagarFornecedor } from "./actions";
const input = "mt-1 w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-sm";
type Fornecedor = { id: string; nome: string; categoria: string | null; contacto: string | null; telefone: string | null; email: string | null; notas: string | null };
function Formulario({ f, categorias }: { f?: Fornecedor; categorias: string[] }) { return <form action={guardarFornecedor} className="mt-4 grid gap-3 sm:grid-cols-2">{f && <input type="hidden" name="id" value={f.id} />}
  <label>Nome<input className={input} name="nome" required maxLength={200} defaultValue={f?.nome} /></label><label>Categoria<input className={input} name="categoria" list="categorias-fornecedor" maxLength={120} defaultValue={f?.categoria ?? ""} /></label><datalist id="categorias-fornecedor">{categorias.map(c => <option key={c} value={c} />)}</datalist>
  <label>Contacto<input className={input} name="contacto" maxLength={200} defaultValue={f?.contacto ?? ""} /></label><label>Telefone<input className={input} name="telefone" maxLength={100} defaultValue={f?.telefone ?? ""} /></label><label>Email<input className={input} name="email" type="email" maxLength={254} defaultValue={f?.email ?? ""} /></label><label className="sm:col-span-2">Notas<textarea className={input} name="notas" maxLength={5000} defaultValue={f?.notas ?? ""} /></label><div><button className="rounded-md bg-stone-900 px-4 py-2 text-sm text-white">Guardar</button></div></form>; }
export default async function Fornecedores({ searchParams }: { searchParams: Promise<{ erro?: string; guardado?: string }> }) {
  const s = await auth(); if (!s?.user.membroId) redirect("/entrar");
  const m = await db.membro.findUnique({ where: { id: s.user.membroId }, select: { ativo: true, papel: true } }); if (!m?.ativo) redirect("/entrar"); if (m.papel === "LEITURA") redirect("/");
  const direcao = m.papel === "DIRECAO", params = await searchParams;
  const [fornecedores, categorias, totais] = await Promise.all([
    db.fornecedor.findMany({ select: { id: true, nome: true, categoria: true, contacto: true, telefone: true, email: true, notas: true, _count: { select: { eventos: true } } }, orderBy: { nome: "asc" } }),
    db.listaOpcao.findMany({ where: { lista: "catFornecedor" }, orderBy: { ordem: "asc" }, select: { valor: true } }),
    direcao ? db.custo.groupBy({ by: ["fornecedorId", "pago"], where: { fornecedorId: { not: null } }, _sum: { valor: true } }) : [],
  ]);
  const moeda = (v: number) => new Intl.NumberFormat("pt-PT", { style: "currency", currency: "EUR" }).format(v);
  return <main className="mx-auto max-w-6xl px-5 py-8 text-stone-900"><h1 className="text-3xl font-semibold">Fornecedores</h1><p className="mt-2 text-stone-500">Terceiros acionados nos eventos.</p>
    {params.erro && <p role="alert" className="mt-4 rounded bg-red-50 p-3 text-red-800">{params.erro === "vinculos" ? "Não é possível apagar um fornecedor associado a eventos ou custos." : "Confira os dados e tente novamente."}</p>}{params.guardado && <p className="mt-4 text-green-700">Alteração guardada.</p>}
    <details className="mt-5 rounded-lg bg-white p-4"><summary className="cursor-pointer font-medium">+ Novo fornecedor</summary><Formulario categorias={categorias.map(c => c.valor)} /></details>
    <div className="mt-5 space-y-3">{fornecedores.length === 0 && <p>Sem fornecedores.</p>}{fornecedores.map(f => { const custos = direcao ? totais.filter(t => t.fornecedorId === f.id) : []; const total = custos.reduce((a, c) => a + Number(c._sum.valor ?? 0), 0), aberto = custos.filter(c => !c.pago).reduce((a,c) => a + Number(c._sum.valor ?? 0), 0); return <details key={f.id} className="rounded-lg bg-white p-4"><summary className="cursor-pointer"><strong>{f.nome}</strong> · {f.categoria || "Sem categoria"} · {f._count.eventos} eventos{direcao && ` · Total ${moeda(total)} · Em aberto ${moeda(aberto)}`}</summary><p className="mt-2 text-sm text-stone-500">{[f.contacto, f.telefone, f.email].filter(Boolean).join(" · ")}</p>{direcao && <Link className="text-sm underline" href="/custos">Ver custos</Link>}<Formulario f={f} categorias={categorias.map(c => c.valor)} /><form action={apagarFornecedor} className="mt-4"><input type="hidden" name="id" value={f.id} /><button className="text-sm text-red-700">Apagar fornecedor</button></form></details>; })}</div>
  </main>;
}
