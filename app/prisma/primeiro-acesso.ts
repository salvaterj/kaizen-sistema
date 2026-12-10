import { createHash, randomBytes } from "node:crypto";
import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();
const email = process.env.PRIMEIRO_ADMIN_EMAIL?.trim().toLowerCase();
const base = process.env.AUTH_URL;

async function main() {
  if (!email || !base) throw new Error("Defina PRIMEIRO_ADMIN_EMAIL e AUTH_URL.");
  const url = new URL(base);
  if (url.protocol !== "https:" && !["localhost", "127.0.0.1"].includes(url.hostname)) {
    throw new Error("AUTH_URL deve usar HTTPS fora do computador local.");
  }
  const token = randomBytes(32).toString("base64url");
  const tokenHash = createHash("sha256").update(token).digest("hex");
  await db.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(21892026)`;
    const membro = await tx.membro.findUnique({ where: { email } });
    if (!membro?.ativo || membro.papel !== "DIRECAO") throw new Error("Conta ativa de direção não encontrada.");
    if (membro.senhaHash) throw new Error("Esta conta já tem senha. Use a gestão da equipa para gerar outro link.");
    await tx.redefinicaoSenha.updateMany({ where: { membroId: membro.id, usadoEm: null }, data: { usadoEm: new Date() } });
    await tx.redefinicaoSenha.create({ data: { membroId: membro.id, tokenHash, expiraEm: new Date(Date.now() + 24 * 60 * 60 * 1000) } });
  }, { timeout: 30000, maxWait: 10000 });
  url.pathname = "/entrar/definir-senha";
  url.search = "";
  url.hash = new URLSearchParams({ token }).toString();
  console.log(`Link de primeiro acesso, válido por 24 horas e utilizável uma vez:\n${url.toString()}`);
}
main().catch((error: unknown) => { console.error(error instanceof Error ? error.message : "Falha ao gerar link."); process.exitCode = 1; }).finally(() => db.$disconnect());
