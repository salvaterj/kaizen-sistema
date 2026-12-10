"use server";

import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { auth } from "~/server/auth";
import { db } from "~/server/db";

async function exigirDirecao() {
  const session = await auth();
  if (!session?.user.membroId || session.user.papel !== "DIRECAO") redirect("/");
  const membro = await db.membro.findUnique({ where: { id: session.user.membroId }, select: { ativo: true, papel: true } });
  if (!membro?.ativo || membro.papel !== "DIRECAO") redirect("/");
}

export async function guardarCusto(form: FormData) {
  await exigirDirecao();
  const id = String(form.get("id") ?? "");
  const data = String(form.get("data") ?? "");
  const eventoId = String(form.get("eventoId") ?? "");
  const fornecedorId = String(form.get("fornecedorId") ?? "");
  const avulso = String(form.get("fornecedorAvulso") ?? "").trim();
  const categoria = String(form.get("categoria") ?? "").trim();
  const descricao = String(form.get("descricao") ?? "").trim();
  const valor = String(form.get("valor") ?? "").trim().replace(",", ".");
  const dataObj = new Date(`${data}T00:00:00.000Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data) || Number.isNaN(dataObj.getTime()) || dataObj.toISOString().slice(0, 10) !== data || !categoria || categoria.length > 120 || !descricao || descricao.length > 2000 || avulso.length > 120 || /[\r\n]/.test(avulso) || (avulso && fornecedorId) || !/^\d{1,8}(\.\d{1,2})?$/.test(valor) || new Prisma.Decimal(valor).lte(0)) redirect("/custos?erro=dados");
  const [evento, fornecedor] = await Promise.all([
    eventoId ? db.evento.findUnique({ where: { id: eventoId }, select: { id: true } }) : true,
    fornecedorId ? db.fornecedor.findUnique({ where: { id: fornecedorId }, select: { id: true } }) : true,
  ]);
  if (!evento || !fornecedor) redirect("/custos?erro=dados");
  const dados = { data: dataObj, eventoId: eventoId || null, fornecedorId: fornecedorId || null, fornecedorAvulso: avulso || null, categoria, descricao, valor: new Prisma.Decimal(valor), pago: form.get("pago") === "on" };
  if (id) {
    const resultado = await db.custo.updateMany({ where: { id }, data: dados });
    if (!resultado.count) redirect("/custos?erro=ausente");
  } else {
    await db.custo.create({ data: dados });
  }
  revalidatePath("/custos");
  redirect(`/custos?guardado=1${eventoId ? `&evento=${encodeURIComponent(eventoId)}` : ""}`);
}

export async function apagarCusto(form: FormData) {
  await exigirDirecao();
  const id = String(form.get("id") ?? "");
  if (!id) redirect("/custos?erro=dados");
  await db.custo.deleteMany({ where: { id } });
  revalidatePath("/custos");
  redirect("/custos?apagado=1");
}
