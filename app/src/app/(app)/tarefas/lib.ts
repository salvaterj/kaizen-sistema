import type { Papel, Prisma } from "@prisma/client";
import { diasEntre } from "~/server/calc/numero";
import { UM_DIA } from "../calendario/datas";

export const separadores = [
  ["minhas", "As minhas"],
  ["equipa", "Equipa"],
  ["feitas", "Concluídas"],
] as const;

export const prazos = [
  ["atrasadas", "Atrasadas"],
  ["hoje", "Hoje"],
  ["em-breve", "Em breve"],
  ["sem-prazo", "Sem prazo"],
] as const;

export function tarefasVisiveis(membro: { id: string; papel: Papel }): Prisma.TarefaWhereInput {
  return membro.papel === "LEITURA" ? { responsavelId: membro.id } : {};
}

export function filtroPrazo(prazo: string | undefined, hoje: Date): Prisma.TarefaWhereInput {
  switch (prazo) {
    case "atrasadas": return { vencimento: { lt: hoje } };
    case "hoje": return { vencimento: hoje };
    case "em-breve": return { vencimento: { gt: hoje, lte: new Date(hoje.getTime() + 3 * UM_DIA) } };
    case "sem-prazo": return { vencimento: null };
    default: return {};
  }
}

export function situacaoTarefa(tarefa: { feito: boolean; vencimento: Date | null }, hoje: Date) {
  if (tarefa.feito || !tarefa.vencimento) return null;
  const dias = diasEntre(tarefa.vencimento, hoje);
  if (dias < 0) return "Atrasada";
  if (dias === 0) return "Hoje";
  if (dias <= 3) return "Em breve";
  return null;
}

export function urlTarefas(params: Record<string, string | undefined>) {
  const query = new URLSearchParams();
  for (const [chave, valor] of Object.entries(params)) {
    if (valor) query.set(chave, valor);
  }
  return query.size ? `/tarefas?${query}` : "/tarefas";
}

export type ContextoTarefas = { tab?: string; prazo?: string; dia?: string; evento?: string; cliente?: string };
