import { diasEntre, num, type Valor } from "./numero";

export type EstadoCliente = "Novo" | "Ativo" | "Em risco" | "Inativo";

export const LIMITES_CLIENTE_PADRAO = { ativoDias: 180, riscoDias: 365 } as const;

type EventoCliente = { fase: string; dataInicio: Date; valorVendido?: Valor };

function contaParaCarteira(evento: EventoCliente, hoje: Date) {
  return evento.fase === "CONFIRMADO" && evento.dataInicio <= hoje;
}

export function resumoCliente(
  eventos: readonly EventoCliente[],
  hoje: Date,
  limites: { ativoDias: number; riscoDias: number } = LIMITES_CLIENTE_PADRAO,
) {
  const realizados = eventos.filter((evento) => contaParaCarteira(evento, hoje));
  const ultimo = realizados.reduce<Date | null>(
    (data, evento) => data && data >= evento.dataInicio ? data : evento.dataInicio,
    null,
  );
  const receita = realizados.reduce((total, evento) => total + num(evento.valorVendido), 0);
  return {
    estado: estadoCliente(ultimo, hoje, limites),
    servicos: realizados.length,
    ultimo,
    diasDesde: ultimo ? diasEntre(hoje, ultimo) : null,
    receita,
    ticket: realizados.length ? receita / realizados.length : null,
  };
}

/** Estado do cliente (§4) a partir da data do último evento contado. */
export function estadoCliente(
  ultimoEvento: Date | null,
  hoje: Date,
  limites: { ativoDias: number; riscoDias: number } = LIMITES_CLIENTE_PADRAO,
): EstadoCliente {
  if (!ultimoEvento) return "Novo";
  const dias = diasEntre(hoje, ultimoEvento);
  if (dias <= limites.ativoDias) return "Ativo";
  if (dias <= limites.riscoDias) return "Em risco";
  return "Inativo";
}

export type Carteira = { total: number; novos: number; ativos: number; emRisco: number; inativos: number };

/**
 * Conta os clientes por estado. Só dossiês CONFIRMADO com data de início <= hoje contam
 * (pré-dossiês, cancelados e eventos futuros não contam).
 */
export function contarCarteira(
  clienteIds: readonly string[],
  eventos: readonly { clienteId: string; fase: string; dataInicio: Date }[],
  hoje: Date,
  limites: { ativoDias: number; riscoDias: number } = LIMITES_CLIENTE_PADRAO,
): Carteira {
  const ultimo = new Map<string, number>();
  for (const e of eventos) {
    if (!contaParaCarteira(e, hoje)) continue;
    const t = e.dataInicio.getTime();
    if (t > (ultimo.get(e.clienteId) ?? -Infinity)) ultimo.set(e.clienteId, t);
  }
  const r: Carteira = { total: clienteIds.length, novos: 0, ativos: 0, emRisco: 0, inativos: 0 };
  for (const id of clienteIds) {
    const t = ultimo.get(id);
    const estado = estadoCliente(t == null ? null : new Date(t), hoje, limites);
    if (estado === "Novo") r.novos++;
    else if (estado === "Ativo") r.ativos++;
    else if (estado === "Em risco") r.emRisco++;
    else r.inativos++;
  }
  return r;
}
