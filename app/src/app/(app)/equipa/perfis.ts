import type { Papel } from "@prisma/client";

export const perfis: Record<Papel, { nome: string; descricao: string }> = {
  DIRECAO: { nome: "Direção", descricao: "Gere a equipa e as definições e consulta custos, margens e metas em euros." },
  EQUIPA: { nome: "Equipa", descricao: "Trabalha nos módulos de operação e vê a percentagem da meta do mês." },
  LEITURA: { nome: "Leitura", descricao: "Consulta a informação das suas escalas e tarefas com acesso limitado." },
};

export type Pessoa = {
  id: string;
  nome: string;
  email: string;
  funcao: string | null;
  papel: Papel;
  ativo: boolean;
};
