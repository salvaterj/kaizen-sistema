"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "~/server/db";
import { hojeLisboa } from "../datas/lib";
import { acessoOperacional, campo, dataValida, hrefCom } from "../parceiros/lib";
import { ESTADOS, type FiltrosOcorrencia } from "./estado";

function fim(filtros: FiltrosOcorrencia, aviso: Record<string, string>, id?: string): never {
  if (!aviso.erro) {
    revalidatePath("/ocorrencias");
    revalidatePath("/clientes/[id]", "page");
    revalidatePath("/");
  }
  const editor = id === undefined ? {} : id ? { editar: id } : { novo: "1" };
  redirect(hrefCom("/ocorrencias", { ...filtros, ...editor, ...aviso }));
}

export async function guardarOcorrencia(filtros: FiltrosOcorrencia, form: FormData) {
  const membro = await acessoOperacional();
  const id = campo(form, "id");
  const data = dataValida(campo(form, "data"));
  const clienteId = campo(form, "clienteId") || null;
  const eventoId = campo(form, "eventoId") || null;
  const tipo = campo(form, "tipo");
  const descricao = campo(form, "descricao");
  const gravidade = campo(form, "gravidade");
  const acao = campo(form, "acao");
  const estado = campo(form, "estado");
  const resolucao = campo(form, "dataResolucao");
  const licao = campo(form, "licao");
  const dataResolucao = estado === "Resolvida" ? (resolucao ? dataValida(resolucao) : hojeLisboa()) : null;

  if (!data || !tipo || !descricao || !ESTADOS.some((valor) => valor === estado)
    || [tipo, gravidade].some((valor) => valor.length > 200)
    || [descricao, acao, licao].some((valor) => valor.length > 5000)
    || (estado === "Resolvida" && (!dataResolucao || dataResolucao < data))) {
    fim(filtros, { erro: "dados" }, id);
  }

  const [cliente, evento] = await Promise.all([
    clienteId ? db.cliente.findFirst({ where: { id: clienteId, apagadoEm: null }, select: { id: true } }) : null,
    eventoId ? db.evento.findUnique({ where: { id: eventoId }, select: { clienteId: true } }) : null,
  ]);
  if ((clienteId && !cliente) || (eventoId && !evento) || (clienteId && evento && evento.clienteId !== clienteId)) {
    fim(filtros, { erro: "ligacao" }, id);
  }

  const dados = {
    data, clienteId, eventoId, tipo, descricao, estado, dataResolucao,
    gravidade: gravidade || null, acao: acao || null, licao: licao || null,
  };
  try {
    await db.$transaction(async (tx) => {
      const ocorrencia = id
        ? await tx.ocorrencia.update({ where: { id }, data: dados, select: { id: true } })
        : await tx.ocorrencia.create({ data: dados, select: { id: true } });
      await tx.registoAuditoria.create({
        data: { membroId: membro.id, acao: id ? "EDITAR" : "CRIAR", entidade: "Ocorrencia", entidadeId: ocorrencia.id },
      });
    });
  } catch {
    fim(filtros, { erro: "guardar" }, id);
  }
  fim(filtros, { guardado: "1" });
}

export async function resolverOcorrencia(filtros: FiltrosOcorrencia, form: FormData) {
  const membro = await acessoOperacional();
  const id = campo(form, "id");
  const hoje = hojeLisboa();
  const atualizado = await db.$transaction(async (tx) => {
    const resultado = await tx.ocorrencia.updateMany({
      where: { id, data: { lte: hoje }, estado: { not: "Resolvida" } },
      data: { estado: "Resolvida", dataResolucao: hoje },
    });
    if (!resultado.count) return false;
    await tx.registoAuditoria.create({
      data: { membroId: membro.id, acao: "EDITAR", entidade: "Ocorrencia", entidadeId: id },
    });
    return true;
  });
  fim(filtros, atualizado ? { resolvida: "1" } : { erro: "resolver" });
}

export async function apagarOcorrencia(filtros: FiltrosOcorrencia, form: FormData) {
  const membro = await acessoOperacional();
  const id = campo(form, "id");
  if (!id) fim(filtros, { erro: "dados" });
  const apagado = await db.$transaction(async (tx) => {
    const resultado = await tx.ocorrencia.deleteMany({ where: { id } });
    if (!resultado.count) return false;
    await tx.registoAuditoria.create({
      data: { membroId: membro.id, acao: "APAGAR", entidade: "Ocorrencia", entidadeId: id },
    });
    return true;
  });
  fim(filtros, apagado ? { apagado: "1" } : { erro: "guardar" });
}
