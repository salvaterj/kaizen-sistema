const moeda = new Intl.NumberFormat("pt-PT", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });
const percentagem = new Intl.NumberFormat("pt-PT", { style: "percent", maximumFractionDigits: 0 });
const diaMes = new Intl.DateTimeFormat("pt-PT", { day: "2-digit", month: "2-digit", timeZone: "UTC" });

export const eur = (n: number) => moeda.format(n);
export const pct = (fracao: number) => percentagem.format(fracao);
/** dd/MM de uma data guardada à meia-noite UTC. */
export const dataDiaMes = (d: Date) => diaMes.format(d);
/** Nota média com vírgula decimal ("4,5"). */
export const nota = (n: number) => n.toFixed(1).replace(".", ",");

/** "Jantar 20:00 · 6 pessoas" (partes em falta omitem-se). */
export function linhaSecundaria(horario: string | null, hora: string | null, pessoas: number | null) {
  return [[horario, hora].filter(Boolean).join(" "), pessoas ? `${pessoas} ${pessoas === 1 ? "pessoa" : "pessoas"}` : ""].filter(Boolean).join(" · ");
}
