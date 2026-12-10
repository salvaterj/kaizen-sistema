import Link from "next/link";
import { redirect } from "next/navigation";
import { db } from "~/server/db";
import { listasDossie, membroAtual } from "../lib";
import { Formulario } from "../formulario";
export default async function NovoDossie({ searchParams }: { searchParams: Promise<{ erro?: string }> }) {
 const membro = await membroAtual(); if (membro.papel === "LEITURA") redirect("/dossies");
 const [clientes, membros, query, listas] = await Promise.all([db.cliente.findMany({ where: { apagadoEm: null }, select: { id: true, nome: true }, orderBy: { nome: "asc" } }), db.membro.findMany({ where: { ativo: true }, select: { id: true, nome: true }, orderBy: { nome: "asc" } }), searchParams, listasDossie()]);
 return <main className="max-w-[720px]"><Link className="text-sm text-muted" href="/dossies">‹ Dossiês</Link><h1 className="mb-4 mt-2">Novo dossiê · comercial</h1>{query.erro && <p className="mb-4 text-[var(--red)]" role="alert">Verifique os dados, o cliente e as datas.</p>}{!clientes.length && <p className="mb-4">Cadastre um cliente antes de criar um dossiê. <Link className="underline" href="/clientes/novo">Novo cliente</Link></p>}<section className="rounded-lg bg-surface p-4 shadow-elev"><Formulario clientes={clientes} membros={membros} listas={listas} /></section></main>;
}
