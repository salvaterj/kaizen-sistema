import { describe, expect, it } from "vitest";
import { nomesMencionados, primeiroNome } from "./mencoes";

describe("menções nos comentários", () => {
  it("reconhece primeiros nomes sem distinguir maiúsculas ou acentos e agrupa repetições", () => {
    const nomes = nomesMencionados("@Júlia, vejam o menu com @JULIA e @kimi.");
    expect([...nomes]).toEqual(["julia", "kimi"]);
    expect(nomes.has(primeiroNome("  Ju\u0301lia Silva"))).toBe(true);
  });

  it("ignora o arroba de endereços de email", () => {
    expect([...nomesMencionados("Enviar a menu@kaizen.pt e avisar (@Ricardo).")]).toEqual(["ricardo"]);
  });
});
