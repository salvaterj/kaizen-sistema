export const CONFIRMACOES = ["Sim", "Não", "Talvez"] as const;

export type Seguimento = {
  confirmado: string | null;
  pessoas: number | null;
  conviteEnviado: boolean;
  followUpFeito: boolean;
};

export function resumoEvento(data: Date | null, convidados: readonly Seguimento[], hoje: Date) {
  const confirmados = convidados.filter((convidado) => convidado.confirmado === "Sim");
  const passado = data !== null && data < hoje;
  return {
    convidados: convidados.length,
    enviados: convidados.filter((convidado) => convidado.conviteEnviado).length,
    confirmados: confirmados.length,
    pessoas: confirmados.reduce((total, convidado) => total + (convidado.pessoas || 1), 0),
    passado,
    pendentes: passado ? confirmados.filter((convidado) => !convidado.followUpFeito).length : 0,
    limite: data ? new Date(data.getTime() + 7 * 86_400_000) : null,
  };
}

export const detalheEvento = (id: string) => `/relacionamento/${encodeURIComponent(id)}`;
