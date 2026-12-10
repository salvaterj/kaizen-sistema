import { notFound, redirect } from "next/navigation";
import { db } from "~/server/db";
import { acesso } from "../dados";
import { Formulario } from "../formulario";

export const metadata = { title: "Novo cliente" };

export default async function Novo({ searchParams }: {
  searchParams: Promise<{ erro?: string; nome?: string; oportunidade?: string }>;
}) {
  await acesso(true);
  const params = await searchParams;
  const oportunidade = typeof params.oportunidade === "string" ? params.oportunidade.trim() : "";
  const origem = {
    nome: typeof params.nome === "string" ? params.nome.trim().slice(0, 5000) : "",
    oportunidade: oportunidade || undefined,
  };
  if (!oportunidade) return <Formulario erro={params.erro} origem={origem} />;

  const lead = await db.oportunidade.findUnique({
    where: { id: oportunidade },
    select: { numero: true, nomeLead: true, clienteId: true, eventoId: true },
  });
  if (!lead) notFound();
  if (lead.clienteId) redirect(`/clientes/${lead.clienteId}`);
  if (lead.eventoId) notFound();

  return <Formulario
    erro={params.erro}
    origem={{ ...origem, nome: origem.nome || lead.nomeLead || "" }}
    numeroOportunidade={lead.numero}
  />;
}
