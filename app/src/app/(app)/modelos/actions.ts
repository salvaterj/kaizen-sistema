"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { auth } from "~/server/auth";
import { db } from "~/server/db";
async function autorizar() {
  const session = await auth();
  const membro = session?.user.membroId ? await db.membro.findUnique({ where: { id: session.user.membroId }, select: { ativo: true, papel: true } }) : null;
  if (!membro?.ativo) redirect("/entrar");
  if (membro.papel === "LEITURA") redirect("/modelos?erro=acesso");
}
export async function guardarModelo(form: FormData) {
  await autorizar();
  const id = String(form.get("id") ?? ""), titulo = String(form.get("titulo") ?? "").trim(), texto = String(form.get("texto") ?? "").trim();
  if (!titulo || titulo.length > 200 || !texto || texto.length > 10000 || id.length > 100) redirect("/modelos?erro=dados");
  if (id) await db.modeloMensagem.updateMany({ where: { id }, data: { titulo, texto } });
  else await db.modeloMensagem.create({ data: { titulo, texto } });
  revalidatePath("/modelos"); redirect("/modelos?guardado=1");
}
export async function apagarModelo(form: FormData) {
  await autorizar();
  const id = String(form.get("id") ?? "");
  if (!id || id.length > 100) redirect("/modelos?erro=dados");
  await db.modeloMensagem.deleteMany({ where: { id } });
  revalidatePath("/modelos"); redirect("/modelos?guardado=1");
}
