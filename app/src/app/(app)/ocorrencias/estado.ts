export const ESTADOS = ["Aberta", "Em curso", "Resolvida"] as const;
export const FILTROS_ESTADO = [
  { valor: "abertas", rotulo: "Por resolver" },
  { valor: "resolvidas", rotulo: "Resolvidas" },
  { valor: "todas", rotulo: "Todas" },
] as const;

export type FiltrosOcorrencia = { estado: string; cliente: string; q: string };
