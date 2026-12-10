import type { Etapa } from "@prisma/client";
import { diasEntre } from "~/server/calc/numero";

export const etapas: { id: Etapa; nome: string }[] = [
  { id: "LEAD", nome: "Lead" },
  { id: "PROPOSTA_ENVIADA", nome: "Proposta enviada" },
  { id: "NEGOCIACAO", nome: "Negociação" },
  { id: "GANHO", nome: "Ganho" },
  { id: "PERDIDO", nome: "Perdido" },
];

export const euros = new Intl.NumberFormat("pt-PT", { style: "currency", currency: "EUR" });
export const percentagem = new Intl.NumberFormat("pt-PT", { style: "percent", maximumFractionDigits: 2 });

export function situacaoFollowUp(data: Date, hoje: Date) {
  const dias = diasEntre(data, hoje);
  if (dias < 0) return "Atrasado";
  if (dias === 0) return "Hoje";
  if (dias <= 7) return "Esta semana";
  return null;
}

export function urlPipeline(params: Record<string, string>) {
  return `/pipeline?${new URLSearchParams(params)}`;
}
