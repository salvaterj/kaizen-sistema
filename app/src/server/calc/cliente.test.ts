import { describe, expect, it } from "vitest";
import { contarCarteira, estadoCliente, resumoCliente } from "./cliente";

const d = (s: string) => new Date(`${s}T00:00:00Z`);
const hoje = d("2026-12-09");

describe("estadoCliente", () => {
  it("sem eventos é Novo", () => expect(estadoCliente(null, hoje)).toBe("Novo"));
  it("respeita os limites 180 e 365 dias (inclusivos)", () => {
    expect(estadoCliente(d("2026-06-12"), hoje)).toBe("Ativo"); // 180 dias
    expect(estadoCliente(d("2026-06-11"), hoje)).toBe("Em risco"); // 181
    expect(estadoCliente(d("2025-12-09"), hoje)).toBe("Em risco"); // 365
    expect(estadoCliente(d("2025-12-08"), hoje)).toBe("Inativo"); // 366
  });
  it("usa limites personalizados", () => {
    expect(estadoCliente(d("2026-11-01"), hoje, { ativoDias: 30, riscoDias: 90 })).toBe("Em risco");
  });
});

describe("contarCarteira", () => {
  const ev = (clienteId: string, dataInicio: string, fase = "CONFIRMADO") => ({ clienteId, fase, dataInicio: d(dataInicio) });
  it("conta por estado e ignora pré-dossiês, cancelados e eventos futuros", () => {
    const r = contarCarteira(
      ["a", "b", "c", "d", "e", "f"],
      [
        ev("a", "2026-11-01"), ev("a", "2024-01-01"), // ativo (conta o mais recente)
        ev("b", "2026-03-01"), // em risco
        ev("c", "2024-05-01"), // inativo
        ev("d", "2026-12-20"), // só futuro: novo
        ev("e", "2026-11-01", "PRE_DOSSIE"), // pré-dossiê: novo
        ev("x", "2026-11-01"), // cliente fora da lista (apagado): ignorado
      ],
      hoje,
    );
    expect(r).toEqual({ total: 6, novos: 3, ativos: 1, emRisco: 1, inativos: 1 });
  });
  it("evento hoje conta; lista vazia dá zeros", () => {
    expect(contarCarteira(["a"], [ev("a", "2026-12-09")], hoje).ativos).toBe(1);
    expect(contarCarteira([], [], hoje)).toEqual({ total: 0, novos: 0, ativos: 0, emRisco: 0, inativos: 0 });
  });
});

describe("resumoCliente", () => {
  it("agrega só os serviços confirmados até hoje, incluindo os que ainda não têm valor", () => {
    const resumo = resumoCliente([
      { fase: "CONFIRMADO", dataInicio: hoje },
      { fase: "CONFIRMADO", dataInicio: d("2026-12-06"), valorVendido: "320.00" },
      { fase: "CONFIRMADO", dataInicio: d("2026-12-10"), valorVendido: 400 },
      { fase: "CANCELADO", dataInicio: hoje, valorVendido: 800 },
      { fase: "PRE_DOSSIE", dataInicio: hoje, valorVendido: 1600 },
    ], hoje);
    expect(resumo).toEqual({
      estado: "Ativo", servicos: 2, ultimo: hoje, diasDesde: 0, receita: 320, ticket: 160,
    });
  });

  it("não calcula um ticket para um cliente sem serviços", () => {
    expect(resumoCliente([], hoje)).toMatchObject({
      estado: "Novo", servicos: 0, receita: 0, ticket: null, ultimo: null, diasDesde: null,
    });
  });
});
