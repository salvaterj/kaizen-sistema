"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { Prisma } from "@prisma/client";
import { auth } from "~/server/auth";
import { db } from "~/server/db";

async function membro() {
  const s = await auth();
  if (!s?.user.membroId) redirect("/entrar");
  const m = await db.membro.findUnique({ where: { id: s.user.membroId }, select: { ativo: true, papel: true } });
  if (!m?.ativo) redirect("/entrar");
  if (m.papel === "LEITURA") redirect("/");
  return m;
}
const get = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
function fim(erro?: string): never { revalidatePath("/relacionamento"); redirect(`/relacionamento?${erro ? `erro=${erro}` : "guardado=1"}`); }
export async function guardarEvento(f: FormData) {
  const m = await membro();
  const id = get(f, "id"), nome = get(f, "nome"), data = get(f, "data"), notas = get(f, "notas"), orcamento = get(f, "orcamento").replace(",", ".");
  const date = data ? new Date(`${data}T00:00:00.000Z`) : null;
  if (!nome || nome.length > 200 || notas.length > 5000 || (data && (!/^\d{4}-\d{2}-\d{2}$/.test(data) || !date || isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== data)) || (m.papel === "DIRECAO" && orcamento && !/^\d{1,8}(\.\d{1,2})?$/.test(orcamento))) fim("dados");
  const dados = { nome, data: date, notas: notas || null, ...(m.papel === "DIRECAO" ? { orcamento: orcamento ? new Prisma.Decimal(orcamento) : null } : {}) };
  if (id) { if (!(await db.eventoRelacionamento.updateMany({ where: { id }, data: dados })).count) fim("dados"); }
  else await db.eventoRelacionamento.create({ data: dados });
  fim();
}
export async function apagarEvento(f: FormData) { await membro(); const id = get(f, "id"); if (!id) fim("dados"); await db.eventoRelacionamento.deleteMany({ where: { id } }); fim(); }
export async function guardarConvidado(f: FormData) {
  await membro();
  const id = get(f, "id"), eventoId = get(f, "eventoId"), nome = get(f, "nome"), tipo = get(f, "tipo"), clienteId = get(f, "clienteId"), parceiroId = get(f, "parceiroId"), confirmado = get(f, "confirmado"), pessoas = get(f, "pessoas"), notas = get(f, "notas");
  if (!eventoId || (!nome && !clienteId && !parceiroId) || (clienteId && parceiroId) || nome.length > 200 || tipo.length > 120 || notas.length > 5000 || !["", "Sim", "Não", "Talvez"].includes(confirmado) || (pessoas && (!/^\d{1,6}$/.test(pessoas)))) fim("dados");
  const [evento, cliente, parceiro, existente] = await Promise.all([
    db.eventoRelacionamento.findUnique({ where: { id: eventoId }, select: { id: true } }),
    clienteId ? db.cliente.findFirst({ where: { id: clienteId, apagadoEm: null }, select: { id: true } }) : true,
    parceiroId ? db.parceiro.findUnique({ where: { id: parceiroId }, select: { id: true } }) : true,
    id ? db.convidado.findFirst({ where: { id, eventoId }, select: { id: true } }) : true,
  ]);
  if (!evento || !cliente || !parceiro || !existente) fim("dados");
  const dados = { nome: nome || null, tipo: tipo || null, clienteId: clienteId || null, parceiroId: parceiroId || null, confirmado: confirmado || null, pessoas: pessoas ? Number(pessoas) : null, notas: notas || null, conviteEnviado: f.get("conviteEnviado") === "on", followUpFeito: f.get("followUpFeito") === "on" };
  if (id) await db.convidado.updateMany({ where: { id, eventoId }, data: dados });
  else await db.convidado.create({ data: { ...dados, eventoId } });
  fim();
}
export async function apagarConvidado(f: FormData) { await membro(); const id = get(f, "id"), eventoId = get(f, "eventoId"); if (!id || !eventoId) fim("dados"); await db.convidado.deleteMany({ where: { id, eventoId } }); fim(); }
