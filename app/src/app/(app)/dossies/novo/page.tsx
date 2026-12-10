import Link from "next/link";
import { redirect } from "next/navigation";
import { db } from "~/server/db";
import { membroAtual } from "../lib";
import { Formulario } from "../formulario";
export default async function NovoDossie({ searchParams }: { searchParams: Promise<{ erro?: string }> }) {
 const membro = await membroAtual(); if (membro.papel === "LEITURA") redirect("/dossies");
 const [clientes, membros, query] = await Promise.all([db.cliente.findMany({ where: { apagadoEm: null }, select: { id: true, nome: true }, orderBy: { nome: "asc" } }), db.membro.findMany({ where: { ativo: true }, select: { id: true, nome: true }, orderBy: { nome: "asc" } }), searchParams]);
 return <main className="mx-auto max-w-4xl px-4 py-10"><Link className="text-muted" href="/dossies">‹ Dossiês</Link><h1 className="my-6 text-4xl">Novo dossiê</h1>{query.erro && <p className="mb-4 text-[var(--red)]" role="alert">Verifique os dados, o cliente e as datas.</p>}{!clientes.length && <p className="mb-4">Cadastre um cliente antes de criar um dossiê.</p>}<section className="rounded-xl bg-surface p-6 shadow-elev"><Formulario clientes={clientes} membros={membros} /></section></main>;
}
