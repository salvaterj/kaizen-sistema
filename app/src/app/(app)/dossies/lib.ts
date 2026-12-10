import "server-only";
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
/** Listas configuráveis das Definições (ocasião, horário, língua, meio de contacto), por ordem. */
export async function listasDossie() {
  const linhas = await db.listaOpcao.findMany({ where: { lista: { in: ["tipoServico", "horario", "lingua", "meioContato"] } }, orderBy: { ordem: "asc" }, select: { lista: true, valor: true } });
  const por = (l: string) => linhas.filter((x) => x.lista === l).map((x) => x.valor);
  return { ocasiao: por("tipoServico"), horario: por("horario"), lingua: por("lingua"), meioContato: por("meioContato") };
}
export type ListasDossie = Awaited<ReturnType<typeof listasDossie>>;
