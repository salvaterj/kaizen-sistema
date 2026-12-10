import { notFound } from "next/navigation";
import { db } from "~/server/db";
import { acesso } from "../../dados";
import { Formulario } from "../../formulario";
export default async function Editar({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ erro?: string }> }) { await acesso(true); const cliente = await db.cliente.findFirst({ where: { id: (await params).id, apagadoEm: null } }); if (!cliente) notFound(); return <Formulario cliente={cliente} erro={(await searchParams).erro} />; }
