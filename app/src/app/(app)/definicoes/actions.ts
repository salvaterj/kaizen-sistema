"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { auth } from "~/server/auth";
import { db } from "~/server/db";
import { listas, prazos, probabilidades } from "./configuracao";

async function membroDirecao() {
  const session = await auth();
  if (!session?.user.membroId) redirect("/entrar");
  if (session.user.papel !== "DIRECAO") redirect("/");
  return session.user.membroId;
}

export async function guardarParametros(form: FormData) {
  const membroId = await membroDirecao();
  const valores = new Map<string, number>();
  for (const { chave, nome, min, max } of [...prazos, ...probabilidades]) {
    const valor = form.get(chave);
    if (typeof valor !== "string" || !/^\d+$/.test(valor) || Number(valor) < min || Number(valor) > max) {
      return { erro: `${nome} deve ter um valor inteiro entre ${min} e ${max}.` };
    }
    valores.set(chave, Number(valor));
  }
  if (valores.get("ativoDias")! > valores.get("riscoDias")!) {
    return { erro: "O prazo de cliente ativo deve ser menor ou igual ao prazo de cliente em risco." };
  }

  const guardou = await db.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(21892029)`;
    const membro = await tx.membro.findUnique({ where: { id: membroId }, select: { ativo: true, papel: true } });
    if (!membro?.ativo || membro.papel !== "DIRECAO") return false;

    for (const [chave, numero] of valores) {
      const valor = String(numero);
      await tx.parametro.upsert({ where: { chave }, create: { chave, valor }, update: { valor } });
    }
    return true;
  });
  if (!guardou) return { erro: "Sem acesso à gestão de parâmetros." };

  revalidatePath("/", "layout");
  return { mensagem: "Parâmetros guardados." };
}

export async function guardarListas(form: FormData) {
  const membroId = await membroDirecao();
  const opcoes = new Map<string, string[]>();
  for (const [chave, nome] of listas) {
    const texto = form.get(chave);
    if (typeof texto !== "string") return { erro: `Falta a lista «${nome}».` };
    const valores = texto.split(/\r?\n/).map((valor) => valor.trim()).filter(Boolean);
    if (valores.length > 100 || valores.some((valor) => valor.length > 150)) {
      return { erro: `A lista «${nome}» admite até 100 opções com 150 caracteres cada.` };
    }
    if (new Set(valores).size !== valores.length) {
      return { erro: `Remova as opções repetidas da lista «${nome}».` };
    }
    opcoes.set(chave, valores);
  }

  const guardou = await db.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(21892029)`;
    const membro = await tx.membro.findUnique({ where: { id: membroId }, select: { ativo: true, papel: true } });
    if (!membro?.ativo || membro.papel !== "DIRECAO") return false;

    const existentes = await tx.listaOpcao.findMany({
      where: { lista: { in: [...opcoes.keys()] } },
      select: { id: true, lista: true, valor: true, ordem: true },
    });
    const removidas = existentes.filter(({ lista, valor }) => !opcoes.get(lista)?.includes(valor));
    if (removidas.length) await tx.listaOpcao.deleteMany({ where: { id: { in: removidas.map(({ id }) => id) } } });

    const novas = [];
    for (const [lista, valores] of opcoes) {
      const atuais = new Map(existentes.filter((opcao) => opcao.lista === lista).map((opcao) => [opcao.valor, opcao]));
      for (const [ordem, valor] of valores.entries()) {
        const opcao = atuais.get(valor);
        if (!opcao) novas.push({ lista, valor, ordem });
        else if (opcao.ordem !== ordem) await tx.listaOpcao.update({ where: { id: opcao.id }, data: { ordem } });
      }
    }
    if (novas.length) await tx.listaOpcao.createMany({ data: novas });
    return true;
  }, { timeout: 180000, maxWait: 10000 });
  if (!guardou) return { erro: "Sem acesso à gestão de listas." };

  revalidatePath("/", "layout");
  return { mensagem: "Listas guardadas." };
}
