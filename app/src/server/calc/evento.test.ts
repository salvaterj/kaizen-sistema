import { describe, expect, it } from "vitest";
import { estadoDossie, margemEvento, portoesFeitos, resultadosEvento, saldoEvento, valorSemIva } from "./evento";

const d = (s: string) => new Date(`${s}T00:00:00Z`);
const hoje = d("2026-12-09");
const base = { fase: "CONFIRMADO" as const, dataInicio: d("2026-12-20"), dataFim: null, pagoFinal: false, sinalRecebido: false };

describe("estadoDossie", () => {
  it("cancelado e pré-dossiê vencem tudo", () => {
    expect(estadoDossie({ ...base, fase: "CANCELADO", pagoFinal: true }, hoje)).toBe("Cancelado");
    expect(estadoDossie({ ...base, fase: "PRE_DOSSIE", dataInicio: d("2026-01-01") }, hoje)).toBe("Pré-dossiê");
  });
  it("futuro: Vendido, Sinal recebido, Pago", () => {
    expect(estadoDossie(base, hoje)).toBe("Vendido");
    expect(estadoDossie({ ...base, sinalRecebido: true }, hoje)).toBe("Sinal recebido");
    expect(estadoDossie({ ...base, sinalRecebido: true, pagoFinal: true }, hoje)).toBe("Pago");
    expect(estadoDossie({ ...base, pagoFinal: true }, hoje)).toBe("Pago");
  });
  it("passado sem pagamento final é Pagamento pendente; com pagamento é Executado", () => {
    expect(estadoDossie({ ...base, dataInicio: d("2026-12-01"), sinalRecebido: true }, hoje)).toBe("Pagamento pendente");
    expect(estadoDossie({ ...base, dataInicio: d("2026-12-01"), pagoFinal: true }, hoje)).toBe("Executado");
  });
  it("o dia de hoje ainda não passou; usa a data de fim quando existe", () => {
    expect(estadoDossie({ ...base, dataInicio: hoje }, hoje)).toBe("Vendido");
    expect(estadoDossie({ ...base, dataInicio: d("2026-12-05"), dataFim: d("2026-12-12") }, hoje)).toBe("Vendido");
    expect(estadoDossie({ ...base, dataInicio: d("2026-12-05"), dataFim: d("2026-12-08") }, hoje)).toBe("Pagamento pendente");
  });
});

describe("saldo e resultados do evento", () => {
  const pagamento = { valorVendido: "1230", travelFee: "100", valorSinal: "300", sinalRecebido: false, pagoFinal: false };

  it("só deduz o sinal recebido e inclui a deslocação", () => {
    expect(saldoEvento(pagamento)).toBe(1330);
    expect(saldoEvento({ ...pagamento, sinalRecebido: true })).toBe(1030);
    expect(saldoEvento({ ...pagamento, pagoFinal: true })).toBe(0);
    expect(saldoEvento({ ...pagamento, valorSinal: "1500", sinalRecebido: true })).toBe(0);
  });

  it("soma custos em aberto e calcula a percentagem sobre o valor sem IVA", () => {
    const valor = { valorVendido: 1230, comFatura: true, taxaIva: 23 };
    const resultado = resultadosEvento(valor, [{ valor: "250", pago: true }, { valor: "150", pago: false }]);
    expect(resultado.custos).toBe(400);
    expect(resultado.emAberto).toBe(150);
    expect(resultado.margemPercentual).toBeCloseTo(0.6);
    expect(resultadosEvento(valor, []).margemPercentual).toBe(1);
    expect(resultadosEvento({ ...valor, valorVendido: null }, []).margemPercentual).toBeNull();
  });
});

describe("portoesFeitos", () => {
  it("conta os portões marcados", () => {
    const nenhum = { sinalRecebido: false, menuAprovado: false, grupoFeito: false, horarioAvisado: false, briefingDado: false };
    expect(portoesFeitos(nenhum)).toBe(0);
    expect(portoesFeitos({ ...nenhum, sinalRecebido: true, grupoFeito: true })).toBe(2);
    expect(portoesFeitos({ sinalRecebido: true, menuAprovado: true, grupoFeito: true, horarioAvisado: true, briefingDado: true })).toBe(5);
  });
});

describe("valorSemIva e margem", () => {
  it("sem fatura, o valor vendido fica igual", () => {
    expect(valorSemIva({ valorVendido: "1230", comFatura: false, taxaIva: "23" })).toBe(1230);
  });
  it("com fatura e IVA 23%, divide por 1,23", () => {
    expect(valorSemIva({ valorVendido: "1230", comFatura: true, taxaIva: "23" })).toBeCloseTo(1000, 6);
  });
  it("taxa diferente e valor em falta", () => {
    expect(valorSemIva({ valorVendido: 1060, comFatura: true, taxaIva: 6 })).toBeCloseTo(1000, 6);
    expect(valorSemIva({ valorVendido: null, comFatura: true, taxaIva: 23 })).toBe(0);
  });
  it("margem usa o valor sem IVA, não o vendido", () => {
    const m = margemEvento({ valorVendido: 1230, comFatura: true, taxaIva: 23 }, 400);
    expect(m.margem).toBeCloseTo(600, 6);
    expect(m.semIva).toBeCloseTo(1000, 6);
  });
  it("sem custos lançados a margem é 100% do valor sem IVA", () => {
    expect(margemEvento({ valorVendido: 500, comFatura: false, taxaIva: 23 }, undefined).margem).toBe(500);
  });
});
