"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { auth } from "~/server/auth";
import { db } from "~/server/db";
async function autorizado() {
  const s = await auth(); if (!s?.user.membroId) redirect("/entrar");
  const m = await db.membro.findUnique({ where: { id: s.user.membroId }, select: { ativo: true, papel: true } });
  if (!m?.ativo) redirect("/entrar"); if (m.papel === "LEITURA") redirect("/");
}
const get = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
function fim(erro?: string): never { revalidatePath("/fornecedores"); redirect(`/fornecedores?${erro ? `erro=${erro}` : "guardado=1"}`); }
export async function guardarFornecedor(f: FormData) {
  await autorizado();
  const id = get(f, "id"), nome = get(f, "nome"), categoria = get(f, "categoria"), contacto = get(f, "contacto"), telefone = get(f, "telefone"), email = get(f, "email"), notas = get(f, "notas");
  if (!nome || nome.length > 200 || categoria.length > 120 || contacto.length > 200 || telefone.length > 100 || email.length > 254 || (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) || notas.length > 5000) fim("dados");
  const dados = { nome, categoria: categoria || null, contacto: contacto || null, telefone: telefone || null, email: email || null, notas: notas || null };
  if (id) { if (!(await db.fornecedor.updateMany({ where: { id }, data: dados })).count) fim("dados"); } else await db.fornecedor.create({ data: dados });
  fim();
}
export async function apagarFornecedor(f: FormData) {
  await autorizado(); const id = get(f, "id"); if (!id) fim("dados");
  let apagado = false;
  try { apagado = (await db.fornecedor.deleteMany({ where: { id, eventos: { none: {} }, custos: { none: {} } } })).count > 0; } catch { /* vínculo criado em simultâneo */ }
  fim(apagado ? undefined : "vinculos");
}
