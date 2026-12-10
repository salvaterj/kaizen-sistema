/** Valor numérico vindo da base (Decimal do Prisma, número ou texto). */
export type Valor = number | string | { toString(): string } | null | undefined;

/** Converte para número; vazio ou inválido vale 0. */
export function num(valor: Valor): number {
  if (valor == null) return 0;
  const n = typeof valor === "number" ? valor : Number(valor.toString());
  return Number.isFinite(n) ? n : 0;
}

/** Lê um parâmetro numérico da tabela `Parametro`; valores em falta ou fora dos limites usam o padrão. */
export function parametroNumerico(
  parametros: readonly { chave: string; valor: string }[],
  chave: string,
  padrao: number,
  { min = 0, max = Number.POSITIVE_INFINITY }: { min?: number; max?: number } = {},
): number {
  const texto = parametros.find((p) => p.chave === chave)?.valor;
  if (texto == null || texto.trim() === "") return padrao;
  const n = Number(texto);
  return Number.isFinite(n) && n >= min && n <= max ? n : padrao;
}

/** Dias inteiros entre duas datas (guardadas à meia-noite UTC): `a - b`. */
export function diasEntre(a: Date, b: Date): number {
  return Math.round((a.getTime() - b.getTime()) / 86_400_000);
}
