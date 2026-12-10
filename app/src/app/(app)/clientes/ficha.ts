import "server-only";
import { resumoCliente } from "~/server/calc/cliente";
import { db } from "~/server/db";
import { prazoDatas } from "../datas/lib";
import { aniversario, ordenarDatas } from "../datas/recorrencia";
import { acessoEvento } from "../dossies/lib";
import { type acesso, clientesVisiveis, limitesClientes } from "./dados";

export async function obterFicha(id: string, membro: Awaited<ReturnType<typeof acesso>>, hoje: Date) {
  const direcao = membro.papel === "DIRECAO";
  const operacao = membro.papel !== "LEITURA";
  const [cliente, limites, prazo] = await Promise.all([
    db.cliente.findFirst({
      where: { ...clientesVisiveis(membro), id },
      include: {
        parceiroOrigem: { select: { nome: true } },
        eventos: {
          where: acessoEvento(membro),
          orderBy: [{ dataInicio: "desc" }, { numero: "desc" }],
          select: {
            id: true, numero: true, dataInicio: true, dataFim: true, ocasiao: true, fase: true,
            cidade: true, pessoas: true, menuVendido: true, restricoes: true,
            satisfacao: true, feedback: true, correuBem: true, melhorar: true, reclamacao: true,
            notasProximo: true, posServicoFeito: true, sinalRecebido: true, pagoFinal: true,
            chef: { select: { nome: true } },
            staffCozinha: { select: { membro: { select: { nome: true } } } },
            staffSala: { select: { membro: { select: { nome: true } } } },
            valorVendido: direcao, taxaIva: direcao, comFatura: direcao,
            custos: direcao ? { select: { valor: true } } : false,
          },
        },
        datas: true,
        mimos: {
          orderBy: { data: "desc" },
          select: { id: true, data: true, oque: true, ocasiao: true, custo: direcao },
        },
        oportunidades: operacao ? {
          orderBy: { entrada: "desc" },
          select: { id: true, tipoEvento: true, dataEvento: true, etapa: true, followUp: true, valor: direcao },
        } : false,
      },
    }),
    limitesClientes(),
    prazoDatas(),
  ]);
  if (!cliente) return null;

  const [responsavel, ocorrencias] = await Promise.all([
    cliente.responsavelId
      ? db.membro.findUnique({ where: { id: cliente.responsavelId }, select: { nome: true } })
      : null,
    operacao ? db.ocorrencia.findMany({
      where: { OR: [{ clienteId: id }, { evento: { clienteId: id } }] },
      orderBy: { data: "desc" },
      select: { id: true, data: true, tipo: true, descricao: true, estado: true, gravidade: true },
    }) : [],
  ]);
  const resumo = resumoCliente(cliente.eventos, hoje, limites);
  const datas = ordenarDatas([
    ...cliente.datas.map((item) => ({ ...item, cliente, tipo: "data" as const })),
    ...aniversario(cliente),
  ], hoje, prazo);

  return { cliente, resumo, datas, responsavel, ocorrencias };
}

export type FichaCliente = NonNullable<Awaited<ReturnType<typeof obterFicha>>>;
