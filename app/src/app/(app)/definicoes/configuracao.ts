import { PROBABILIDADES_PADRAO, type EtapaPipeline } from "~/server/calc/pipeline";

export const prazos = [
  { chave: "ativoDias", nome: "Cliente ativo até (dias)", padrao: 180, min: 1, max: 3650 },
  { chave: "riscoDias", nome: "Cliente em risco até (dias)", padrao: 365, min: 1, max: 3650 },
  { chave: "alertaDias", nome: "Antecedência para preparar datas especiais (dias)", padrao: 42, min: 8, max: 3650 },
  { chave: "cadenciaParceiroDias", nome: "Cadência de contacto com parceiros (dias)", padrao: 30, min: 1, max: 3650 },
] as const;

const etapas: [EtapaPipeline, string][] = [
  ["LEAD", "Lead"],
  ["PROPOSTA_ENVIADA", "Proposta enviada"],
  ["NEGOCIACAO", "Negociação"],
  ["GANHO", "Ganho"],
  ["PERDIDO", "Perdido"],
];

export const probabilidades = etapas.map(([etapa, nome]) => ({
  chave: `prob_${etapa}`,
  nome,
  padrao: PROBABILIDADES_PADRAO[etapa],
  min: 0,
  max: 100,
}));

export const listas = [
  ["nivel", "Nível de cliente"],
  ["origem", "Origem"],
  ["tipoServico", "Tipo de serviço ou evento"],
  ["deQuem", "Datas especiais — de quem"],
  ["tipoParceiro", "Tipo de parceiro"],
  ["tipoOc", "Tipo de ocorrência"],
  ["gravidade", "Gravidade"],
  ["tipoConvidado", "Tipo de convidado"],
  ["meioContato", "Meio de contacto"],
  ["horario", "Horário"],
  ["lingua", "Língua do serviço"],
  ["catCusto", "Categorias de custo"],
  ["catFornecedor", "Categorias de fornecedor"],
] as const;
