import { num, type Valor } from "./numero";

export const TOTAL_PORTOES = 5;

export type EstadoDossie = "Cancelado" | "Pré-dossiê" | "Executado" | "Pagamento pendente" | "Pago" | "Sinal recebido" | "Vendido";

export type EventoEstado = {
  fase: "PRE_DOSSIE" | "CONFIRMADO" | "CANCELADO";
  dataInicio: Date;
  dataFim?: Date | null;
  pagoFinal: boolean;
  sinalRecebido: boolean;
};

/** Estado do dossiê (regras de negócio §2). Nunca é guardado. */
export function estadoDossie(e: EventoEstado, hoje: Date): EstadoDossie {
  if (e.fase === "CANCELADO") return "Cancelado";
  if (e.fase === "PRE_DOSSIE") return "Pré-dossiê";
  const fim = e.dataFim ?? e.dataInicio;
  if (fim.getTime() < hoje.getTime()) return e.pagoFinal ? "Executado" : "Pagamento pendente";
  if (e.pagoFinal) return "Pago";
  if (e.sinalRecebido) return "Sinal recebido";
  return "Vendido";
}

export type Portoes = { sinalRecebido: boolean; menuAprovado: boolean; grupoFeito: boolean; horarioAvisado: boolean; briefingDado: boolean };

/** Quantos dos 5 portões de prontidão estão marcados (§3). */
export function portoesFeitos(e: Portoes): number {
  return [e.sinalRecebido, e.menuAprovado, e.grupoFeito, e.horarioAvisado, e.briefingDado].filter(Boolean).length;
}

export type EventoValor = { valorVendido: Valor; comFatura: boolean; taxaIva: Valor };

/** Valor sem IVA (§1): sem fatura é o valor vendido; com fatura divide-se por 1 + taxa (23% por omissão). */
export function valorSemIva(e: EventoValor): number {
  const vendido = num(e.valorVendido);
  if (!e.comFatura) return vendido;
  const taxa = e.taxaIva == null ? 23 : num(e.taxaIva);
  return vendido / (1 + taxa / 100);
}

/** Margem real de um evento: valor sem IVA menos custos (§1). */
export function margemEvento(e: EventoValor, custos: Valor): { semIva: number; custos: number; margem: number } {
  const semIva = valorSemIva(e);
  const total = num(custos);
  return { semIva, custos: total, margem: semIva - total };
}

type Pagamento = {
  valorVendido: Valor;
  travelFee: Valor;
  valorSinal: Valor;
  sinalRecebido: boolean;
  pagoFinal: boolean;
};

export function saldoEvento(e: Pagamento): number {
  if (e.pagoFinal) return 0;
  const sinal = e.sinalRecebido ? num(e.valorSinal) : 0;
  return Math.max(0, num(e.valorVendido) + num(e.travelFee) - sinal);
}

export function resultadosEvento(e: EventoValor, lancamentos: readonly { valor: Valor; pago: boolean }[]) {
  const custos = lancamentos.reduce((total, c) => total + num(c.valor), 0);
  const emAberto = lancamentos.reduce((total, c) => total + (c.pago ? 0 : num(c.valor)), 0);
  const resultado = margemEvento(e, custos);
  return {
    ...resultado,
    emAberto,
    margemPercentual: resultado.semIva ? resultado.margem / resultado.semIva : null,
  };
}
