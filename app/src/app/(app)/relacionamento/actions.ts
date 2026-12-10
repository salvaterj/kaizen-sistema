"use server";

import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "~/server/db";
import { hojeLisboa } from "../datas/lib";
import { acessoOperacional, campo, dataValida, hrefCom } from "../parceiros/lib";
import { CONFIRMACOES, detalheEvento } from "./resumo";

function atualizar(eventoId?: string) {
  revalidatePath("/relacionamento");
  revalidatePath("/");
  if (eventoId) revalidatePath(detalheEvento(eventoId));
}

function fim(eventoId: string, aviso: Record<string, string | undefined>): never {
  if (!aviso.erro) atualizar(eventoId);
  redirect(hrefCom(eventoId ? detalheEvento(eventoId) : "/relacionamento", aviso));
}

export async function guardarEvento(form: FormData) {
  const membro = await acessoOperacional();
  const id = campo(form, "id");
  const nome = campo(form, "nome");
  const dataTexto = campo(form, "data");
  const data = dataValida(dataTexto);
  const notas = campo(form, "notas");
  const orcamento = campo(form, "orcamento").replace(",", ".");
  const direcao = membro.papel === "DIRECAO";
  const editor = id ? { editar: "1" } : { novo: "1" };

  if (!nome || nome.length > 200 || notas.length > 5000 || (dataTexto && !data)
    || (!direcao && form.has("orcamento")) || (orcamento && !/^\d{1,8}(\.\d{1,2})?$/.test(orcamento))) {
    fim(id, { erro: "evento", ...editor });
  }

  const dados = {
    nome, data, notas: notas || null,
    ...(direcao ? { orcamento: orcamento ? new Prisma.Decimal(orcamento) : null } : {}),
  };
  let guardado;
  try {
    guardado = id
      ? await db.eventoRelacionamento.update({ where: { id }, data: dados, select: { id: true } })
      : await db.eventoRelacionamento.create({ data: dados, select: { id: true } });
  } catch {
    fim(id, { erro: "evento", ...editor });
  }
  fim(guardado.id, { guardado: "evento" });
}

export async function apagarEvento(form: FormData) {
  const membro = await acessoOperacional();
  const id = campo(form, "id");
  if (!id) fim("", { erro: "evento" });
  try {
    await db.$transaction(async (tx) => {
      const convidados = await tx.convidado.findMany({
        where: { eventoId: id },
        select: { id: true },
      });
      await tx.eventoRelacionamento.delete({ where: { id }, select: { id: true } });
      if (convidados.length) {
        await tx.registoAuditoria.createMany({
          data: convidados.map((convidado) => ({
            membroId: membro.id, acao: "APAGAR", entidade: "Convidado", entidadeId: convidado.id,
          })),
        });
      }
    }, { isolationLevel: "Serializable" });
  } catch {
    fim(id, { erro: "apagar", editar: "1" });
  }
  revalidatePath(detalheEvento(id));
  fim("", { apagado: "1" });
}

export async function guardarConvidado(eventoId: string, form: FormData) {
  const membro = await acessoOperacional();
  const id = campo(form, "id");
  const nome = campo(form, "nome");
  const tipo = campo(form, "tipo");
  const clienteId = campo(form, "clienteId") || null;
  const parceiroId = campo(form, "parceiroId") || null;
  const confirmado = campo(form, "confirmado");
  const pessoas = campo(form, "pessoas");
  const notas = campo(form, "notas");
  const editor = id ? { convidado: id } : { novoConvidado: "1" };

  if (!eventoId || (!nome && !clienteId && !parceiroId) || (clienteId && parceiroId)
    || nome.length > 200 || tipo.length > 150 || notas.length > 5000
    || (confirmado && !CONFIRMACOES.some((opcao) => opcao === confirmado)) || (pessoas && !/^\d{1,6}$/.test(pessoas))) {
    fim(eventoId, { erro: "convidado", ...editor });
  }

  const dados = {
    nome: nome || null, tipo: tipo || null, clienteId, parceiroId, confirmado: confirmado || null,
    pessoas: pessoas ? Number(pessoas) : null, notas: notas || null,
    conviteEnviado: form.get("conviteEnviado") === "on", followUpFeito: form.get("followUpFeito") === "on",
  };
  try {
    await db.$transaction(async (tx) => {
      if (clienteId) {
        const cliente = await tx.cliente.findFirst({ where: { id: clienteId, apagadoEm: null }, select: { id: true } });
        if (!cliente) throw new Error("Cliente indisponível");
      }
      const convidado = id
        ? await tx.convidado.update({ where: { id, eventoId }, data: dados, select: { id: true } })
        : await tx.convidado.create({ data: { ...dados, eventoId }, select: { id: true } });
      await tx.registoAuditoria.create({
        data: { membroId: membro.id, acao: id ? "EDITAR" : "CRIAR", entidade: "Convidado", entidadeId: convidado.id },
      });
    });
  } catch {
    fim(eventoId, { erro: "convidado", ...editor });
  }
  fim(eventoId, { guardado: "convidado" });
}

export async function apagarConvidado(eventoId: string, form: FormData) {
  const membro = await acessoOperacional();
  const id = campo(form, "id");
  if (!id || !eventoId) fim(eventoId, { erro: "convidado" });
  const apagado = await db.$transaction(async (tx) => {
    const resultado = await tx.convidado.deleteMany({ where: { id, eventoId } });
    if (!resultado.count) return false;
    await tx.registoAuditoria.create({
      data: { membroId: membro.id, acao: "APAGAR", entidade: "Convidado", entidadeId: id },
    });
    return true;
  });
  fim(eventoId, apagado ? { apagado: "1" } : { erro: "apagar" });
}

export async function atualizarConvidado(eventoId: string, id: string, campo: string, valor: string) {
  const membro = await acessoOperacional();
  let dados: Prisma.ConvidadoUpdateManyMutationInput;
  switch (campo) {
    case "conviteEnviado":
    case "followUpFeito":
      if (valor !== "true" && valor !== "false") return false;
      dados = { [campo]: valor === "true" };
      break;
    case "confirmado":
      if (valor && !CONFIRMACOES.some((opcao) => opcao === valor)) return false;
      dados = { confirmado: valor || null };
      break;
    case "pessoas":
      if (valor && !/^\d{1,6}$/.test(valor)) return false;
      dados = { pessoas: valor === "" ? null : Number(valor) };
      break;
    default:
      return false;
  }

  const guardado = await db.$transaction(async (tx) => {
    const resultado = await tx.convidado.updateMany({
      where: {
        id, eventoId,
        ...(campo === "followUpFeito" ? { confirmado: "Sim", evento: { data: { lt: hojeLisboa() } } } : {}),
      },
      data: dados,
    });
    if (!resultado.count) return false;
    await tx.registoAuditoria.create({
      data: { membroId: membro.id, acao: "EDITAR", entidade: "Convidado", entidadeId: id },
    });
    return true;
  });
  if (guardado) atualizar(eventoId);
  return guardado;
}
