"use server";

import { Prisma } from "@prisma/client";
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
  papel: z.enum(["DIRECAO", "EQUIPA", "LEITURA"]),
  id: z.string().max(100),
  ativo: z.enum(["on", "off"]).nullable(),
});

const mensagens: Record<string, string> = {
  email: "Já existe uma pessoa com este email.",
  direcao: "É necessário manter pelo menos uma pessoa ativa na direção.",
  ausente: "Esta pessoa já não está disponível.",
  acesso: "A sua conta já não tem acesso à gestão da equipa.",
  inesperado: "Não foi possível guardar. Tente novamente.",
};

export async function guardarMembro(_estado: { erro: string }, formData: FormData) {
  const session = await auth();
  if (!session?.user.membroId || session.user.papel !== "DIRECAO") {
    redirect("/entrar");
  }

  const dados = membroSchema.safeParse({
    nome: formData.get("nome"),
    email: formData.get("email"),
    funcao: formData.get("funcao") ?? "",
    papel: formData.get("papel"),
    id: formData.get("id") ?? "",
    ativo: formData.get("ativo"),
  });
  if (!dados.success) {
    const campo = dados.error.issues[0]?.path[0];
    if (campo === "nome") return { erro: "Introduza um nome com até 120 caracteres." };
    if (campo === "email") return { erro: "Introduza um email válido." };
    if (campo === "funcao") return { erro: "A função pode ter até 120 caracteres." };
    if (campo === "papel") return { erro: "Escolha um perfil de acesso." };
    return { erro: "Verifique os dados e tente novamente." };
  }
  const { id, nome, email, funcao, papel } = dados.data;
  const ativo = dados.data.ativo === "on";

  let erro = "";
  let membroId = id;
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
      if (existente?.papel === "DIRECAO" && existente.ativo && (!ativo || papel !== "DIRECAO")) {
        const restantes = await tx.membro.count({
          where: { papel: "DIRECAO", ativo: true, id: { not: existente.id } },
        });
        if (!restantes) {
          erro = "direcao";
          return;
        }
      }

      const membro = {
        nome,
        email,
        funcao: funcao || null,
        papel,
        ativo,
      };
      if (existente) {
        const mudouContactoOuEstado = existente.email !== email || existente.ativo !== ativo;
        await tx.membro.update({
          where: { id: existente.id },
          data: {
            ...membro,
            sessaoVersao: mudouContactoOuEstado || existente.papel !== papel ? { increment: 1 } : undefined,
          },
        });
        if (mudouContactoOuEstado) {
          await tx.redefinicaoSenha.updateMany({
            where: { membroId: existente.id, usadoEm: null },
            data: { usadoEm: new Date() },
          });
        }
      } else {
        const criado = await tx.membro.create({ data: membro, select: { id: true } });
        membroId = criado.id;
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
  if (erro) return { erro: mensagens[erro] ?? mensagens.inesperado! };
  revalidatePath("/equipa");
  const membroGuardado = encodeURIComponent(membroId);
  const ancora = !id && ativo ? "acesso" : "membro";
  redirect(`/equipa?membro=${membroGuardado}&guardado=${id ? "edicao" : "novo"}#${ancora}-${membroGuardado}`);
}

export async function criarLinkSenha(membroId: string) {
  const session = await auth();
  if (!session?.user.membroId || session.user.papel !== "DIRECAO") return { erro: "Sem acesso." };
  if (!z.string().min(1).max(100).safeParse(membroId).success) return { erro: "Conta inválida." };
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
  return criado ? { token } : { erro: "Não foi possível criar o link. Verifique se a pessoa tem acesso ativo." };
}
