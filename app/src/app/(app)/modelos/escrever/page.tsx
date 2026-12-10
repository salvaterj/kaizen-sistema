import Link from "next/link";
import { redirect } from "next/navigation";

import { auth } from "~/server/auth";
import { db } from "~/server/db";
import { obterDestinatario } from "../actions";
import { Compositor } from "./compositor";

export const metadata = { title: "Escrever mensagem" };

export default async function Escrever({
  searchParams,
}: { searchParams: Promise<{ modelo?: string; cliente?: string; parceiro?: string; lead?: string }> }) {
  const session = await auth();
  if (!session?.user.membroId) redirect("/entrar");
  if (session.user.papel === "LEITURA") redirect("/tarefas");

  const { modelo, cliente, parceiro, lead } = await searchParams;
  const chave = cliente ? `cliente:${cliente}` : parceiro ? `parceiro:${parceiro}` : lead ? `lead:${lead}` : null;
  const [modelos, clientes, parceiros, destinatario] = await Promise.all([
    db.modeloMensagem.findMany({ orderBy: [{ ordem: "asc" }, { titulo: "asc" }], select: { id: true, titulo: true, texto: true } }),
    db.cliente.findMany({ where: { apagadoEm: null }, orderBy: { nome: "asc" }, select: { id: true, nome: true } }),
    db.parceiro.findMany({ orderBy: { nome: "asc" }, select: { id: true, nome: true } }),
    chave ? obterDestinatario(chave) : null,
  ]);

  return (
    <main>
      <nav className="work-tabs !mt-0" aria-label="Mensagens">
        <Link href="/modelos">Mensagens-modelo</Link>
        <Link href="/modelos/escrever" aria-current="page">Escrever mensagem</Link>
      </nav>
      <h1>Escrever mensagem</h1>
      {chave && !destinatario && (
        <p role="alert" className="mt-4 rounded-md bg-red-bg p-3 text-red">O destinatário deixou de estar disponível.</p>
      )}
      <Compositor
        key={`${chave ?? ""}|${modelo ?? ""}`}
        modelos={modelos}
        clientes={clientes}
        parceiros={parceiros}
        modeloInicial={modelo}
        destinatarioInicial={destinatario}
      />
    </main>
  );
}
