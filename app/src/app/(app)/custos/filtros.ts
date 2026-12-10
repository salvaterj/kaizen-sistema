export const AVULSO = "_avulso";
export const EMPRESA = "_empresa";

export type FiltrosCusto = {
  q: string;
  fornecedor: string;
  categoria: string;
  evento: string;
  estado: string;
};

type Lancamento = {
  descricao: string;
  fornecedorAvulso: string | null;
  fornecedorId: string | null;
};

export function dadosLancamento(custo: Lancamento) {
  // Lançamentos antigos guardavam o nome avulso no início da descrição.
  const anterior = !custo.fornecedorId && !custo.fornecedorAvulso
    ? custo.descricao.match(/^Fornecedor avulso: ([^\r\n]+)\r?\n([\s\S]*)$/)
    : null;

  return {
    descricao: anterior?.[2] ?? custo.descricao,
    avulso: custo.fornecedorAvulso || anterior?.[1] || "",
  };
}
