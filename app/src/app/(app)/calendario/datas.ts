export const UM_DIA = 86_400_000;

export function hojeLisboa() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Lisbon",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

export function diaUtc(data: string) {
  return new Date(`${data}T00:00:00Z`);
}
