"use server";

import { redirect } from "next/navigation";
import { db } from "~/server/db";
import { hashSenha, hashToken } from "~/server/auth/password";
import { esquecerMembros } from "~/server/membro-cache";

export async function definirSenha(formData: FormData) {
  const token = String(formData.get("token") ?? "");
  const senha = String(formData.get("senha") ?? "");
  const confirmacao = String(formData.get("confirmacao") ?? "");
  if (!/^[A-Za-z0-9_-]{43}$/.test(token)) redirect("/entrar/definir-senha?erro=link");
  if (senha.length < 12 || senha.length > 256 || senha !== confirmacao) {
    redirect(`/entrar/definir-senha?erro=senha#token=${encodeURIComponent(token)}`);
  }
  const tokenHash = hashToken(token);
  const disponivel = await db.redefinicaoSenha.findUnique({
    where: { tokenHash },
    select: { usadoEm: true, expiraEm: true, membro: { select: { ativo: true } } },
  });
  if (disponivel?.usadoEm) redirect("/entrar/definir-senha?erro=usado");
  if (!disponivel || disponivel.expiraEm <= new Date() || !disponivel.membro.ativo) {
    redirect("/entrar/definir-senha?erro=link");
  }
  let senhaHash: string;
  try {
    senhaHash = await hashSenha(senha);
  } catch {
    redirect(`/entrar/definir-senha?erro=ocupado#token=${encodeURIComponent(token)}`);
  }
  const sucesso = await db.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(21892026)`;
    const registro = await tx.redefinicaoSenha.findUnique({ where: { tokenHash }, include: { membro: true } });
    if (!registro || registro.expiraEm <= new Date() || !registro.membro.ativo) return "link";
    if (registro.usadoEm) return "usado";
    await tx.redefinicaoSenha.updateMany({ where: { membroId: registro.membroId, usadoEm: null }, data: { usadoEm: new Date() } });
    await tx.membro.update({ where: { id: registro.membroId }, data: { senhaHash, sessaoVersao: { increment: 1 }, tentativas: 0, bloqueadoAte: null } });
    return "ok";
  }, { timeout: 30000, maxWait: 10000 });
  esquecerMembros();
  if (sucesso === "usado") redirect("/entrar/definir-senha?erro=usado");
  if (sucesso !== "ok") redirect("/entrar/definir-senha?erro=link");
  redirect("/entrar?senha=1");
}
