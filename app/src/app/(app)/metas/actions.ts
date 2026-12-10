"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { auth } from "~/server/auth";
import { db } from "~/server/db";

const dadosMeta = z.object({
  ano: z.number().int().min(1900).max(2100),
  mes: z.number().int().min(1).max(12),
  campo: z.enum(["faturacao", "nServicos"]),
  valor: z.string().trim().max(30),
});

export async function guardarMeta(ano: number, mes: number, campo: string, valor: string) {
  const session = await auth();
  const membro = session?.user.membroId ? await db.membro.findUnique({
    where: { id: session.user.membroId },
    select: { ativo: true, papel: true },
  }) : null;
  if (!membro?.ativo || membro.papel !== "DIRECAO") return { erro: "Sem acesso à edição das metas." };

  const dados = dadosMeta.safeParse({ ano, mes, campo, valor });
  if (!dados.success) return { erro: "Verifique o valor da meta." };

  const entrada = dados.data.valor;
  let data: { faturacao: string | null } | { nServicos: number | null };
  if (dados.data.campo === "faturacao") {
    const decimal = entrada.replace(",", ".");
    if (decimal && !/^\d{1,8}(\.\d{1,2})?$/.test(decimal)) {
      return { erro: "Introduza um valor entre 0 e 99 999 999,99 €." };
    }
    data = { faturacao: decimal || null };
  } else {
    if (entrada && (!/^\d+$/.test(entrada) || Number(entrada) > 2_147_483_647)) {
      return { erro: "Introduza um número inteiro de serviços maior ou igual a zero." };
    }
    data = { nServicos: entrada ? Number(entrada) : null };
  }

  await db.$transaction([
    db.meta.createMany({ data: { ano, mes }, skipDuplicates: true }),
    db.meta.update({ where: { ano_mes: { ano, mes } }, data }),
  ]);
  revalidatePath("/metas");
  revalidatePath("/");
  return {};
}
