import { type DefaultSession, type NextAuthConfig } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { z } from "zod";
import type { Papel } from "@prisma/client";

import { db } from "~/server/db";
import { verificarSenha } from "./password";

declare module "next-auth" {
  interface Session extends DefaultSession {
    user: {
      id: string;
      membroId: string | null;
      nome: string | null;
      papel: Papel | null;
    } & DefaultSession["user"];
  }
}

export const authConfig = {
  trustHost: true,
  session: { strategy: "jwt", maxAge: 12 * 60 * 60 },
  providers: [
    Credentials({
      credentials: { email: {}, password: {} },
      async authorize(input) {
        const parsed = z.object({
          email: z.string().trim().toLowerCase().email().max(254),
          password: z.string().min(1).max(256),
        }).safeParse(input);
        if (!parsed.success) return null;
        const membro = await db.membro.findUnique({ where: { email: parsed.data.email } });
        const valido = await verificarSenha(parsed.data.password, membro?.senhaHash ?? null);
        if (!membro || !membro.ativo || (membro.bloqueadoAte && membro.bloqueadoAte > new Date())) return null;
        if (!valido) {
          const atualizado = await db.membro.update({
            where: { id: membro.id },
            data: { tentativas: membro.bloqueadoAte && membro.bloqueadoAte <= new Date() ? 1 : { increment: 1 }, bloqueadoAte: membro.bloqueadoAte && membro.bloqueadoAte <= new Date() ? null : undefined },
            select: { tentativas: true },
          });
          if (atualizado.tentativas >= 5) {
            await db.membro.update({ where: { id: membro.id }, data: { bloqueadoAte: new Date(Date.now() + 15 * 60 * 1000) } });
          }
          return null;
        }
        await db.membro.update({ where: { id: membro.id }, data: { tentativas: 0, bloqueadoAte: null } });
        return { id: membro.id, email: membro.email, name: membro.nome, sessaoVersao: membro.sessaoVersao };
      },
    }),
  ],
  pages: { signIn: "/entrar" },
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.membroId = user.id;
        token.sessaoVersao = (user as typeof user & { sessaoVersao: number }).sessaoVersao;
      }
      return token;
    },
    async session({ session, token }) {
      const membro = typeof token.membroId === "string"
        ? await db.membro.findUnique({ where: { id: token.membroId }, select: { id: true, nome: true, papel: true, ativo: true, sessaoVersao: true } })
        : null;
      const ativo = membro?.ativo && membro.sessaoVersao === token.sessaoVersao ? membro : null;
      return { ...session, user: { ...session.user, id: ativo?.id ?? "", membroId: ativo?.id ?? null, nome: ativo?.nome ?? null, papel: ativo?.papel ?? null } };
    },
  },
} satisfies NextAuthConfig;
