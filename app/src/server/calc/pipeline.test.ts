import { describe, expect, it } from "vitest";
import { probabilidadesEtapa, resumoPipeline } from "./pipeline";

describe("probabilidadesEtapa", () => {
  it("usa os padrões sem parâmetros e aceita 0", () => {
    expect(probabilidadesEtapa([])).toEqual({ LEAD: 10, PROPOSTA_ENVIADA: 30, NEGOCIACAO: 60, GANHO: 100, PERDIDO: 0 });
    expect(probabilidadesEtapa([{ chave: "prob_LEAD", valor: "0" }, { chave: "prob_NEGOCIACAO", valor: "75" }, { chave: "prob_PROPOSTA_ENVIADA", valor: "200" }])).toMatchObject({ LEAD: 0, NEGOCIACAO: 75, PROPOSTA_ENVIADA: 30 });
  });
});

describe("resumoPipeline", () => {
  it("sem oportunidades: zeros e conversão '—' (null)", () => {
    expect(resumoPipeline([])).toEqual({ abertas: 0, valorAberto: 0, ponderado: 0, ganhos: 0, perdidos: 0, conversao: null });
  });
  it("valor em aberto e ponderado só com etapas abertas", () => {
    const r = resumoPipeline([
      { etapa: "LEAD", valor: "1000" },
      { etapa: "PROPOSTA_ENVIADA", valor: 2000 },
      { etapa: "NEGOCIACAO", valor: null },
      { etapa: "GANHO", valor: 9000 },
      { etapa: "PERDIDO", valor: 5000 },
    ]);
    expect(r.abertas).toBe(3);
    expect(r.valorAberto).toBe(3000);
    expect(r.ponderado).toBeCloseTo(100 + 600, 6);
  });
  it("conversão = ganhos ÷ (ganhos + perdidos)", () => {
    const r = resumoPipeline([{ etapa: "GANHO", valor: 1 }, { etapa: "GANHO", valor: 1 }, { etapa: "GANHO", valor: 1 }, { etapa: "PERDIDO", valor: 1 }, { etapa: "LEAD", valor: 1 }]);
    expect(r.conversao).toBeCloseTo(0.75, 6);
  });
  it("só ganhos = 100%; só perdidos = 0%", () => {
    expect(resumoPipeline([{ etapa: "GANHO", valor: 1 }]).conversao).toBe(1);
    expect(resumoPipeline([{ etapa: "PERDIDO", valor: 1 }]).conversao).toBe(0);
  });
  it("usa probabilidades personalizadas", () => {
    expect(resumoPipeline([{ etapa: "LEAD", valor: 1000 }], { LEAD: 50, PROPOSTA_ENVIADA: 30, NEGOCIACAO: 60, GANHO: 100, PERDIDO: 0 }).ponderado).toBe(500);
  });
});
