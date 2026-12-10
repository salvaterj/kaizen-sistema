import { describe, expect, it } from "vitest";
import { aniversario, ordenarDatas, proximaData } from "./recorrencia";

const data = (valor: string) => new Date(valor + "T00:00:00Z");
const cliente = {
  id: "cliente",
  nome: "Cliente",
  aniversario: data("1980-12-10"),
  anivFeitoAno: 2026,
};

describe("recorrência de datas especiais", () => {
  it("considera o aniversário feito na própria data e repõe a marcação no ano seguinte", () => {
    const datas = aniversario(cliente);
    expect(ordenarDatas(datas, data("2026-12-10"), 42)[0]).toMatchObject({
      proxima: data("2026-12-10"), dias: 0, alerta: "Feito", feito: true,
    });
    expect(ordenarDatas(datas, data("2026-12-11"), 42)[0]).toMatchObject({
      proxima: data("2027-12-10"), alerta: null, feito: false,
    });
  });

  it("distingue sete dias do prazo de preparação e ordena por proximidade", () => {
    const datas = [
      ...aniversario({ ...cliente, id: "2", aniversario: data("1976-12-19"), anivFeitoAno: null }),
      ...aniversario({ ...cliente, id: "1", aniversario: data("1976-12-17"), anivFeitoAno: null }),
    ];
    const linhas = ordenarDatas(datas, data("2026-12-10"), 9);
    expect(linhas.map(({ id, alerta }) => [id, alerta])).toEqual([["1", "Urgente"], ["2", "Preparar"]]);
    expect(ordenarDatas(datas, data("2026-12-10"), 8)[1]?.alerta).toBeNull();
  });

  it("mantém a regra do protótipo para 29 de fevereiro em anos comuns", () => {
    expect(proximaData(data("2000-02-29"), data("2027-02-27"))).toEqual(data("2027-03-01"));
    expect(proximaData(data("2000-02-29"), data("2028-02-28"))).toEqual(data("2028-02-29"));
  });
});
