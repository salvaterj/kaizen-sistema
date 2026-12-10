"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "~/server/db";
import { acesso, campos } from "./dados";

export async function guardarCliente(form: FormData) {
  const utilizador = await acesso(true);
  const id = String(form.get("id") ?? "");
  const destino = id ? `/clientes/${encodeURIComponent(id)}/editar` : "/clientes/novo";
  const raw = Object.fromEntries(campos.map(([key]) => [key, form.get(key)]));
  const shape = Object.fromEntries(campos.map(([key]) => [key, z.string().trim().max(5000)]));
  const parsed = z.object(shape).safeParse(raw);
  if (!parsed.success || !parsed.data.nome || (parsed.data.email && !z.email().safeParse(parsed.data.email).success)) redirect(`${destino}?erro=dados`);
  const data: Record<string, string | Date | boolean | null> = {};
  for (const [key, , type] of campos) {
    const value = parsed.data[key];
    if (type === "date" && value) {
      const date = new Date(`${value}T00:00:00.000Z`);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) redirect(`${destino}?erro=dados`);
      data[key] = date;
    } else data[key] = value || null;
  }
  data.rgpd = form.get("rgpd") === "on";
  data.nda = form.get("nda") === "on";
  let clienteId = id;
  try {
    await db.$transaction(async tx => {
      // Serializa a atribuição do código visível entre criações simultâneas.
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(21892027)`;
      const membro = await tx.membro.findUnique({ where: { id: utilizador.id }, select: { ativo: true, papel: true } });
      if (!membro?.ativo || membro.papel === "LEITURA") throw new Error("acesso");
      if (id) {
        const result = await tx.cliente.updateMany({ where: { id, apagadoEm: null }, data });
        if (!result.count) throw new Error("ausente");
      } else {
        const existentes = await tx.cliente.findMany({ select: { codigo: true } });
        const maior = existentes.reduce((n, c) => Math.max(n, Number(/^K-(\d+)$/.exec(c.codigo)?.[1] ?? 0)), 0);
        const cliente = await tx.cliente.create({ data: { ...data, nome: parsed.data.nome!, codigo: `K-${String(maior + 1).padStart(4, "0")}` } });
        clienteId = cliente.id;
      }
    });
  } catch (error) { console.error("Erro ao guardar cliente", error); redirect(`${destino}?erro=guardar`); }
  revalidatePath("/clientes");
  revalidatePath(`/clientes/${clienteId}`);
  redirect(`/clientes/${clienteId}?guardado=1`);
}
