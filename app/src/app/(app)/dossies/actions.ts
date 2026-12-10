"use server";

import type { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "~/server/db";
import { auditarEvento, hojeLisboa, itensEquipamento, membroAtual, portoes, urlDossie, type AbaDossie } from "./lib";
import { nomesMencionados, primeiroNome } from "./mencoes";

const texto = z.string().trim().max(5000).transform(v => v || null);
const dia = z.union([z.iso.date(), z.literal("")]).transform(v => v ? new Date(`${v}T00:00:00Z`) : null);
const checkbox = z.enum(["on", ""]).transform(v => v === "on");
const identificador = z.string().trim().max(100);
const idObrigatorio = identificador.min(1);
const dinheiro = z.string().trim().regex(/^(?:\d{1,8}(?:[.,]\d{1,2})?)?$/)
  .transform(v => v ? v.replace(",", ".") : null);

const comercial = z.object({
  clienteId: idObrigatorio,
  fase: z.enum(["PRE_DOSSIE", "CONFIRMADO", "CANCELADO"]),
  dataInicio: z.iso.date().transform(v => new Date(`${v}T00:00:00Z`)),
  dataFim: dia,
  horario: texto,
  hora: z.union([z.literal(""), z.iso.time({ precision: -1 })]).transform(v => v || null),
  endereco: texto,
  cidade: texto,
  codigoPostal: texto,
  ocasiao: texto,
  pessoas: z.union([z.literal(""), z.string().regex(/^\d{1,6}$/)]).transform(v => v ? Number(v) : null),
  lingua: texto,
  menuVendido: texto,
  restricoes: texto,
  meioContato: texto,
  prospectouId: identificador.transform(v => v || null),
  valorVendido: dinheiro,
  travelFee: dinheiro,
  valorSinal: dinheiro,
  taxaIva: dinheiro.refine(v => v === null || Number(v) <= 100).transform(v => v ?? "23"),
  dataSinal: dia,
  dataPagoFinal: dia,
  comFatura: checkbox,
  sinalRecebido: checkbox,
  pagoFinal: checkbox,
}).refine(v => !v.dataFim || v.dataFim >= v.dataInicio);

function campo(form: FormData, nome: string) {
  return form.get(nome) ?? "";
}

function campos(form: FormData, schema: Record<string, unknown>) {
  return Object.fromEntries(Object.keys(schema).map(nome => [nome, campo(form, nome)]));
}

function erro(id: string, aba: AbaDossie, editar?: string): never {
  redirect(id ? urlDossie(id, aba, { erro: "dados", ...(editar ? { editar } : {}) }) : "/dossies/novo?erro=dados");
}

async function autorizarEdicao() {
  const membro = await membroAtual();
  if (membro.papel === "LEITURA") throw new Error("Sem autorização.");
  return membro;
}

function atualizarPaginas(id: string) {
  revalidatePath("/dossies");
  revalidatePath(urlDossie(id));
  revalidatePath("/");
}

// As edições que leem o valor anterior do mesmo evento têm de decorrer por ordem.
async function bloquearDossie(tx: Prisma.TransactionClient, id: string) {
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(21892028, hashtext(${id}))`;
}

type EstadoPortoes = Partial<Record<(typeof portoes)[number][1], boolean>>;
async function registarPortoes(tx: Prisma.TransactionClient, eventoId: string, membroId: string, antes: EstadoPortoes, depois: EstadoPortoes) {
  const alterados = portoes.flatMap(([portao, campo]) => {
    const marcado = depois[campo];
    return marcado !== undefined && marcado !== (antes[campo] ?? false) ? [{ eventoId, membroId, portao, marcado }] : [];
  });
  if (alterados.length) await tx.portaoRegisto.createMany({ data: alterados });
}

async function membrosValidos(tx: Prisma.TransactionClient, ids: string[], anteriores: readonly (string | null)[] = []) {
  const novos = ids.filter(id => !anteriores.includes(id));
  if (novos.length === 0) return true;
  return await tx.membro.count({ where: { id: { in: novos }, ativo: true } }) === novos.length;
}

export async function guardarDossie(form: FormData) {
  const membro = await autorizarEdicao();
  const id = identificador.parse(campo(form, "id"));
  const parsed = comercial.safeParse(campos(form, comercial.shape));
  if (!parsed.success) erro(id, "comercial", "comercial");
  const dados = parsed.data;
  const evento = await db.$transaction(async tx => {
    if (id) await bloquearDossie(tx, id);
    const antes = id ? await tx.evento.findUnique({
      where: { id },
      select: { clienteId: true, prospectouId: true, sinalRecebido: true, fase: true, oportunidade: { select: { id: true } } },
    }) : null;
    if (id && !antes) return null;
    if (antes?.oportunidade && antes.clienteId !== dados.clienteId) return null;
    const cliente = await tx.cliente.findFirst({
      where: { id: dados.clienteId, ...(antes?.clienteId === dados.clienteId ? {} : { apagadoEm: null }) },
      select: { id: true },
    });
    if (!cliente || (dados.prospectouId && !await membrosValidos(tx, [dados.prospectouId], [antes?.prospectouId ?? null]))) return null;

    if (antes?.fase === "PRE_DOSSIE" && dados.fase === "CONFIRMADO") {
      await ganharOportunidade(tx, id);
    }
    const alterado = id
      ? await tx.evento.update({ where: { id }, data: dados, select: { id: true } })
      : await tx.evento.create({ data: dados, select: { id: true } });
    await registarPortoes(tx, alterado.id, membro.id, antes ?? {}, dados);
    await auditarEvento(tx, membro.id, id ? "EDITAR" : "CRIAR", alterado.id, { secao: "Comercial" });
    return alterado;
  });
  if (!evento) erro(id, "comercial", "comercial");
  atualizarPaginas(evento.id);
  revalidatePath("/pipeline");
  redirect(urlDossie(evento.id, id ? "comercial" : "resumo", { guardado: "1" }));
}

function ganharOportunidade(tx: Prisma.TransactionClient, eventoId: string) {
  return tx.oportunidade.updateMany({
    where: { eventoId, etapa: { in: ["LEAD", "PROPOSTA_ENVIADA", "NEGOCIACAO"] } },
    data: { etapa: "GANHO", motivoPerda: null },
  });
}

export async function confirmarVenda(id: string) {
  const membro = await autorizarEdicao();
  idObrigatorio.parse(id);
  await db.$transaction(async tx => {
    await bloquearDossie(tx, id);
    const anterior = await tx.evento.findUnique({ where: { id }, select: { fase: true } });
    if (anterior?.fase !== "PRE_DOSSIE") return;
    await ganharOportunidade(tx, id);
    const confirmado = await tx.evento.updateMany({ where: { id, fase: "PRE_DOSSIE" }, data: { fase: "CONFIRMADO" } });
    if (confirmado.count) await auditarEvento(tx, membro.id, "EDITAR", id, { acao: "Confirmar venda" });
  });
  atualizarPaginas(id);
  revalidatePath("/pipeline");
  redirect(urlDossie(id, "resumo", { guardado: "1" }));
}

export async function marcarPortao(id: string, codigo: string, marcado: boolean) {
  const membro = await autorizarEdicao();
  idObrigatorio.parse(id);
  const portao = portoes.find(([p]) => p === codigo);
  if (!portao || typeof marcado !== "boolean") throw new Error("Portão inválido.");
  const [nome, campo] = portao;
  await db.$transaction(async tx => {
    await bloquearDossie(tx, id);
    const alterado = await tx.evento.updateMany({ where: { id, [campo]: !marcado }, data: { [campo]: marcado } });
    if (!alterado.count) return;
    await tx.portaoRegisto.create({ data: { eventoId: id, membroId: membro.id, portao: nome, marcado } });
    await auditarEvento(tx, membro.id, "EDITAR", id, { portao: nome, marcado });
  });
  atualizarPaginas(id);
}

const cozinha = z.object({
  chefId: identificador.transform(v => v || null),
  equipamentos: texto.refine(v => itensEquipamento(v).every(item => item.length <= 500)),
  obsFnb: texto,
  menuAprovado: checkbox,
});
const operacao = z.object({
  itinerario: texto,
  obsOperacao: texto,
  grupoFeito: checkbox,
  horarioAvisado: checkbox,
  briefingDado: checkbox,
});
const ids = z.array(idObrigatorio).transform(valores => [...new Set(valores)]);

export async function guardarCozinha(id: string, form: FormData) {
  const membro = await autorizarEdicao();
  idObrigatorio.parse(id);
  const parsed = cozinha.safeParse(campos(form, cozinha.shape));
  const staff = ids.safeParse(form.getAll("staffCozinha"));
  const fornecedores = ids.safeParse(form.getAll("fornecedores"));
  if (!parsed.success || !staff.success || !fornecedores.success) erro(id, "cozinha", "cozinha");
  const dados = parsed.data;
  const alterado = await db.$transaction(async tx => {
    await bloquearDossie(tx, id);
    const antes = await tx.evento.findUnique({
      where: { id }, select: { chefId: true, menuAprovado: true, staffCozinha: { select: { membroId: true } } },
    });
    if (!antes) return false;
    const anteriores = antes.staffCozinha.map(e => e.membroId);
    if (!await membrosValidos(tx, staff.data, anteriores)) return false;
    if (dados.chefId && !await membrosValidos(tx, [dados.chefId], [antes.chefId])) return false;
    if (await tx.fornecedor.count({ where: { id: { in: fornecedores.data } } }) !== fornecedores.data.length) return false;

    await tx.evento.update({ where: { id }, data: dados });
    await tx.escalaCozinha.deleteMany({ where: { eventoId: id, membroId: { notIn: staff.data } } });
    await tx.escalaCozinha.createMany({ data: staff.data.map(membroId => ({ eventoId: id, membroId })), skipDuplicates: true });
    await tx.eventoFornecedor.deleteMany({ where: { eventoId: id, fornecedorId: { notIn: fornecedores.data } } });
    await tx.eventoFornecedor.createMany({
      data: fornecedores.data.map(fornecedorId => ({ eventoId: id, fornecedorId })),
      skipDuplicates: true,
    });
    await tx.equipamentoCheck.deleteMany({ where: { eventoId: id, item: { notIn: itensEquipamento(dados.equipamentos) } } });
    await registarPortoes(tx, id, membro.id, antes, dados);
    await auditarEvento(tx, membro.id, "EDITAR", id, { secao: "Cozinha F&B" });
    return true;
  });
  if (!alterado) erro(id, "cozinha", "cozinha");
  atualizarPaginas(id);
  redirect(urlDossie(id, "cozinha", { guardado: "1" }));
}

export async function marcarEquipamento(id: string, item: string, feito: boolean) {
  const membro = await autorizarEdicao();
  idObrigatorio.parse(id);
  if (typeof item !== "string" || item.length > 500 || typeof feito !== "boolean") erro(id, "cozinha");
  await db.$transaction(async tx => {
    await bloquearDossie(tx, id);
    const evento = await tx.evento.findUnique({ where: { id }, select: { equipamentos: true } });
    if (!evento || !itensEquipamento(evento.equipamentos).includes(item)) return;
    const where = { eventoId_item: { eventoId: id, item } };
    const antes = await tx.equipamentoCheck.findUnique({ where, select: { feito: true } });
    if (feito === (antes?.feito ?? false)) return;
    await tx.equipamentoCheck.upsert({ where, create: { eventoId: id, item, feito }, update: { feito } });
    await auditarEvento(tx, membro.id, "EDITAR", id, { secao: "Equipamentos", feito });
  });
  revalidatePath(urlDossie(id));
}

export async function guardarOperacao(id: string, form: FormData) {
  const membro = await autorizarEdicao();
  idObrigatorio.parse(id);
  const parsed = operacao.safeParse(campos(form, operacao.shape));
  const staff = ids.safeParse(form.getAll("staffSala"));
  if (!parsed.success || !staff.success) erro(id, "operacao", "operacao");
  const alterado = await db.$transaction(async tx => {
    await bloquearDossie(tx, id);
    const antes = await tx.evento.findUnique({
      where: { id },
      select: { grupoFeito: true, horarioAvisado: true, briefingDado: true, staffSala: { select: { membroId: true } } },
    });
    if (!antes || !await membrosValidos(tx, staff.data, antes.staffSala.map(e => e.membroId))) return false;
    await tx.evento.update({ where: { id }, data: parsed.data });
    await tx.escalaSala.deleteMany({ where: { eventoId: id, membroId: { notIn: staff.data } } });
    await tx.escalaSala.createMany({ data: staff.data.map(membroId => ({ eventoId: id, membroId })), skipDuplicates: true });
    await registarPortoes(tx, id, membro.id, antes, parsed.data);
    await auditarEvento(tx, membro.id, "EDITAR", id, { secao: "Operação" });
    return true;
  });
  if (!alterado) erro(id, "operacao", "operacao");
  atualizarPaginas(id);
  redirect(urlDossie(id, "operacao", { guardado: "1" }));
}

const posEvento = z.object({
  satisfacao: z.enum(["", "1", "2", "3", "4", "5"]).transform(v => v ? Number(v) : null),
  feedback: texto,
  correuBem: texto,
  melhorar: texto,
  notasProximo: texto,
  reclamacao: checkbox,
  posServicoFeito: checkbox,
});

export async function guardarPosEvento(id: string, form: FormData) {
  const membro = await autorizarEdicao();
  idObrigatorio.parse(id);
  const parsed = posEvento.safeParse(campos(form, posEvento.shape));
  if (!parsed.success) erro(id, "pos-evento", "pos-evento");
  const dados = parsed.data;
  const resultado = await db.$transaction(async tx => {
    await bloquearDossie(tx, id);
    const antes = await tx.evento.findUnique({ where: { id }, select: { clienteId: true, reclamacao: true } });
    if (!antes) return null;
    await tx.evento.update({ where: { id }, data: dados });
    const abrirOcorrencia = dados.reclamacao && !antes.reclamacao;
    if (abrirOcorrencia) {
      await tx.ocorrencia.create({
        data: {
          data: hojeLisboa(),
          eventoId: id,
          clienteId: antes.clienteId,
          tipo: "Reclamação",
          descricao: dados.feedback || "Reclamação registada no pós-evento.",
        },
      });
    }
    await auditarEvento(tx, membro.id, "EDITAR", id, { secao: "Pós-evento", abriuOcorrencia: abrirOcorrencia });
    return { abrirOcorrencia, clienteId: antes.clienteId };
  });
  if (!resultado) erro(id, "pos-evento", "pos-evento");
  atualizarPaginas(id);
  revalidatePath(`/clientes/${resultado.clienteId}`);
  if (resultado.abrirOcorrencia) revalidatePath("/ocorrencias");
  redirect(urlDossie(id, "pos-evento", { guardado: "1", ...(resultado.abrirOcorrencia ? { ocorrencia: "1" } : {}) }));
}

export async function marcarPosServico(id: string) {
  const membro = await autorizarEdicao();
  idObrigatorio.parse(id);
  const hoje = hojeLisboa();
  await db.$transaction(async tx => {
    await bloquearDossie(tx, id);
    const alterado = await tx.evento.updateMany({
      where: {
        id, posServicoFeito: false, fase: "CONFIRMADO",
        OR: [{ dataFim: { lt: hoje } }, { dataFim: null, dataInicio: { lt: hoje } }],
      },
      data: { posServicoFeito: true },
    });
    if (alterado.count) await auditarEvento(tx, membro.id, "EDITAR", id, { secao: "Pós-serviço" });
  });
  atualizarPaginas(id);
}

async function destinatariosMencao(tx: Prisma.TransactionClient, eventoId: string, autorId: string, texto: string) {
  const nomes = nomesMencionados(texto);
  if (!nomes.size) return [];
  const membros = await tx.membro.findMany({
    where: {
      ativo: true, id: { not: autorId },
      OR: [
        { papel: { not: "LEITURA" } },
        { eventosChef: { some: { id: eventoId } } },
        { escalasCozinha: { some: { eventoId } } },
        { escalasSala: { some: { eventoId } } },
      ],
    },
    select: { id: true, nome: true },
  });
  return membros.filter(m => nomes.has(primeiroNome(m.nome))).map(m => m.id);
}

function auditarComentario(tx: Prisma.TransactionClient, membroId: string, eventoId: string, entidadeId: string, acao: "CRIAR" | "EDITAR" | "APAGAR") {
  return tx.registoAuditoria.create({ data: { membroId, acao, entidade: "Comentario", entidadeId, detalhe: { eventoId } } });
}

export async function guardarComentario(id: string, comentarioId: string | null, form: FormData) {
  const membro = await autorizarEdicao();
  idObrigatorio.parse(id);
  if (comentarioId !== null) idObrigatorio.parse(comentarioId);
  const parsed = z.string().trim().min(1).max(5000).safeParse(form.get("texto"));
  if (!parsed.success) erro(id, "comentarios", comentarioId ?? undefined);
  const texto = parsed.data;
  const guardado = await db.$transaction(async tx => {
    await bloquearDossie(tx, id);
    const origem = { eventoId: id, autorId: membro.id };
    if (comentarioId) {
      const comentario = await tx.comentario.updateMany({ where: { id: comentarioId, ...origem }, data: { texto } });
      if (!comentario.count) return null;
      const destinatarios = await destinatariosMencao(tx, id, membro.id, texto);
      await tx.mencao.deleteMany({ where: { comentarioId, membroId: { notIn: destinatarios } } });
      await tx.mencao.createMany({ data: destinatarios.map(membroId => ({ comentarioId, membroId })), skipDuplicates: true });
      await auditarComentario(tx, membro.id, id, comentarioId, "EDITAR");
      return comentarioId;
    }

    const destinatarios = await destinatariosMencao(tx, id, membro.id, texto);
    const comentario = await tx.comentario.create({
      data: { ...origem, texto, mencoes: { create: destinatarios.map(membroId => ({ membroId })) } },
      select: { id: true },
    });
    await auditarComentario(tx, membro.id, id, comentario.id, "CRIAR");
    return comentario.id;
  });
  if (!guardado) erro(id, "comentarios");
  atualizarPaginas(id);
  redirect(`${urlDossie(id, "comentarios")}#comentario-${guardado}`);
}

export async function apagarComentario(id: string, comentarioId: string) {
  const membro = await autorizarEdicao();
  idObrigatorio.parse(id);
  idObrigatorio.parse(comentarioId);
  const apagado = await db.$transaction(async tx => {
    await bloquearDossie(tx, id);
    const resultado = await tx.comentario.deleteMany({ where: { id: comentarioId, eventoId: id, autorId: membro.id } });
    if (!resultado.count) return false;
    await auditarComentario(tx, membro.id, id, comentarioId, "APAGAR");
    return true;
  });
  if (!apagado) erro(id, "comentarios");
  atualizarPaginas(id);
  redirect(urlDossie(id, "comentarios"));
}

const novaTarefa = z.object({
  titulo: z.string().trim().min(1).max(200),
  responsavelId: idObrigatorio,
  vencimento: dia,
  notas: texto,
});

export async function criarTarefa(id: string, form: FormData) {
  const membro = await autorizarEdicao();
  idObrigatorio.parse(id);
  const parsed = novaTarefa.safeParse(campos(form, novaTarefa.shape));
  if (!parsed.success) erro(id, "tarefas", "tarefa");
  const dados = parsed.data;
  const criada = await db.$transaction(async tx => {
    if (!await membrosValidos(tx, [dados.responsavelId])) return false;
    await tx.tarefa.create({ data: { ...dados, eventoId: id, criadoPorId: membro.id } });
    await auditarEvento(tx, membro.id, "EDITAR", id, { secao: "Tarefas", acao: "Criar tarefa" });
    return true;
  });
  if (!criada) erro(id, "tarefas", "tarefa");
  atualizarPaginas(id);
  revalidatePath("/tarefas");
  redirect(urlDossie(id, "tarefas", { guardado: "1" }));
}

export async function marcarTarefa(id: string, tarefaId: string, feito: boolean) {
  const membro = await autorizarEdicao();
  idObrigatorio.parse(id);
  idObrigatorio.parse(tarefaId);
  if (typeof feito !== "boolean") erro(id, "tarefas");
  await db.$transaction(async tx => {
    const alterada = await tx.tarefa.updateMany({
      where: { id: tarefaId, eventoId: id, feito: !feito },
      data: { feito, feitoEm: feito ? new Date() : null },
    });
    if (alterada.count) await auditarEvento(tx, membro.id, "EDITAR", id, { secao: "Tarefas", feito });
  });
  atualizarPaginas(id);
  revalidatePath("/tarefas");
}

export async function apagarDossie(id: string) {
  const membro = await membroAtual();
  if (membro.papel !== "DIRECAO") throw new Error("Sem autorização.");
  idObrigatorio.parse(id);
  const resultado = await db.$transaction(async tx => {
    await bloquearDossie(tx, id);
    const evento = await tx.evento.findUnique({ where: { id }, select: { id: true } });
    if (!evento) return "ausente";

    // Bloqueia inserções com FK para este evento até terminar a verificação dos ficheiros.
    await tx.evento.update({ where: { id }, data: { id }, select: { id: true } });
    if (await tx.anexo.count({ where: { eventoId: id, storageKey: { not: null } } })) return "anexos";
    await tx.evento.delete({ where: { id } });
    await auditarEvento(tx, membro.id, "APAGAR", id);
    return "apagado";
  });
  if (resultado === "anexos") redirect(urlDossie(id, "anexos", { erro: "anexos" }));
  atualizarPaginas(id);
  for (const rota of ["/calendario", "/custos", "/tarefas", "/pipeline", "/ocorrencias"]) revalidatePath(rota);
  redirect(resultado === "apagado" ? "/dossies?apagado=1" : "/dossies");
}
