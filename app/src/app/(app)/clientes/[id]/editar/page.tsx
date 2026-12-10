import { notFound } from "next/navigation";
import { db } from "~/server/db";
import { acesso, auditarClientes, clientesVisiveis } from "../../dados";
import { Formulario } from "../../formulario";

export const metadata = { title: "Editar cliente" };

export default async function Editar({ params, searchParams }: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ erro?: string }>;
}) {
  const membro = await acesso(true);
  const { id } = await params;
  const cliente = await db.cliente.findFirst({ where: { ...clientesVisiveis(membro), id } });
  if (!cliente) notFound();
  await auditarClientes(membro.id, [id], "VER", "perfil");
  return <Formulario cliente={cliente} erro={(await searchParams).erro} podeApagar={membro.papel === "DIRECAO"} />;
}
