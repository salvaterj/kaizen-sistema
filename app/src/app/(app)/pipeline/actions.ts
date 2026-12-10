"use server";

import { Etapa, Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { etapaAberta } from "~/server/calc/pipeline";
import { db } from "~/server/db";
import { diaUtc } from "../calendario/datas";
import { membroAtual } from "../dossies/lib";
import { urlPipeline } from "./lib";

async function autorizar() {
  const membro = await membroAtual();
  if (membro.papel === "LEITURA") redirect("/");
  return membro;
}

const opcional = z.string().trim().max(5000);
const data = z.union([z.iso.date(), z.literal("")]);
const pessoas = z.union([z.literal(""), z.string().regex(/^\d{1,6}$/)]);
const euros = z.union([z.literal(""), z.string().regex(/^\d{1,8}(\.\d{1,2})?$/)]);
const oportunidade = z.object({
  id: opcional,
  entrada: z.iso.date(),
  clienteId: opcional,
  nomeLead: opcional,
  prospectouId: opcional,
  origem: opcional,
  parceiroId: opcional,
  tipoEvento: opcional,
  dataEvento: data,
  pessoas,
  valor: euros,
  etapa: z.enum(Etapa),
  followUp: data,
  motivoPerda: opcional,
  notas: opcional,
  eventoId: opcional,
}).refine((v) => (v.clienteId || v.nomeLead) && (v.etapa !== "PERDIDO" || v.motivoPerda));

const valor = (f: FormData, chave: string) => String(f.get(chave) ?? "").trim();
const dataOpcional = (dia: string) => dia ? diaUtc(dia) : null;

function falhar(destino: Record<string, string> = {}, erro = "dados"): never {
  redirect(urlPipeline({ ...destino, erro }));
}

function atualizar() {
  revalidatePath("/pipeline");
  revalidatePath("/dossies");
  revalidatePath("/dossies/[id]", "page");
  revalidatePath("/calendario");
  revalidatePath("/");
}

async function bloquearOportunidade(tx: Prisma.TransactionClient, id: string) {
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(21892030, hashtext(${id}))`;
}

async function confirmarPreDossie(tx: Prisma.TransactionClient, etapa: Etapa, eventoId: string | null) {
  if (etapa === "GANHO" && eventoId) {
    await tx.evento.updateMany({ where: { id: eventoId, fase: "PRE_DOSSIE" }, data: { fase: "CONFIRMADO" } });
  }
}

function terminar(id: string, etapa: Etapa, eventoId: string | null) {
  atualizar();
  const query: Record<string, string> = { guardado: "1" };
  if (etapa === "GANHO" && !eventoId) query.ganho = id;
  redirect(urlPipeline(query));
}

export async function guardarOportunidade(form: FormData) {
  await autorizar();
  const id = valor(form, "id");
  const destino: Record<string, string> = id ? { editar: id } : { novo: "1" };
  const chaves = Object.keys(oportunidade.shape);
  const parsed = oportunidade.safeParse(Object.fromEntries(chaves.map((chave) => [chave, valor(form, chave)])));
  if (!parsed.success) falhar(destino);
  const v = parsed.data;
  const etapaAnterior = z.enum(Etapa).safeParse(valor(form, "etapaAnterior")).data;
  if (id && !etapaAnterior) falhar(destino);

  const [anterior, cliente, prospectou, parceiro, evento] = await Promise.all([
    id ? db.oportunidade.findUnique({
      where: { id },
      select: { etapa: true, clienteId: true, eventoId: true, prospectouId: true },
    }) : null,
    v.clienteId ? db.cliente.findUnique({
      where: { id: v.clienteId },
      select: { apagadoEm: true },
    }) : null,
    v.prospectouId ? db.membro.findUnique({
      where: { id: v.prospectouId },
      select: { ativo: true },
    }) : null,
    v.parceiroId ? db.parceiro.findUnique({ where: { id: v.parceiroId }, select: { id: true } }) : null,
    v.eventoId ? db.evento.findUnique({
      where: { id: v.eventoId },
      select: { clienteId: true, oportunidade: { select: { id: true } } },
    }) : null,
  ]);

  if (id && (!anterior || anterior.etapa !== etapaAnterior ||
      (anterior.clienteId ?? "") !== valor(form, "clienteAnterior") ||
      (anterior.eventoId ?? "") !== valor(form, "eventoAnterior"))) falhar(destino, "alterado");
  if ((v.clienteId && (!cliente || (cliente.apagadoEm && anterior?.clienteId !== v.clienteId))) ||
      (v.prospectouId && (!prospectou || (!prospectou.ativo && anterior?.prospectouId !== v.prospectouId))) ||
      (v.parceiroId && !parceiro) ||
      (v.eventoId && (!evento || evento.clienteId !== v.clienteId || (evento.oportunidade && evento.oportunidade.id !== id)))) {
    falhar(destino);
  }

  const resultado = await db.$transaction(async (tx) => {
    if (id) await bloquearOportunidade(tx, id);

    const dados = {
      entrada: diaUtc(v.entrada), clienteId: v.clienteId || null, nomeLead: v.nomeLead || null,
      prospectouId: v.prospectouId || null, origem: v.origem || null, parceiroId: v.parceiroId || null,
      tipoEvento: v.tipoEvento || null, dataEvento: dataOpcional(v.dataEvento), pessoas: v.pessoas ? Number(v.pessoas) : null,
      valor: v.valor ? new Prisma.Decimal(v.valor) : null, etapa: v.etapa, followUp: dataOpcional(v.followUp),
      motivoPerda: v.etapa === "PERDIDO" ? v.motivoPerda : null, notas: v.notas || null, eventoId: v.eventoId || null,
    };
    const guardada = anterior
      ? await tx.oportunidade.update({ where: { id, AND: anterior }, data: dados })
      : await tx.oportunidade.create({ data: dados });
    await confirmarPreDossie(tx, guardada.etapa, guardada.eventoId);
    return guardada;
  }).catch((error: unknown) => {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2025") falhar(destino, "alterado");
      if (error.code === "P2002" || error.code === "P2003") return null;
    }
    throw error;
  });

  if (!resultado) falhar(destino);
  terminar(resultado.id, resultado.etapa, resultado.eventoId);
}

export async function moverOportunidade(form: FormData) {
  await autorizar();
  const id = valor(form, "id");
  const etapa = z.enum(Etapa).safeParse(valor(form, "etapa"));
  const anterior = z.enum(Etapa).safeParse(valor(form, "de"));
  const motivo = opcional.safeParse(valor(form, "motivoPerda"));
  if (!id || !etapa.success || !anterior.success) falhar();
  if (etapa.data === "PERDIDO" && (!motivo.success || !motivo.data)) falhar({ perder: id }, "motivo");

  const resultado = await db.$transaction(async (tx) => {
    await bloquearOportunidade(tx, id);
    const guardada = await tx.oportunidade.update({
      where: { id, etapa: anterior.data },
      data: { etapa: etapa.data, motivoPerda: etapa.data === "PERDIDO" && motivo.success ? motivo.data : null },
    });
    await confirmarPreDossie(tx, guardada.etapa, guardada.eventoId);
    return guardada;
  }).catch((error: unknown) => {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") return null;
    throw error;
  });

  if (!resultado) falhar({}, "alterado");
  terminar(resultado.id, resultado.etapa, resultado.eventoId);
}

export async function apagarOportunidade(form: FormData) {
  const membro = await autorizar();
  const id = valor(form, "id");
  if (!id) falhar();
  const apagada = await db.$transaction(async (tx) => {
    await bloquearOportunidade(tx, id);
    const { count } = await tx.oportunidade.deleteMany({ where: { id } });
    if (!count) return false;
    await tx.registoAuditoria.create({
      data: { membroId: membro.id, acao: "APAGAR", entidade: "Oportunidade", entidadeId: id },
    });
    return true;
  });
  if (!apagada) falhar({}, "alterado");
  atualizar();
  redirect(urlPipeline({ apagado: "1" }));
}

const dossieSchema = z.object({
  dataInicio: z.iso.date(),
  dataFim: data,
  ocasiao: opcional,
  pessoas,
  valor: euros,
  prospectouId: opcional,
}).refine((v) => !v.dataFim || v.dataFim >= v.dataInicio);

export async function criarDossie(form: FormData) {
  await autorizar();
  const id = valor(form, "id");
  const parsed = dossieSchema.safeParse(Object.fromEntries(
    ["dataInicio", "dataFim", "ocasiao", "pessoas", "valor", "prospectouId"].map((chave) => [chave, valor(form, chave)]),
  ));
  if (!id || !parsed.success) falhar({ dossie: id });
  const dados = parsed.data;
  const clienteId = valor(form, "clienteId");
  const [cliente, prospectou] = await Promise.all([
    db.cliente.findFirst({ where: { id: clienteId, apagadoEm: null }, select: { id: true } }),
    dados.prospectouId ? db.membro.findUnique({
      where: { id: dados.prospectouId },
      select: { ativo: true },
    }) : null,
  ]);

  const resultado = await db.$transaction(async (tx) => {
    await bloquearOportunidade(tx, id);
    const lead = await tx.oportunidade.findUnique({ where: { id } });
    if (!lead?.clienteId || (!etapaAberta(lead.etapa) && lead.etapa !== "GANHO")) return null;
    if (lead.eventoId) return lead.eventoId;
    if (lead.etapa !== valor(form, "etapa") || lead.clienteId !== clienteId || !cliente ||
        (dados.prospectouId && (!prospectou || (!prospectou.ativo && dados.prospectouId !== lead.prospectouId)))) return null;

    const evento = await tx.evento.create({
      data: {
        clienteId: lead.clienteId,
        prospectouId: dados.prospectouId || null,
        meioContato: lead.origem === "Recomendação" ? "Indicação" : lead.origem,
        fase: lead.etapa === "GANHO" ? "CONFIRMADO" : "PRE_DOSSIE",
        dataInicio: diaUtc(dados.dataInicio),
        dataFim: dataOpcional(dados.dataFim),
        ocasiao: dados.ocasiao || null,
        pessoas: dados.pessoas ? Number(dados.pessoas) : null,
        valorVendido: dados.valor ? new Prisma.Decimal(dados.valor) : null,
      },
      select: { id: true },
    });
    await tx.oportunidade.update({
      where: { id, AND: { etapa: lead.etapa, clienteId, eventoId: null } },
      data: { eventoId: evento.id },
    });
    return evento.id;
  }).catch((error: unknown) => {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") return null;
    throw error;
  });

  if (!resultado) falhar({ dossie: id });
  atualizar();
  redirect(`/dossies/${resultado}`);
}
