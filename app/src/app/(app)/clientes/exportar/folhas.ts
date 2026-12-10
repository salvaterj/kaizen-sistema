import type { Cliente } from "@prisma/client";
import { estadoDossie } from "~/server/calc/evento";
import { db } from "~/server/db";
import type { LinhaData } from "../../datas/recorrencia";
import { data } from "../../dossies/lib";
import { campos } from "../campos";
import type { FichaCliente } from "../ficha";
import { clientesVisiveis, type acesso, type carteira } from "../dados";
import type { Folha } from "./excel";

type LinhaCarteira = Awaited<ReturnType<typeof carteira>>["visiveis"][number];

function valorPerfil(campo: keyof Cliente, cliente: Cliente, parceiro?: string, responsavel?: string) {
  const valor = cliente[campo];
  if (campo === "parceiroOrigemId") return parceiro;
  if (campo === "responsavelId") return responsavel;
  if (valor instanceof Date) return data(valor);
  if (typeof valor === "boolean") return valor ? "Sim" : "Não";
  return valor;
}

export async function folhaClientes(linhas: LinhaCarteira[], membro: Awaited<ReturnType<typeof acesso>>) {
  const direcao = membro.papel === "DIRECAO";
  const perfis = await db.cliente.findMany({
    where: { ...clientesVisiveis(membro), id: { in: linhas.map(({ id }) => id) } },
    include: { parceiroOrigem: { select: { nome: true } } },
  });
  const idsEquipa = [...new Set(perfis.flatMap(({ responsavelId }) => responsavelId ? [responsavelId] : []))];
  const equipa = await db.membro.findMany({ where: { id: { in: idsEquipa } }, select: { id: true, nome: true } });
  const porMembro = new Map(equipa.map(({ id, nome }) => [id, nome]));
  const porCliente = new Map(perfis.map((cliente) => [cliente.id, cliente]));
  const folha: Folha = {
    nome: "Clientes",
    colunas: [
      "Código", ...campos.map(([, rotulo]) => rotulo), "Data de consentimento RGPD", "Estado", "Serviços", "Último serviço",
      ...(direcao ? ["Receita total (€)", "Ticket médio (€)"] : []),
    ],
    linhas: linhas.flatMap(({ id, resumo }) => {
      const cliente = porCliente.get(id);
      if (!cliente) return [];
      const responsavel = cliente.responsavelId ? porMembro.get(cliente.responsavelId) : undefined;
      return [[
        cliente.codigo,
        ...campos.map(([chave]) => valorPerfil(chave, cliente, cliente.parceiroOrigem?.nome, responsavel)),
        data(cliente.rgpdData), resumo.estado, resumo.servicos, data(resumo.ultimo),
        ...(direcao ? [resumo.receita, resumo.ticket] : []),
      ]];
    }),
  };
  return { folha, ids: perfis.map(({ id }) => id) };
}

export function folhaDatas(linhas: LinhaData[]): Folha {
  return {
    nome: "Datas especiais",
    colunas: ["Cliente", "Nome", "De quem", "Data original", "Próxima ocorrência", "Dias", "Alerta", "Ideia"],
    linhas: linhas.map((linha) => [
      linha.cliente.nome, linha.nome, linha.deQuem, data(linha.data), data(linha.proxima), linha.dias, linha.alerta, linha.ideia,
    ]),
  };
}

export function folhasFicha(ficha: FichaCliente, hoje: Date, direcao: boolean): Folha[] {
  const { cliente: c, resumo } = ficha;

  return [
    {
      nome: "Perfil",
      colunas: ["Campo", "Valor"],
      linhas: [
        ["Código", c.codigo],
        ...campos.map(([campo, rotulo]) => [rotulo, valorPerfil(campo, c, c.parceiroOrigem?.nome, ficha.responsavel?.nome)]),
        ["Data de consentimento RGPD", data(c.rgpdData)],
        ["Estado", resumo.estado],
        ["Serviços realizados", resumo.servicos],
        ["Último serviço", data(resumo.ultimo)],
        ...(direcao ? [["Receita total (€)", resumo.receita], ["Ticket médio (€)", resumo.ticket]] : []),
      ],
    },
    folhaDatas(ficha.datas),
    {
      nome: "Mimos",
      colunas: ["Data", "O quê", "Ocasião", ...(direcao ? ["Custo (€)"] : [])],
      linhas: c.mimos.map((mimo) => [
        data(mimo.data), mimo.oque, mimo.ocasiao, ...(direcao ? [mimo.custo == null ? null : Number(mimo.custo)] : []),
      ]),
    },
    {
      nome: "Dossiês",
      colunas: ["N.º", "Estado", "Data", "Fim", "Ocasião", "Cidade", "Pessoas", "Chef", "Menu", "Restrições",
        "Satisfação", "Feedback", "Correu bem", "A melhorar", "Nota para o próximo", "Pós-serviço",
        ...(direcao ? ["Valor vendido (€)"] : []),
      ],
      linhas: c.eventos.map((evento) => [
        evento.numero, estadoDossie(evento, hoje), data(evento.dataInicio), data(evento.dataFim), evento.ocasiao,
        evento.cidade, evento.pessoas, evento.chef?.nome, evento.menuVendido, evento.restricoes,
        evento.satisfacao, evento.feedback, evento.correuBem, evento.melhorar, evento.notasProximo,
        evento.posServicoFeito ? "Feito" : "Por fazer",
        ...(direcao ? [evento.valorVendido == null ? null : Number(evento.valorVendido)] : []),
      ]),
    },
    {
      nome: "Pipeline",
      colunas: ["Ocasião", "Data do evento", "Etapa", "Follow-up", ...(direcao ? ["Valor (€)"] : [])],
      linhas: (c.oportunidades ?? []).map((o) => [
        o.tipoEvento, data(o.dataEvento), o.etapa, data(o.followUp), ...(direcao ? [o.valor == null ? null : Number(o.valor)] : []),
      ]),
    },
    {
      nome: "Ocorrências",
      colunas: ["Data", "Tipo", "Descrição", "Estado", "Gravidade"],
      linhas: ficha.ocorrencias.map((o) => [data(o.data), o.tipo, o.descricao, o.estado, o.gravidade]),
    },
  ];
}
