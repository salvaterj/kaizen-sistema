import { num, parametroNumerico, type Valor } from "./numero";

export type EtapaPipeline = "LEAD" | "PROPOSTA_ENVIADA" | "NEGOCIACAO" | "GANHO" | "PERDIDO";

export const ETAPAS_ABERTAS: readonly EtapaPipeline[] = ["LEAD", "PROPOSTA_ENVIADA", "NEGOCIACAO"];

export const PROBABILIDADES_PADRAO: Record<EtapaPipeline, number> = { LEAD: 10, PROPOSTA_ENVIADA: 30, NEGOCIACAO: 60, GANHO: 100, PERDIDO: 0 };

/** Probabilidades por etapa (em %), lidas de `Parametro` (`prob_<ETAPA>`); inválidas usam o padrão. */
export function probabilidadesEtapa(parametros: readonly { chave: string; valor: string }[]): Record<EtapaPipeline, number> {
  const r = { ...PROBABILIDADES_PADRAO };
  for (const etapa of Object.keys(r) as EtapaPipeline[]) r[etapa] = parametroNumerico(parametros, `prob_${etapa}`, r[etapa], { min: 0, max: 100 });
  return r;
}

export function etapaAberta(etapa: EtapaPipeline): boolean {
  return ETAPAS_ABERTAS.includes(etapa);
}

export type ResumoPipeline = { abertas: number; valorAberto: number; ponderado: number; ganhos: number; perdidos: number; conversao: number | null };

/** Pipeline em aberto, valor ponderado (valor × probabilidade) e taxa de conversão (§6). */
export function resumoPipeline(
  oportunidades: readonly { etapa: EtapaPipeline; valor: Valor }[],
  probabilidades: Record<EtapaPipeline, number> = PROBABILIDADES_PADRAO,
): ResumoPipeline {
  const r: ResumoPipeline = { abertas: 0, valorAberto: 0, ponderado: 0, ganhos: 0, perdidos: 0, conversao: null };
  for (const o of oportunidades) {
    if (etapaAberta(o.etapa)) {
      const valor = num(o.valor);
      r.abertas++;
      r.valorAberto += valor;
      r.ponderado += (valor * probabilidades[o.etapa]) / 100;
    } else if (o.etapa === "GANHO") r.ganhos++;
    else r.perdidos++;
  }
  if (r.ganhos + r.perdidos > 0) r.conversao = r.ganhos / (r.ganhos + r.perdidos);
  return r;
}
