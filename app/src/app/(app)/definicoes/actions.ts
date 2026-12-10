"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { auth } from "~/server/auth";
import { db } from "~/server/db";

const parametros = ["ativoDias", "riscoDias", "alertaDias", "cadenciaParceiroDias", "prob_LEAD", "prob_PROPOSTA_ENVIADA", "prob_NEGOCIACAO", "prob_GANHO", "prob_PERDIDO"] as const;
const listas = ["nivel", "origem", "tipoServico", "deQuem", "tipoParceiro", "tipoOc", "gravidade", "tipoConvidado", "meioContato", "horario", "lingua", "catCusto", "catFornecedor"] as const;

export async function guardarDefinicoes(form: FormData) {
  const session = await auth();
  if (!session?.user.membroId) redirect("/entrar");
  const valores = parametros.map((chave) => {
    const valor = String(form.get(chave) ?? "").trim();
    const numero = Number(valor);
    return { chave, valor, numero, valido: /^\d+$/.test(valor) && numero >= (chave.startsWith("prob_") ? 0 : 1) && numero <= (chave.startsWith("prob_") ? 100 : 3650) };
  });
  const opcoes = listas.map((chave) => ({
    chave,
    valores: String(form.get(chave) ?? "").split("\n").map((v) => v.trim()).filter(Boolean),
  }));
  if (valores.some((v) => !v.valido) || valores[0]!.numero > valores[1]!.numero ||
      opcoes.some((o) => o.valores.some((v) => v.length > 150) || new Set(o.valores).size !== o.valores.length || o.valores.length > 100)) {
    redirect("/definicoes?erro=dados");
  }
  await db.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(21892029)`;
    const membro = await tx.membro.findUnique({ where: { id: session.user.membroId! }, select: { ativo: true, papel: true } });
    if (!membro?.ativo || membro.papel !== "DIRECAO") throw new Error("Sem autorização.");
    for (const p of valores) await tx.parametro.upsert({ where: { chave: p.chave }, create: { chave: p.chave, valor: p.valor }, update: { valor: p.valor } });
    for (const lista of opcoes) {
      await tx.listaOpcao.deleteMany({ where: { lista: lista.chave, valor: { notIn: lista.valores } } });
      for (const [ordem, valor] of lista.valores.entries()) {
        await tx.listaOpcao.upsert({ where: { lista_valor: { lista: lista.chave, valor } }, create: { lista: lista.chave, valor, ordem }, update: { ordem } });
      }
    }
  }, { timeout: 180000, maxWait: 10000 });
  revalidatePath("/", "layout");
  redirect("/definicoes?guardado=1");
}
