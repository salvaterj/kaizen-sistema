import { margemEvento, valorSemIva, type EventoValor } from "./evento";
import { num, type Valor } from "./numero";

export type EventoRealizado = EventoValor & { fase: string; dataInicio: Date; satisfacao?: number | null };

/** Dossiês que contam como realizados: CONFIRMADO com data de início <= hoje (§12). */
export function realizados<T extends { fase: string; dataInicio: Date }>(eventos: readonly T[], hoje: Date): T[] {
  return eventos.filter((e) => e.fase === "CONFIRMADO" && e.dataInicio.getTime() <= hoje.getTime());
}

/** Faturação (valor vendido), nº de serviços e valor sem IVA dos realizados com data em [desde, hoje]. */
export function resumoRealizado(eventos: readonly EventoRealizado[], desde: Date, hoje: Date) {
  const doPeriodo = realizados(eventos, hoje).filter((e) => e.dataInicio.getTime() >= desde.getTime());
  return {
    servicos: doPeriodo.length,
    faturacao: doPeriodo.reduce((a, e) => a + num(e.valorVendido), 0),
    semIva: doPeriodo.reduce((a, e) => a + valorSemIva(e), 0),
  };
}

/** Satisfação média (1–5) dos realizados que a têm; `null` se nenhum. */
export function satisfacaoMedia(eventos: readonly EventoRealizado[], hoje: Date): number | null {
  const notas = realizados(eventos, hoje).flatMap((e) => (e.satisfacao ? [e.satisfacao] : []));
  return notas.length ? notas.reduce((a, b) => a + b, 0) / notas.length : null;
}

/**
 * Margem dos realizados com data em [desde, hoje]. Usa sempre o valor sem IVA (§1).
 * `custosPorEvento` tem a soma de custos de cada evento; eventos sem entrada contam como "sem custos lançados".
 */
export function margemRealizada(eventos: readonly (EventoRealizado & { id: string })[], custosPorEvento: ReadonlyMap<string, Valor>, desde: Date, hoje: Date) {
  const doPeriodo = realizados(eventos, hoje).filter((e) => e.dataInicio.getTime() >= desde.getTime());
  let semIva = 0, margem = 0, semCustos = 0;
  for (const e of doPeriodo) {
    const m = margemEvento(e, custosPorEvento.get(e.id));
    semIva += m.semIva;
    margem += m.margem;
    if (!custosPorEvento.has(e.id)) semCustos++;
  }
  return { margem, semIva, percentagem: semIva > 0 ? margem / semIva : null, semCustos, servicos: doPeriodo.length };
}

/** Fração atingida da meta (0.45 = 45%); `null` se não há meta (vazia ou 0). Pode passar de 1. */
export function fracaoMeta(real: number, meta: Valor): number | null {
  const m = num(meta);
  return m > 0 ? real / m : null;
}
