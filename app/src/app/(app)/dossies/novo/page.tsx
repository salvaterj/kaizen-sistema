import Link from "next/link";
import { redirect } from "next/navigation";
import { db } from "~/server/db";
import { hojeLisboa, listasDossie, membroAtual } from "../lib";
import { Formulario } from "../formulario";
import "../dossies.css";

export const metadata = { title: "Novo dossiê" };

export default async function NovoDossie({ searchParams }: { searchParams: Promise<{ erro?: string; cliente?: string }> }) {
  const membro = await membroAtual();
  if (membro.papel === "LEITURA") redirect("/dossies");
  const [clientes, membros, query, listas] = await Promise.all([
    db.cliente.findMany({ where: { apagadoEm: null }, select: { id: true, nome: true }, orderBy: { nome: "asc" } }),
    db.membro.findMany({ where: { ativo: true }, select: { id: true, nome: true }, orderBy: { nome: "asc" } }),
    searchParams,
    listasDossie(),
  ]);
  return (
    <main className="dossie-formulario">
      <Link className="text-sm text-muted" href="/dossies">‹ Dossiês</Link>
      <h1 className="mb-4 mt-2">Novo dossiê · comercial</h1>
      {query.erro && <p className="dossie-aviso" role="alert">Verifique o cliente, os valores e as datas antes de guardar.</p>}
      {clientes.length ? (
        <section className="dossie-painel shadow-elev">
          <Formulario clientes={clientes} membros={membros} listas={listas} hoje={hojeLisboa()}
            clienteInicial={clientes.find(c => c.id === query.cliente)?.id} membroInicial={membro.id} />
        </section>
      ) : (
        <p className="text-muted">Registe um cliente antes de criar o dossiê. <Link className="underline" href="/clientes/novo">Novo cliente</Link></p>
      )}
    </main>
  );
}
