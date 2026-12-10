import { describe, expect, it } from "vitest";
import { cabecalhoDisposicao, LIMITE_BYTES, limparNome, nomeDeDescarga, novaChave, podeAbrirNoNavegador, validarFicheiro } from "./regras";

const bytes = (...v: number[]) => Uint8Array.from(v);
const pdf = new TextEncoder().encode("%PDF-1.7\n...");
const png = bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0);

describe("validarFicheiro", () => {
  it("aceita PDF e PNG com a assinatura certa", () => {
    expect(validarFicheiro("Orçamento.PDF", pdf)).toEqual({ ok: true, ficheiro: { mime: "application/pdf", ext: "pdf" } });
    expect(validarFicheiro("foto.png", png)).toMatchObject({ ok: true });
  });
  it("guarda outros formatos para descarga sem tentar abri-los no navegador", () => {
    for (const n of ["a.html", "a.svg", "a.exe", "a.js", "semextensao", ".pdf"]) expect(validarFicheiro(n, pdf)).toMatchObject({ ok: true, ficheiro: { mime: "application/octet-stream" } });
    expect(validarFicheiro("a.png", pdf)).toMatchObject({ ok: true, ficheiro: { mime: "application/octet-stream" } });
  });
  it("rejeita vazio e acima do limite", () => {
    expect(validarFicheiro("a.pdf", new Uint8Array())).toEqual({ ok: false, erro: "vazio" });
    expect(validarFicheiro("a.pdf", new Uint8Array(LIMITE_BYTES + 1))).toEqual({ ok: false, erro: "tamanho" });
    expect(validarFicheiro("a.txt", new Uint8Array(LIMITE_BYTES).fill(65))).toMatchObject({ ok: true });
  });
  it("trata nomes de propriedades como formatos genéricos", () => {
    expect(validarFicheiro("a.constructor", pdf)).toMatchObject({ ok: true, ficheiro: { mime: "application/octet-stream" } });
  });
});

describe("nomes e chaves", () => {
  it("limparNome remove caminhos e caracteres de controlo", () => {
    expect(limparNome("../../etc/passwd")).toBe("passwd");
    expect(limparNome("C:\\x\\menu\u0000.pdf")).toBe("menu.pdf");
    expect(limparNome("a\u202eb.pdf")).toBe("ab.pdf");
    expect(limparNome("x".repeat(500))).toHaveLength(200);
  });
  it("novaChave é aleatória e não leva o nome", () => {
    const a = novaChave("evt1"), b = novaChave("evt1");
    expect(a).not.toBe(b);
    expect(a).toMatch(/^eventos\/evt1\/[0-9a-f-]{36}$/);
  });
  it("nomeDeDescarga acrescenta a extensão em falta", () => {
    expect(nomeDeDescarga("Menu", "application/pdf")).toBe("Menu.pdf");
    expect(nomeDeDescarga("Menu.pdf", "application/pdf")).toBe("Menu.pdf");
    expect(nomeDeDescarga("Menu.docx", "application/pdf")).toBe("Menu.docx.pdf");
  });
  it("cabecalhoDisposicao codifica nomes não ASCII e aspas", () => {
    const h = cabecalhoDisposicao("attachment", 'Mênu "final".pdf');
    expect(h).toContain('filename="M_nu _final_.pdf"');
    expect(h).toContain("filename*=UTF-8''M%C3%AAnu%20%22final%22.pdf");
    expect(h).not.toMatch(/[\r\n]/);
  });
  it("só abre no navegador PDF e imagens seguras", () => {
    expect(podeAbrirNoNavegador("application/pdf")).toBe(true);
    expect(podeAbrirNoNavegador("image/png")).toBe(true);
    expect(podeAbrirNoNavegador("text/html")).toBe(false);
    expect(podeAbrirNoNavegador("image/svg+xml")).toBe(false);
    expect(podeAbrirNoNavegador(null)).toBe(false);
  });
});
