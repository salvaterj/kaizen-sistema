"use server";

import { Prisma, type Papel } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { auth } from "~/server/auth";
import { db } from "~/server/db";
import { esquecerMembros } from "~/server/membro-cache";

const membroSchema = z.object({
  nome: z.string().trim().min(1).max(120),
  email: z.string().trim().toLowerCase().email().max(254),
  funcao: z.string().trim().max(120),
  papel: z.enum(["DIRECAO", "EQUIPA"]),
});

export async function guardarMembro(formData: FormData) {
  const session = await auth();
  if (!session?.user.membroId || session.user.papel !== "DIRECAO") {
    redirect("/entrar");
  }

  const dados = membroSchema.safeParse({
    nome: formData.get("nome"),
    email: formData.get("email"),
    funcao: formData.get("funcao") ?? "",
    papel: formData.get("papel"),
  });
  const id = String(formData.get("id") ?? "");
  const ativo = formData.get("ativo") === "on";
  if (!dados.success) redirect("/equipa?erro=dados");

  let erro = "";
  try {
    await db.$transaction(async (tx) => {
      // Serializa as alterações para manter pelo menos uma pessoa ativa na direção.
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(21892026)`;
      const gestor = await tx.membro.findUnique({ where: { id: session.user.membroId! } });
      if (!gestor?.ativo || gestor.papel !== "DIRECAO") {
        erro = "acesso";
        return;
      }

      const existente = id ? await tx.membro.findUnique({ where: { id } }) : null;
      if (id && !existente) {
        erro = "ausente";
        return;
      }
      if (existente?.papel === "DIRECAO" && existente.ativo && (!ativo || dados.data.papel !== "DIRECAO")) {
        const restantes = await tx.membro.count({
          where: { papel: "DIRECAO", ativo: true, id: { not: existente.id } },
        });
        if (!restantes) {
          erro = "direcao";
          return;
        }
      }

      const membro = {
        ...dados.data,
        funcao: dados.data.funcao || null,
        papel: dados.data.papel as Papel,
        ativo,
      };
      if (existente) {
        await tx.membro.update({ where: { id: existente.id }, data: {
          ...membro,
          sessaoVersao: existente.email !== membro.email || existente.ativo !== membro.ativo || existente.papel !== membro.papel
            ? { increment: 1 } : undefined,
        } });
        if (existente.email !== membro.email || existente.ativo !== membro.ativo) {
          await tx.redefinicaoSenha.updateMany({ where: { membroId: existente.id, usadoEm: null }, data: { usadoEm: new Date() } });
        }
      } else {
        await tx.membro.create({ data: membro });
      }
    }, { timeout: 30000, maxWait: 10000 });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      erro = "email";
    } else {
      console.error("Não foi possível guardar o membro", error);
      erro = "inesperado";
    }
  }
  esquecerMembros();
  if (erro) redirect(`/equipa?erro=${erro}`);
  revalidatePath("/equipa");
  redirect("/equipa?guardado=1");
}

export async function criarLinkSenha(membroId: string) {
  const session = await auth();
  if (!session?.user.membroId || session.user.papel !== "DIRECAO") return { erro: "Sem acesso." };
  const { novoToken } = await import("~/server/auth/password");
  const { token, hash } = novoToken();
  const criado = await db.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(21892026)`;
    const gestor = await tx.membro.findUnique({ where: { id: session.user.membroId! } });
    const membro = await tx.membro.findUnique({ where: { id: membroId } });
    if (!gestor?.ativo || gestor.papel !== "DIRECAO" || !membro?.ativo) return false;
    await tx.redefinicaoSenha.updateMany({ where: { membroId, usadoEm: null }, data: { usadoEm: new Date() } });
    await tx.redefinicaoSenha.create({ data: { membroId, tokenHash: hash, expiraEm: new Date(Date.now() + 24 * 60 * 60 * 1000) } });
    return true;
  }, { timeout: 30000, maxWait: 10000 });
  return criado ? { token } : { erro: "Não foi possível criar o link. Confira se a pessoa está ativa." };
}
