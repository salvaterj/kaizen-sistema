import "server-only";
import { redirect } from "next/navigation";
import { auth } from "~/server/auth";
import { db } from "~/server/db";

export async function acessoOperacional() {
  const session = await auth();
  if (!session?.user.membroId) redirect("/entrar");
  const membro = await db.membro.findUnique({ where: { id: session.user.membroId }, select: { ativo: true, papel: true } });
  if (!membro?.ativo) redirect("/entrar");
  if (membro.papel === "LEITURA") redirect("/");
}
export function dataValida(s: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
  const d = new Date(`${s}T00:00:00.000Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s ? d : null;
}
export const dataInput = (d: Date | null | undefined) => d?.toISOString().slice(0, 10) ?? "";
export const dataPt = (d: Date | null | undefined) => d ? new Intl.DateTimeFormat("pt-PT", { timeZone: "UTC" }).format(d) : "—";
