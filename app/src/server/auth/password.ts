import { randomBytes, scrypt as scryptCallback, timingSafeEqual, createHash } from "node:crypto";
import { promisify } from "node:util";

const scrypt = promisify(scryptCallback);
const estado = globalThis as typeof globalThis & { kaizenHashesAtivos?: number };

async function derivar(senha: string, salt: string) {
  if ((estado.kaizenHashesAtivos ?? 0) >= 4) throw new Error("Autenticação temporariamente ocupada.");
  estado.kaizenHashesAtivos = (estado.kaizenHashesAtivos ?? 0) + 1;
  try {
    return await scrypt(senha, salt, 64) as Buffer;
  } finally {
    estado.kaizenHashesAtivos--;
  }
}

const dummyHash = `scrypt:${"00".repeat(16)}:${"00".repeat(64)}`;

export async function hashSenha(senha: string) {
  const salt = randomBytes(16).toString("hex");
  const hash = await derivar(senha, salt);
  return `scrypt:${salt}:${hash.toString("hex")}`;
}

export async function verificarSenha(senha: string, armazenada: string | null) {
  const [, salt, valor] = (armazenada ?? dummyHash).split(":");
  if (!salt || !valor) return false;
  const esperado = Buffer.from(valor, "hex");
  const atual = await derivar(senha, salt);
  return esperado.length === atual.length && timingSafeEqual(esperado, atual) && !!armazenada;
}

export function novoToken() {
  const token = randomBytes(32).toString("base64url");
  return { token, hash: hashToken(token) };
}

export function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}
