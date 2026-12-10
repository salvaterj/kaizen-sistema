import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const findUnique = vi.fn();
vi.mock("~/server/db", () => ({ db: { membro: { findUnique: (...a: unknown[]) => findUnique(...a) } } }));

const { membroEmCache, esquecerMembros } = await import("./membro-cache");

const kimi = { id: "m1", nome: "Kimi", papel: "DIRECAO", ativo: true, sessaoVersao: 1 };

describe("membroEmCache", () => {
  beforeEach(() => {
    esquecerMembros();
    findUnique.mockReset();
    findUnique.mockResolvedValue(kimi);
  });

  it("vai à base uma só vez para pedidos seguidos (incluindo simultâneos)", async () => {
    await Promise.all([membroEmCache("m1"), membroEmCache("m1")]);
    await membroEmCache("m1");
    expect(findUnique).toHaveBeenCalledTimes(1);
  });

  it("alterações de conta têm efeito imediato depois de esquecerMembros()", async () => {
    expect((await membroEmCache("m1"))?.ativo).toBe(true);
    findUnique.mockResolvedValue({ ...kimi, ativo: false });
    expect((await membroEmCache("m1"))?.ativo).toBe(true); // ainda em cache
    esquecerMembros();
    expect((await membroEmCache("m1"))?.ativo).toBe(false);
  });

  it("não guarda falhas", async () => {
    findUnique.mockRejectedValueOnce(new Error("rede"));
    await expect(membroEmCache("m1")).rejects.toThrow("rede");
    await Promise.resolve();
    expect((await membroEmCache("m1"))?.nome).toBe("Kimi");
  });

  it("membros diferentes não se misturam", async () => {
    findUnique.mockImplementation(({ where }: { where: { id: string } }) => Promise.resolve({ ...kimi, id: where.id }));
    expect((await membroEmCache("a"))?.id).toBe("a");
    expect((await membroEmCache("b"))?.id).toBe("b");
  });
});
