import { describe, expect, it } from "vitest";
import { numeroWhatsApp, preencherMensagem } from "./mensagem";

describe("preencherMensagem", () => {
  const texto = "Olá [Nome], sobre [evento], [preferência] e [detalhe que sabemos que gostam] para o aniversário [do/da …]. Confirmo até [dia].";

  it("preenche os dados disponíveis e mantém os campos que exigem revisão", () => {
    expect(preencherMensagem(texto, {
      chave: "cliente:1",
      nome: "Família Andrade",
      contacto: "Rita",
      preferencia: "sobremesas com fruta",
      evento: "jantar privado",
      dataEspecial: "de Sofia",
    })).toBe("Olá Rita, sobre jantar privado, sobremesas com fruta e sobremesas com fruta para o aniversário de Sofia. Confirmo até [dia].");
  });

  it("trata o nome como texto literal e mantém o modelo sem destinatário", () => {
    expect(preencherMensagem("Olá [Nome], sobre [evento].", { chave: "parceiro:1", nome: "A $& B" }))
      .toBe("Olá A $& B, sobre [evento].");
    expect(preencherMensagem(texto, null)).toBe(texto);
  });
});

describe("numeroWhatsApp", () => {
  it("normaliza números portugueses e indicativos internacionais sem acrescentar um segundo indicativo", () => {
    expect(numeroWhatsApp("912 345 678")).toBe("351912345678");
    expect(numeroWhatsApp("+351 912 345 678")).toBe("351912345678");
    expect(numeroWhatsApp("0044 20 7946 0958")).toBe("442079460958");
    expect(numeroWhatsApp("123")).toBe("");
  });
});
