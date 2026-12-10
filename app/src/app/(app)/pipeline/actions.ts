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
  return tx.oportunidade.findUnique({ where: { id } });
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

  const resultado = await db.$transaction(async (tx) => {
    const anterior = id ? await bloquearOportunidade(tx, id) : null;
    if (id && !anterior) return null;
    if (anterior && (
      anterior.etapa !== valor(form, "etapaAnterior") ||
      (anterior.clienteId ?? "") !== valor(form, "clienteAnterior") ||
      (anterior.eventoId ?? "") !== valor(form, "eventoAnterior")
    )) return null;

    const [cliente, membro, parceiro, evento] = await Promise.all([
      v.clienteId ? tx.cliente.findFirst({
        where: { id: v.clienteId, ...(anterior?.clienteId === v.clienteId ? {} : { apagadoEm: null }) },
        select: { id: true },
      }) : true,
      v.prospectouId ? tx.membro.findFirst({
        where: { id: v.prospectouId, ...(anterior?.prospectouId === v.prospectouId ? {} : { ativo: true }) },
        select: { id: true },
      }) : true,
      v.parceiroId ? tx.parceiro.findUnique({ where: { id: v.parceiroId }, select: { id: true } }) : true,
      v.eventoId ? tx.evento.findUnique({
        where: { id: v.eventoId },
        select: { clienteId: true, oportunidade: { select: { id: true } } },
      }) : null,
    ]);

    if (!cliente || !membro || !parceiro ||
        (v.eventoId && (!evento || evento.clienteId !== v.clienteId || (evento.oportunidade && evento.oportunidade.id !== id)))) {
      return null;
    }

    const dados = {
      entrada: diaUtc(v.entrada), clienteId: v.clienteId || null, nomeLead: v.nomeLead || null,
      prospectouId: v.prospectouId || null, origem: v.origem || null, parceiroId: v.parceiroId || null,
      tipoEvento: v.tipoEvento || null, dataEvento: dataOpcional(v.dataEvento), pessoas: v.pessoas ? Number(v.pessoas) : null,
      valor: v.valor ? new Prisma.Decimal(v.valor) : null, etapa: v.etapa, followUp: dataOpcional(v.followUp),
      motivoPerda: v.etapa === "PERDIDO" ? v.motivoPerda : null, notas: v.notas || null, eventoId: v.eventoId || null,
    };
    const guardada = id ? await tx.oportunidade.update({ where: { id }, data: dados }) : await tx.oportunidade.create({ data: dados });
    await confirmarPreDossie(tx, guardada.etapa, guardada.eventoId);
    return guardada;
  }).catch((error: unknown) => {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") return null;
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
    const lead = await bloquearOportunidade(tx, id);
    if (!lead || lead.etapa !== anterior.data) return null;

    const guardada = await tx.oportunidade.update({
      where: { id },
      data: { etapa: etapa.data, motivoPerda: etapa.data === "PERDIDO" && motivo.success ? motivo.data : null },
    });
    await confirmarPreDossie(tx, guardada.etapa, guardada.eventoId);
    return guardada;
  });

  if (!resultado) falhar({}, "alterado");
  terminar(resultado.id, resultado.etapa, resultado.eventoId);
}

export async function apagarOportunidade(form: FormData) {
  await autorizar();
  const id = valor(form, "id");
  if (!id) falhar();
  await db.$transaction(async (tx) => {
    await bloquearOportunidade(tx, id);
    await tx.oportunidade.deleteMany({ where: { id } });
  });
  atualizar();
  redirect(urlPipeline({ apagado: "1" }));
}

const clienteSchema = z.object({
  nome: z.string().trim().min(1).max(5000),
  telemovel: opcional,
  email: z.union([z.email(), z.literal("")]),
});

export async function criarClienteDoLead(form: FormData) {
  const membro = await autorizar();
  const id = valor(form, "id");
  const campos = ["nome", "telemovel", "email"] as const;
  const parsed = clienteSchema.safeParse(Object.fromEntries(campos.map((chave) => [chave, valor(form, chave)])));
  if (!id || !parsed.success) falhar({ cliente: id });

  const resultado = await db.$transaction(async (tx) => {
    const lead = await bloquearOportunidade(tx, id);
    if (!lead) return null;
    if (lead.clienteId) return lead;

    // Usa o mesmo bloqueio da criação de clientes para reservar o código K-xxxx.
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(21892027)`;
    const [codigos, parceiro] = await Promise.all([
      tx.cliente.findMany({ select: { codigo: true } }),
      lead.parceiroId
        ? tx.parceiro.findUnique({ where: { id: lead.parceiroId }, select: { nome: true } })
        : null,
    ]);
    const ultimo = codigos.reduce((maior, c) => Math.max(maior, Number(/^K-(\d+)$/.exec(c.codigo)?.[1] ?? 0)), 0);
    const cliente = await tx.cliente.create({
      data: {
        codigo: `K-${String(ultimo + 1).padStart(4, "0")}`,
        nome: parsed.data.nome,
        telemovel: parsed.data.telemovel || null,
        email: parsed.data.email || null,
        nivel: "Novo",
        origem: lead.origem,
        recomendadoPor: parceiro?.nome,
        parceiroOrigemId: lead.parceiroId,
      },
      select: { id: true },
    });
    await tx.registoAuditoria.create({
      data: { acao: "CRIAR", entidade: "Cliente", entidadeId: cliente.id, membroId: membro.id },
    });
    return tx.oportunidade.update({ where: { id }, data: { clienteId: cliente.id } });
  });

  if (!resultado) falhar();
  revalidatePath("/clientes");
  terminar(id, resultado.etapa, resultado.eventoId);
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

  const resultado = await db.$transaction(async (tx) => {
    const lead = await bloquearOportunidade(tx, id);
    if (!lead?.clienteId || (!etapaAberta(lead.etapa) && lead.etapa !== "GANHO")) return null;
    if (lead.eventoId) return lead.eventoId;
    if (lead.etapa !== valor(form, "etapa") || lead.clienteId !== valor(form, "clienteId")) return null;

    const [cliente, prospectou] = await Promise.all([
      tx.cliente.findFirst({ where: { id: lead.clienteId, apagadoEm: null }, select: { id: true } }),
      dados.prospectouId ? tx.membro.findFirst({
        where: { id: dados.prospectouId, ...(dados.prospectouId === lead.prospectouId ? {} : { ativo: true }) },
        select: { id: true },
      }) : true,
    ]);
    if (!cliente || !prospectou) return null;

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
    await tx.oportunidade.update({ where: { id }, data: { eventoId: evento.id } });
    return evento.id;
  });

  if (!resultado) falhar({ dossie: id });
  atualizar();
  redirect(`/dossies/${resultado}`);
}
