import "server-only";

import type { Prisma } from "@prisma/client";
import { redirect } from "next/navigation";
import { auth } from "~/server/auth";
import { db } from "~/server/db";
import { membroEmCache } from "~/server/membro-cache";

export async function membroAtual() {
  const session = await auth();
  if (!session?.user.membroId) redirect("/entrar");
  const membro = await membroEmCache(session.user.membroId);
  if (!membro?.ativo) redirect("/entrar");
  return membro;
}

function escalaEvento(id: string): Prisma.EventoWhereInput[] {
  return [
    { chefId: id },
    { staffCozinha: { some: { membroId: id } } },
    { staffSala: { some: { membroId: id } } },
  ];
}

export function acessoEvento(membro: { id: string; papel: string }): Prisma.EventoWhereInput {
  return membro.papel === "LEITURA" ? { OR: escalaEvento(membro.id) } : {};
}

export function participacaoEvento(id: string): Prisma.EventoWhereInput {
  return { OR: [{ prospectouId: id }, ...escalaEvento(id)] };
}

export const portoes = [
  ["SINAL_RECEBIDO", "sinalRecebido", "Sinal recebido"],
  ["MENU_APROVADO", "menuAprovado", "Menu aprovado anexado"],
  ["GRUPO_FEITO", "grupoFeito", "Grupo de WhatsApp da equipa criado"],
  ["HORARIO_AVISADO", "horarioAvisado", "Horário de chegada avisado ao cliente"],
  ["BRIEFING_DADO", "briefingDado", "Briefing dado à equipa"],
] as const;

export type AbaDossie = "resumo" | "cozinha" | "operacao" | "tarefas" | "comentarios" | "anexos" | "comercial" | "pos-evento";

export function urlDossie(id: string, aba: AbaDossie = "resumo", opcoes: Record<string, string> = {}) {
  const query = new URLSearchParams(aba === "resumo" ? opcoes : { tab: aba, ...opcoes });
  return `/dossies/${encodeURIComponent(id)}${query.size ? `?${query}` : ""}`;
}

export function auditarEvento(tx: Pick<Prisma.TransactionClient, "registoAuditoria">, membroId: string, acao: "VER" | "CRIAR" | "EDITAR" | "APAGAR", entidadeId: string, detalhe?: Prisma.InputJsonObject) {
  return tx.registoAuditoria.create({ data: { membroId, acao, entidade: "Evento", entidadeId, detalhe } });
}

const calendario = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Lisbon" });
const diaPt = new Intl.DateTimeFormat("pt-PT", { timeZone: "UTC" });
const horaPt = new Intl.DateTimeFormat("pt-PT", { dateStyle: "short", timeStyle: "short", timeZone: "Europe/Lisbon" });
const moeda = new Intl.NumberFormat("pt-PT", { style: "currency", currency: "EUR" });

export function hojeLisboa() {
  return new Date(`${calendario.format(new Date())}T00:00:00Z`);
}
export function data(d?: Date | null) { return d?.toISOString().slice(0, 10) ?? ""; }
export function dataPt(d?: Date | null) { return d ? diaPt.format(d) : "—"; }
export function dataHoraPt(d: Date) { return horaPt.format(d); }
export function eur(n: number) { return moeda.format(n); }

export function intervaloEvento(inicio: Date, fim: Date | null) {
  const primeiroDia = dataPt(inicio);
  return fim && fim > inicio ? `${primeiroDia} – ${dataPt(fim)}` : primeiroDia;
}

export function fase(f: string) {
  if (f === "PRE_DOSSIE") return "Pré-dossiê";
  if (f === "CANCELADO") return "Cancelado";
  return "Confirmado";
}

export async function listasDossie() {
  const linhas = await db.listaOpcao.findMany({
    where: { lista: { in: ["tipoServico", "horario", "lingua", "meioContato"] } },
    orderBy: [{ ordem: "asc" }, { valor: "asc" }],
    select: { lista: true, valor: true },
  });
  const opcoes = (lista: string) => linhas.filter((x) => x.lista === lista).map((x) => x.valor);
  return {
    ocasiao: opcoes("tipoServico"),
    horario: opcoes("horario"),
    lingua: opcoes("lingua"),
    meioContato: opcoes("meioContato"),
  };
}
export type ListasDossie = Awaited<ReturnType<typeof listasDossie>>;

export function linhasTexto(texto: string | null) {
  return texto?.split(/\r?\n/).map(linha => linha.trim()).filter(Boolean) ?? [];
}

export function itensEquipamento(texto: string | null) {
  return [...new Set(linhasTexto(texto))];
}
