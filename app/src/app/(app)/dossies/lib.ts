import "server-only";
import { redirect } from "next/navigation";
import { auth } from "~/server/auth";
import { db } from "~/server/db";

export async function membroAtual() {
  const session = await auth();
  if (!session?.user.membroId) redirect("/entrar");
  const membro = await db.membro.findUnique({ where: { id: session.user.membroId }, select: { id: true, papel: true, ativo: true } });
  if (!membro?.ativo) redirect("/entrar");
  return membro;
}
export function acessoEvento(membro: { id: string; papel: string }) {
  return membro.papel === "LEITURA" ? { OR: [{ chefId: membro.id }, { staffCozinha: { some: { membroId: membro.id } } }, { staffSala: { some: { membroId: membro.id } } }] } : {};
}
export const selecao = {
  id: true, numero: true, fase: true, clienteId: true, dataInicio: true, dataFim: true, horario: true, hora: true,
  endereco: true, cidade: true, codigoPostal: true, ocasiao: true, pessoas: true, lingua: true, menuVendido: true,
  restricoes: true, meioContato: true, chefId: true, prospectouId: true, equipamentos: true, obsFnb: true, itinerario: true, obsOperacao: true,
  menuAprovado: true, grupoFeito: true, horarioAvisado: true, briefingDado: true,
  cliente: { select: { nome: true, codigo: true, alergias: true } }, chef: { select: { nome: true } },
} as const;
export const portoes = [
  ["MENU_APROVADO", "menuAprovado", "Menu aprovado anexado"], ["GRUPO_FEITO", "grupoFeito", "Grupo de WhatsApp criado"],
  ["HORARIO_AVISADO", "horarioAvisado", "Horário de chegada avisado"], ["BRIEFING_DADO", "briefingDado", "Briefing dado à equipa"],
] as const;
export function data(d: Date | null) { return d ? d.toISOString().slice(0, 10) : ""; }
export function dataPt(d: Date | null) { return d ? new Intl.DateTimeFormat("pt-PT", { timeZone: "UTC" }).format(d) : "—"; }
export function fase(f: string) { return f === "PRE_DOSSIE" ? "Pré-dossiê" : f === "CANCELADO" ? "Cancelado" : "Confirmado"; }
