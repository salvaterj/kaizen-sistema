import { describe, expect, it } from "vitest";
import { fracaoMeta, margemRealizada, realizados, resumoRealizado, satisfacaoMedia } from "./meta";

const d = (s: string) => new Date(`${s}T00:00:00Z`);
const hoje = d("2026-12-09");
const ev = (id: string, dataInicio: string, valorVendido: number, extra: Record<string, unknown> = {}) => ({ id, fase: "CONFIRMADO", dataInicio: d(dataInicio), valorVendido, comFatura: false, taxaIva: 23, ...extra });

describe("realizados", () => {
  it("só CONFIRMADO com data <= hoje", () => {
    const r = realizados([ev("a", "2026-12-09", 1), ev("b", "2026-12-10", 1), ev("c", "2026-12-01", 1, { fase: "CANCELADO" }), ev("d", "2026-12-01", 1, { fase: "PRE_DOSSIE" })], hoje);
    expect(r.map((e) => e.id)).toEqual(["a"]);
  });
});

describe("resumoRealizado", () => {
  const eventos = [ev("a", "2026-12-02", 1230, { comFatura: true }), ev("b", "2026-12-08", 500), ev("c", "2026-11-30", 800), ev("d", "2026-12-20", 999)];
  it("soma o mês até hoje (exclui o futuro e outros meses)", () => {
    const r = resumoRealizado(eventos, d("2026-12-01"), hoje);
    expect(r.servicos).toBe(2);
    expect(r.faturacao).toBe(1730);
    expect(r.semIva).toBeCloseTo(1500, 6);
  });
  it("sem eventos dá zeros", () => {
    expect(resumoRealizado([], d("2026-12-01"), hoje)).toEqual({ servicos: 0, faturacao: 0, semIva: 0 });
  });
});

describe("margemRealizada", () => {
  const eventos = [ev("a", "2026-03-01", 1230, { comFatura: true }), ev("b", "2026-05-01", 1000), ev("c", "2025-12-31", 5000)];
  it("margem sobre o valor sem IVA e conta eventos sem custos", () => {
    const custos = new Map([["a", 400]]);
    const r = margemRealizada(eventos, custos, d("2026-01-01"), hoje);
    expect(r.semIva).toBeCloseTo(2000, 6);
    expect(r.margem).toBeCloseTo(600 + 1000, 6);
    expect(r.percentagem).toBeCloseTo(0.8, 6);
    expect(r.semCustos).toBe(1);
  });
  it("sem eventos a percentagem é null", () => {
    expect(margemRealizada([], new Map(), d("2026-01-01"), hoje).percentagem).toBeNull();
  });
});

describe("satisfacaoMedia", () => {
  it("média só dos realizados que têm nota", () => {
    expect(satisfacaoMedia([ev("a", "2026-01-01", 1, { satisfacao: 5 }), ev("b", "2026-01-02", 1, { satisfacao: 4 }), ev("c", "2026-01-03", 1), ev("d", "2026-12-30", 1, { satisfacao: 1 })], hoje)).toBeCloseTo(4.5, 6);
  });
  it("sem notas devolve null", () => expect(satisfacaoMedia([ev("a", "2026-01-01", 1)], hoje)).toBeNull());
});

describe("fracaoMeta", () => {
  it("calcula a fração e devolve null sem meta", () => {
    expect(fracaoMeta(450, "1000")).toBeCloseTo(0.45, 6);
    expect(fracaoMeta(1500, 1000)).toBe(1.5);
    expect(fracaoMeta(100, null)).toBeNull();
    expect(fracaoMeta(100, 0)).toBeNull();
  });
});
