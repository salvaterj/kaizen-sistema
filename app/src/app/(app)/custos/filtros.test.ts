import { describe, expect, it } from "vitest";
import { dadosLancamento } from "./filtros";

describe("fornecedores avulsos", () => {
  it("separa o fornecedor da descrição nos lançamentos anteriores à migração", () => {
    expect(dadosLancamento({
      fornecedorId: null,
      fornecedorAvulso: null,
      descricao: "Fornecedor avulso: Mercado do Bairro\nCamarão\nGelo",
    })).toEqual({ avulso: "Mercado do Bairro", descricao: "Camarão\nGelo" });
  });

  it("preserva a descrição quando já existe um fornecedor registado no lançamento", () => {
    const descricao = "Fornecedor avulso: anotação antiga\nCompra";
    expect(dadosLancamento({
      fornecedorId: null,
      fornecedorAvulso: "Mercado do Bairro",
      descricao,
    })).toEqual({ avulso: "Mercado do Bairro", descricao });
    expect(dadosLancamento({
      fornecedorId: "fornecedor-1",
      fornecedorAvulso: null,
      descricao,
    })).toEqual({ avulso: "", descricao });
  });
});
