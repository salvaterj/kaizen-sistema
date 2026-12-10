"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "~/server/db";
import { storage } from "~/server/storage";
import { auditarAnexo, membroAtual, tipos, urlSegura } from "./lib";

function campo(form: FormData, nome: string) {
  const valor = form.get(nome);
  return typeof valor === "string" ? valor.trim() : "";
}
function destino(evento: string, estado: string) {
  return `/anexos?evento=${encodeURIComponent(evento)}&${estado}=1`;
}

export async function adicionarAnexo(form: FormData) {
  const membro = await membroAtual();
  if (membro.papel === "LEITURA") throw new Error("Sem autorização.");
  const eventoId = campo(form, "eventoId"), nome = campo(form, "nome"), tipo = campo(form, "tipo"), valor = campo(form, "url");
  const url = urlSegura(valor);
  if (!eventoId || !nome || nome.length > 200 || valor.length > 2048 || !url || !Object.hasOwn(tipos, tipo)) redirect(destino(eventoId, "erro"));
  const evento = await db.evento.findUnique({ where: { id: eventoId }, select: { id: true } });
  if (!evento) redirect(destino(eventoId, "erro"));
  await db.$transaction(async (tx) => {
    const anexo = await tx.anexo.create({ data: { eventoId, nome, tipo: tipo as keyof typeof tipos, url }, select: { id: true } });
    await auditarAnexo(tx, membro.id, "CRIAR", anexo.id, { eventoId, nome, tipo });
  });
  revalidatePath("/anexos");
  redirect(destino(eventoId, "guardado"));
}

export async function retirarAnexo(form: FormData) {
  const membro = await membroAtual();
  if (membro.papel === "LEITURA") throw new Error("Sem autorização.");
  const eventoId = campo(form, "eventoId"), id = campo(form, "id");
  if (!eventoId || !id) redirect(destino(eventoId, "erro"));
  const anexo = await db.anexo.findFirst({ where: { id, eventoId }, select: { id: true, nome: true, tipo: true, storageKey: true } });
  if (!anexo) redirect(destino(eventoId, "erro"));

  // Marcar antes de apagar o objeto permite repetir a operação após qualquer falha.
  try {
    await db.anexo.updateMany({ where: { id: anexo.id, eventoId }, data: { removendo: true } });
    if (anexo.storageKey) await storage().apagar(anexo.storageKey);
    await db.$transaction(async (tx) => {
      const removido = await tx.anexo.deleteMany({ where: { id: anexo.id, eventoId, removendo: true } });
      if (removido.count) await auditarAnexo(tx, membro.id, "APAGAR", anexo.id, { eventoId, nome: anexo.nome, tipo: anexo.tipo });
    });
  } catch (e) {
    console.error("[anexos] falha ao retirar o anexo", anexo.id, e instanceof Error ? e.name : e);
    redirect(destino(eventoId, "erroretirar"));
  }
  revalidatePath("/anexos");
  redirect(destino(eventoId, "retirado"));
}
