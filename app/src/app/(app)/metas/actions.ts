"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { auth } from "~/server/auth";
import { db } from "~/server/db";

export async function guardarMeta(form: FormData) {
  const session = await auth();
  const membro = session?.user.membroId ? await db.membro.findUnique({ where: { id: session.user.membroId }, select: { ativo: true, papel: true } }) : null;
  if (!membro?.ativo) redirect("/entrar");
  if (membro.papel !== "DIRECAO") redirect("/");
  const ano = Number(form.get("ano")), mes = Number(form.get("mes"));
  const fat = String(form.get("faturacao") ?? "").trim(), serv = String(form.get("nServicos") ?? "").trim();
  if (!Number.isInteger(ano) || ano < 1900 || ano > 2100 || !Number.isInteger(mes) || mes < 1 || mes > 12 || (fat !== "" && (!/^\d{1,8}(\.\d{1,2})?$/.test(fat))) || (serv !== "" && (!/^\d+$/.test(serv) || Number(serv) > 2147483647))) redirect("/metas?erro=1");
  const data = { faturacao: fat || null, nServicos: serv === "" ? null : Number(serv) };
  await db.meta.upsert({ where: { ano_mes: { ano, mes } }, create: { ano, mes, ...data }, update: data });
  revalidatePath("/metas");
  redirect(`/metas?ano=${ano}&guardado=1`);
}
