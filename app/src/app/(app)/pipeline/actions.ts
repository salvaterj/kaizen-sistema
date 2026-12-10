"use server";

import { Etapa, Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "~/server/db";
import { membroAtual } from "../dossies/lib";

async function autorizar() {
  const membro = await membroAtual();
  if (membro.papel === "LEITURA") throw new Error("Sem autorização.");
  return membro;
}
const opcional = z.string().trim().max(5000);
const data = z.union([z.iso.date(), z.literal("")]);
const schema = z.object({ id: opcional, entrada: z.iso.date(), clienteId: opcional, nomeLead: opcional, prospectouId: opcional, origem: opcional, parceiroId: opcional, tipoEvento: opcional, dataEvento: data, pessoas: z.union([z.literal(""), z.string().regex(/^\d{1,6}$/)]), valor: z.union([z.literal(""), z.string().regex(/^\d{1,8}(\.\d{1,2})?$/)]), etapa: z.nativeEnum(Etapa), followUp: data, motivoPerda: opcional, notas: opcional, eventoId: opcional }).refine(v => (v.clienteId || v.nomeLead) && (v.etapa !== "PERDIDO" || v.motivoPerda));
const date = (v: string) => v ? new Date(`${v}T00:00:00.000Z`) : null;
function falhar(): never { redirect("/pipeline?erro=dados"); }

export async function guardarOportunidade(form: FormData) {
  await autorizar();
  const keys = ["id", "entrada", "clienteId", "nomeLead", "prospectouId", "origem", "parceiroId", "tipoEvento", "dataEvento", "pessoas", "valor", "etapa", "followUp", "motivoPerda", "notas", "eventoId"];
  const parsed = schema.safeParse(Object.fromEntries(keys.map(k => [k, String(form.get(k) ?? "").trim()])));
  if (!parsed.success) falhar();
  const v = parsed.data;
  const anterior = v.id ? await db.oportunidade.findUnique({ where: { id: v.id } }) : null;
  if (v.id && !anterior) falhar();
  const [cliente, membro, parceiro, evento] = await Promise.all([
    v.clienteId ? db.cliente.findFirst({ where: { id: v.clienteId, ...(anterior?.clienteId === v.clienteId ? {} : { apagadoEm: null }) }, select: { id: true } }) : true,
    v.prospectouId ? db.membro.findFirst({ where: { id: v.prospectouId, ...(anterior?.prospectouId === v.prospectouId ? {} : { ativo: true }) }, select: { id: true } }) : true,
    v.parceiroId ? db.parceiro.findUnique({ where: { id: v.parceiroId }, select: { id: true } }) : true,
    v.eventoId ? db.evento.findUnique({ where: { id: v.eventoId }, select: { clienteId: true, oportunidade: { select: { id: true } } } }) : null,
  ]);
  if (!cliente || !membro || !parceiro || (v.eventoId && (!evento || evento.clienteId !== v.clienteId || (evento.oportunidade && evento.oportunidade.id !== v.id)))) falhar();
  const dados = { entrada: date(v.entrada)!, clienteId: v.clienteId || null, nomeLead: v.nomeLead || null, prospectouId: v.prospectouId || null, origem: v.origem || null, parceiroId: v.parceiroId || null, tipoEvento: v.tipoEvento || null, dataEvento: date(v.dataEvento), pessoas: v.pessoas ? Number(v.pessoas) : null, valor: v.valor ? new Prisma.Decimal(v.valor) : null, etapa: v.etapa, followUp: date(v.followUp), motivoPerda: v.motivoPerda || null, notas: v.notas || null, eventoId: v.eventoId || null };
  await db.$transaction(async tx => {
    if (v.id) await tx.oportunidade.update({ where: { id: v.id }, data: dados });
    else await tx.oportunidade.create({ data: dados });
    if (v.etapa === "GANHO" && v.eventoId) await tx.evento.updateMany({ where: { id: v.eventoId, fase: "PRE_DOSSIE" }, data: { fase: "CONFIRMADO" } });
  });
  revalidatePath("/pipeline"); revalidatePath("/dossies");
  redirect("/pipeline?guardado=1");
}

export async function criarDossie(form: FormData) {
  await autorizar();
  const id = String(form.get("id") ?? "");
  const resultado = await db.$transaction(async tx => {
    const p = await tx.oportunidade.findUnique({ where: { id } });
    if (!p?.clienteId || p.eventoId || p.etapa === "PERDIDO") return null;
    const evento = await tx.evento.create({ data: { clienteId: p.clienteId, prospectouId: p.prospectouId, meioContato: p.origem, fase: p.etapa === "GANHO" ? "CONFIRMADO" : "PRE_DOSSIE", dataInicio: p.dataEvento ?? new Date(new Date().toISOString().slice(0, 10) + "T00:00:00Z"), ocasiao: p.tipoEvento, pessoas: p.pessoas, valorVendido: p.valor } });
    const atualizado = await tx.oportunidade.updateMany({ where: { id, eventoId: null, clienteId: p.clienteId, etapa: p.etapa }, data: { eventoId: evento.id } });
    if (!atualizado.count) throw new Error("A oportunidade foi alterada. Tente novamente.");
    return evento;
  });
  if (!resultado) falhar();
  revalidatePath("/pipeline"); revalidatePath("/dossies");
  redirect(`/dossies/${resultado.id}`);
}
