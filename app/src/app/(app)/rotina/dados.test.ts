import { describe, expect, it } from "vitest";
import { periodo } from "./dados";

describe("períodos da rotina", () => {
  it("mantém a chave da semana na segunda-feira anterior na passagem de ano", () => {
    const domingo = new Date("2027-01-03T23:59:59Z");
    const segunda = new Date("2027-01-04T00:00:00Z");

    expect(periodo("Semanal", domingo)).toBe("W2026-12-28");
    expect(periodo("Semanal", segunda)).toBe("W2027-01-04");
    expect(periodo("Anual", domingo)).toBe("2027");
    expect(periodo("Por serviço", domingo)).toBeNull();
  });

  it("muda de dia, mês e trimestre à meia-noite de Lisboa durante o horário de verão", () => {
    const antes = new Date("2027-03-31T22:59:59Z");
    const depois = new Date("2027-03-31T23:00:00Z");

    expect(periodo("Diário", antes)).toBe("2027-03-31");
    expect(periodo("Diário", depois)).toBe("2027-04-01");
    expect(periodo("Mensal", depois)).toBe("2027-04");
    expect(periodo("Trimestral", depois)).toBe("2027-Q2");
  });
});
