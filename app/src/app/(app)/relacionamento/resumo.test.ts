import { describe, expect, it } from "vitest";
import { resumoEvento } from "./resumo";

const evento = new Date("2026-12-15");
const convidados = [
  { confirmado: "Sim", pessoas: null, conviteEnviado: true, followUpFeito: false },
  { confirmado: "Sim", pessoas: 0, conviteEnviado: true, followUpFeito: false },
  { confirmado: "Sim", pessoas: 3, conviteEnviado: false, followUpFeito: true },
  { confirmado: "Talvez", pessoas: 2, conviteEnviado: true, followUpFeito: false },
];

describe("resumo do evento de relacionamento", () => {
  it("conta apenas as presenças confirmadas e usa uma pessoa quando o número está por indicar", () => {
    expect(resumoEvento(evento, convidados, evento)).toMatchObject({
      convidados: 4,
      enviados: 3,
      confirmados: 3,
      pessoas: 5,
      passado: false,
      pendentes: 0,
    });
  });

  it("mantém os confirmados por contactar visíveis após o prazo de sete dias", () => {
    expect(resumoEvento(evento, convidados, new Date("2026-12-26"))).toMatchObject({
      passado: true,
      pendentes: 2,
      limite: new Date("2026-12-22"),
    });
  });
});
