/**
 * Regras puras dos anexos em ficheiro: limite, tipos aceites, validação do
 * conteúdo, nome e chave de armazenamento. Sem I/O, para serem testáveis.
 */
import { randomUUID } from "node:crypto";

/** Limite de ficheiro compatível com o plano padrão do Supabase Storage. */
export const LIMITE_BYTES = 50 * 1024 * 1024;
/** Teto do pedido inteiro (ficheiro + campos do formulário). */
export const LIMITE_PEDIDO_BYTES = LIMITE_BYTES + 1024 * 1024;

export type ErroFicheiro = "vazio" | "tamanho" | "tipo" | "conteudo";

type Definicao = {
  mime: string;
  /** Extensão usada no nome de descarga. */
  ext: string;
  /** Pode abrir no navegador (sem execução de scripts). Os restantes descarregam. */
  inline: boolean;
  confere: (b: Uint8Array) => boolean;
};

const comeca = (b: Uint8Array, assinatura: number[], desde = 0) =>
  b.length >= desde + assinatura.length && assinatura.every((v, i) => b[desde + i] === v);
const ascii = (b: Uint8Array, texto: string, desde = 0) =>
  comeca(b, [...texto].map((c) => c.charCodeAt(0)), desde);
const semNul = (b: Uint8Array) => !b.subarray(0, 8192).includes(0);

const OLE = [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1];
const ZIP = [0x50, 0x4b, 0x03, 0x04];

/** Chave: extensão em minúsculas. O tipo vem da extensão; o conteúdo tem de a confirmar. */
const TIPOS: Record<string, Definicao> = {
  pdf: { mime: "application/pdf", ext: "pdf", inline: true, confere: (b) => Buffer.from(b.subarray(0, 1024)).includes("%PDF-") },
  jpg: { mime: "image/jpeg", ext: "jpg", inline: true, confere: (b) => comeca(b, [0xff, 0xd8, 0xff]) },
  jpeg: { mime: "image/jpeg", ext: "jpg", inline: true, confere: (b) => comeca(b, [0xff, 0xd8, 0xff]) },
  png: { mime: "image/png", ext: "png", inline: true, confere: (b) => comeca(b, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]) },
  webp: { mime: "image/webp", ext: "webp", inline: true, confere: (b) => ascii(b, "RIFF") && ascii(b, "WEBP", 8) },
  heic: { mime: "image/heic", ext: "heic", inline: false, confere: (b) => ascii(b, "ftyp", 4) },
  heif: { mime: "image/heif", ext: "heif", inline: false, confere: (b) => ascii(b, "ftyp", 4) },
  docx: { mime: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", ext: "docx", inline: false, confere: (b) => comeca(b, ZIP) },
  xlsx: { mime: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", ext: "xlsx", inline: false, confere: (b) => comeca(b, ZIP) },
  doc: { mime: "application/msword", ext: "doc", inline: false, confere: (b) => comeca(b, OLE) },
  xls: { mime: "application/vnd.ms-excel", ext: "xls", inline: false, confere: (b) => comeca(b, OLE) },
  csv: { mime: "text/csv", ext: "csv", inline: false, confere: semNul },
  txt: { mime: "text/plain", ext: "txt", inline: false, confere: semNul },
};

/** Valor do atributo `accept` do input de ficheiro. */
export const ACCEPT = undefined;
export const LIMITE_TEXTO = `${LIMITE_BYTES / 1024 / 1024} MB`;
export const EXTENSOES_TEXTO = "Qualquer formato";

export function extensaoDe(nome: string) {
  const i = nome.lastIndexOf(".");
  return i > 0 && i < nome.length - 1 ? nome.slice(i + 1).toLowerCase() : "";
}

export type FicheiroValido = { mime: string; ext: string };

/** Valida tamanho, extensão e conteúdo (assinatura) de um ficheiro já lido. */
export function validarFicheiro(nome: string, bytes: Uint8Array): { ok: true; ficheiro: FicheiroValido } | { ok: false; erro: ErroFicheiro } {
  if (bytes.length === 0) return { ok: false, erro: "vazio" };
  if (bytes.length > LIMITE_BYTES) return { ok: false, erro: "tamanho" };
  const tipo = Object.hasOwn(TIPOS, extensaoDe(nome)) ? TIPOS[extensaoDe(nome)] : undefined;
  if (!tipo || !tipo.confere(bytes)) {
    return { ok: true, ficheiro: { mime: "application/octet-stream", ext: extensaoDe(nome) } };
  }
  return { ok: true, ficheiro: { mime: tipo.mime, ext: tipo.ext } };
}

/** Só os tipos que o servidor conhece (o `mime` guardado na BD vem sempre daqui). */
export function podeAbrirNoNavegador(mime: string | null) {
  return Object.values(TIPOS).some((t) => t.inline && t.mime === mime);
}

/** Nome de apresentação: sem caminhos, sem controlos, normalizado, até 200 caracteres. */
export function limparNome(bruto: string) {
  const base = bruto.normalize("NFC").split(/[\\/]/).pop() ?? "";
  // eslint-disable-next-line no-control-regex
  return base.replace(/[\u0000-\u001f\u007f‪-‮⁦-⁩]/g, "").replace(/\s+/g, " ").trim().slice(0, 200);
}

/** Chave aleatória e opaca: nada do nome original nem do cliente. */
export function novaChave(eventoId: string) {
  return `eventos/${eventoId}/${randomUUID()}`;
}

/** Nome sugerido na descarga: o nome do anexo, com a extensão certa. */
export function nomeDeDescarga(nome: string, mime: string | null) {
  const limpo = limparNome(nome).replace(/["]/g, "'") || "anexo";
  const ext = Object.values(TIPOS).find((t) => t.mime === mime)?.ext;
  if (!ext) return limpo;
  const atual = extensaoDe(limpo);
  const mesmoTipo = atual && TIPOS[atual]?.mime === mime;
  return mesmoTipo ? limpo : `${limpo}.${ext}`;
}

/** Content-Disposition seguro (ASCII + filename* RFC 5987). */
export function cabecalhoDisposicao(tipo: "inline" | "attachment", nome: string) {
  const ascii = nome.replace(/[^\x20-\x7e]/g, "_").replace(/[\\"]/g, "_");
  return `${tipo}; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(nome).replace(/['()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`)}`;
}
