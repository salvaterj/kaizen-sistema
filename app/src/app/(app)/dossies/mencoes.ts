export const padraoMencao = /(?<![\p{L}\p{M}\p{N}._%+-])(@[\p{L}\p{M}]+)/gu;

function semAcentos(nome: string) {
  return nome.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
}

export function nomesMencionados(texto: string) {
  return new Set(Array.from(texto.matchAll(padraoMencao), ([mencao]) => semAcentos(mencao.slice(1))));
}

export function primeiroNome(nome: string) {
  return semAcentos(nome.trim().split(/\s+/)[0] ?? "");
}
