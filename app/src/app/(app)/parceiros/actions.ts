"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "~/server/db";
import { acessoOperacional, dataValida } from "./lib";

export async function guardarParceiro(form: FormData) {
  await acessoOperacional();
  const get = (k: string) => String(form.get(k) ?? "").trim();
  const id = get("id"), nome = get("nome"), contacto = get("contacto"), tipo = get("tipo"), email = get("email"), telefone = get("telefone"), zona = get("zona"), notas = get("notas"), ultimo = get("ultimoContacto");
  if (!nome || [nome, contacto, tipo, email, telefone, zona].some(v => v.length > 200) || notas.length > 5000 || (email && !z.email().safeParse(email).success) || (ultimo && !dataValida(ultimo))) redirect("/parceiros?erro=dados");
  try {
    const data = { nome, contacto: contacto || null, tipo: tipo || null, email: email || null, telefone: telefone || null, zona: zona || null, notas: notas || null, ultimoContacto: ultimo ? dataValida(ultimo) : null };
    if (id) { const r = await db.parceiro.updateMany({ where: { id }, data }); if (!r.count) throw new Error("ausente"); }
    else await db.parceiro.create({ data });
  } catch { redirect("/parceiros?erro=guardar"); }
  revalidatePath("/parceiros"); revalidatePath("/"); redirect("/parceiros?guardado=1");
}
export async function contactado(form: FormData) {
  await acessoOperacional();
  const id = String(form.get("id") ?? "");
  const hoje = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Lisbon", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  const r = await db.parceiro.updateMany({ where: { id }, data: { ultimoContacto: dataValida(hoje) } });
  if (!r.count) redirect("/parceiros?erro=guardar");
  revalidatePath("/parceiros"); revalidatePath("/"); redirect("/parceiros?guardado=1");
}
export async function apagarParceiro(form: FormData) {
  await acessoOperacional();
  const id = String(form.get("id") ?? "");
  if (!id) redirect("/parceiros?erro=dados");
  try {
    await db.$transaction(async tx => {
      const parceiro = await tx.parceiro.findUnique({ where: { id }, select: { _count: { select: { oportunidades: true, clientes: true, convidados: true } } } });
      if (!parceiro || Object.values(parceiro._count).some(n => n > 0)) throw new Error("associado");
      await tx.parceiro.delete({ where: { id } });
    }, { isolationLevel: "Serializable" });
  } catch { redirect("/parceiros?erro=associado"); }
  revalidatePath("/parceiros"); revalidatePath("/"); redirect("/parceiros?apagado=1");
}
