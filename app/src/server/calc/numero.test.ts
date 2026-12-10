import { describe, expect, it } from "vitest";
import { diasEntre, num, parametroNumerico } from "./numero";

describe("num", () => {
  it("converte números, texto e Decimal; vazio ou inválido vale 0", () => {
    expect(num(12.5)).toBe(12.5);
    expect(num("1500.50")).toBe(1500.5);
    expect(num({ toString: () => "99.9" })).toBe(99.9);
    expect(num(null)).toBe(0);
    expect(num(undefined)).toBe(0);
    expect(num("abc")).toBe(0);
  });
});

describe("parametroNumerico", () => {
  const lista = [{ chave: "a", valor: "42" }, { chave: "b", valor: "" }, { chave: "c", valor: "x" }, { chave: "d", valor: "0" }, { chave: "e", valor: "150" }];
  it("usa o valor guardado ou o padrão", () => {
    expect(parametroNumerico(lista, "a", 1)).toBe(42);
    expect(parametroNumerico(lista, "z", 7)).toBe(7);
    expect(parametroNumerico(lista, "b", 7)).toBe(7);
    expect(parametroNumerico(lista, "c", 7)).toBe(7);
  });
  it("aceita 0 se o mínimo o permitir e rejeita fora dos limites", () => {
    expect(parametroNumerico(lista, "d", 5)).toBe(0);
    expect(parametroNumerico(lista, "d", 5, { min: 1 })).toBe(5);
    expect(parametroNumerico(lista, "e", 5, { max: 100 })).toBe(5);
  });
});

describe("diasEntre", () => {
  it("conta dias inteiros", () => {
    expect(diasEntre(new Date("2026-12-09T00:00:00Z"), new Date("2026-06-12T00:00:00Z"))).toBe(180);
    expect(diasEntre(new Date("2026-12-09T00:00:00Z"), new Date("2026-12-09T00:00:00Z"))).toBe(0);
  });
});
