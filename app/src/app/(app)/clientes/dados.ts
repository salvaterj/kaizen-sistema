import "server-only";
import { Prisma } from "@prisma/client";
import { redirect } from "next/navigation";
import { LIMITES_CLIENTE_PADRAO, resumoCliente, type EstadoCliente } from "~/server/calc/cliente";
import { parametroNumerico } from "~/server/calc/numero";
import { db } from "~/server/db";
import { acessoEvento, membroAtual } from "../dossies/lib";

export async function acesso(escrita = false) {
  const membro = await membroAtual();
  if (escrita && membro.papel === "LEITURA") redirect("/clientes");
  return membro;
}

type Membro = Awaited<ReturnType<typeof acesso>>;
type OrigemAuditoria = "carteira" | "ficha" | "perfil" | "arquivo" | "anonimização" | "datas" | "aniversário" | "mimos";
type Acao = "VER" | "CRIAR" | "EDITAR" | "APAGAR" | "EXPORTAR";

export async function auditarClientes(
  membroId: string,
  ids: readonly string[],
  acao: Acao,
  origem: OrigemAuditoria,
  tx: Pick<Prisma.TransactionClient, "registoAuditoria"> = db,
) {
  if (!ids.length) return;
  await tx.registoAuditoria.createMany({
    data: [...new Set(ids)].map((id) => ({
      membroId,
      acao,
      entidade: "Cliente",
      entidadeId: id,
      detalhe: { origem },
    })),
  });
}

export async function escreverCliente<T>(membroId: string, executar: (
  tx: Prisma.TransactionClient,
  papel: "DIRECAO" | "EQUIPA",
) => Promise<T>, isolamento: Prisma.TransactionIsolationLevel = Prisma.TransactionIsolationLevel.Serializable): Promise<T> {
  for (let tentativa = 0; ; tentativa++) {
    try {
      return await db.$transaction(async (tx) => {
        const membro = await tx.membro.findUnique({ where: { id: membroId }, select: { ativo: true, papel: true } });
        if (!membro?.ativo || membro.papel === "LEITURA") throw new Error("Acesso recusado.");
        return executar(tx, membro.papel);
      }, { isolationLevel: isolamento });
    } catch (erro) {
      if (!(erro instanceof Prisma.PrismaClientKnownRequestError) || erro.code !== "P2034" || tentativa >= 2) throw erro;
    }
  }
}

export function clientesVisiveis(membro: Membro): Prisma.ClienteWhereInput {
  return {
    apagadoEm: null,
    ...(membro.papel === "LEITURA" ? { eventos: { some: acessoEvento(membro) } } : {}),
  };
}

export async function limitesClientes() {
  const parametros = await db.parametro.findMany({
    where: { chave: { in: ["ativoDias", "riscoDias"] } },
  });
  const ativoDias = parametroNumerico(parametros, "ativoDias", LIMITES_CLIENTE_PADRAO.ativoDias, { min: 1 });
  const riscoDias = parametroNumerico(parametros, "riscoDias", LIMITES_CLIENTE_PADRAO.riscoDias, { min: 1 });
  return { ativoDias, riscoDias: Math.max(ativoDias, riscoDias) };
}

export const estados = ["Ativo", "Em risco", "Inativo", "Novo"] as const satisfies readonly EstadoCliente[];

function texto(v: unknown) {
  return typeof v === "string" ? v.trim().slice(0, 200) : "";
}

export function filtrosClientes(params: Record<string, unknown>) {
  const estado = estados.find((opcao) => opcao === params.estado);
  return { q: texto(params.q), nivel: texto(params.nivel), estado };
}

export async function carteira(membro: Membro, hoje: Date, filtros: ReturnType<typeof filtrosClientes>) {
  const direcao = membro.papel === "DIRECAO";
  const [clientes, limites] = await Promise.all([
    db.cliente.findMany({
      where: clientesVisiveis(membro),
      select: {
        id: true, nome: true, codigo: true, cidadePais: true, empresaFamilia: true, nivel: true, alergias: true,
        eventos: {
          where: { ...acessoEvento(membro), fase: "CONFIRMADO", dataInicio: { lte: hoje } },
          select: { fase: true, dataInicio: true, valorVendido: direcao },
        },
      },
    }),
    limitesClientes(),
  ]);
  const normalizar = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLocaleLowerCase("pt-PT");
  const pesquisa = normalizar(filtros.q);
  const linhas = clientes.map(({ eventos, ...cliente }) => ({
    ...cliente,
    resumo: resumoCliente(eventos, hoje, limites),
  }));
  const visiveis = linhas.filter((cliente) =>
    (!filtros.nivel || cliente.nivel === filtros.nivel)
    && (!filtros.estado || cliente.resumo.estado === filtros.estado)
    && (!pesquisa || [cliente.nome, cliente.codigo, cliente.empresaFamilia].some(
      (valor) => valor && normalizar(valor).includes(pesquisa),
    )),
  ).sort((a, b) => a.nome.localeCompare(b.nome, "pt-PT"));
  return { linhas, visiveis };
}

export async function listas<const K extends string>(...chaves: K[]) {
  const opcoes = await db.listaOpcao.findMany({
    where: { lista: { in: chaves } },
    select: { lista: true, valor: true },
    orderBy: [{ ordem: "asc" }, { valor: "asc" }],
  });
  return Object.fromEntries(chaves.map((chave) => [
    chave, opcoes.filter((opcao) => opcao.lista === chave).map((opcao) => opcao.valor),
  ])) as Record<K, string[]>;
}

export function lerData(valor: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(valor) || valor.startsWith("0000")) return null;
  const data = new Date(`${valor}T00:00:00Z`);
  return !Number.isNaN(data.getTime()) && data.toISOString().slice(0, 10) === valor ? data : null;
}

export const botao = "inline-flex min-h-11 items-center justify-center rounded-md bg-primary px-4 text-sm font-semibold text-on-primary";
export const botaoSecundario = "cliente-botao inline-flex min-h-11 items-center justify-center rounded-md border border-line bg-surface px-3 text-sm";
export const input = "min-h-11 w-full rounded-md border border-line bg-surface px-3 py-2";
export const euros = new Intl.NumberFormat("pt-PT", { style: "currency", currency: "EUR" });
