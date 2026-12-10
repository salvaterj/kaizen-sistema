import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  membro: vi.fn(),
  criar: vi.fn(),
  atualizar: vi.fn(),
  transacao: vi.fn(),
  revalidar: vi.fn(),
}));

vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidar }));
vi.mock("~/server/auth", () => ({ auth: mocks.auth }));
vi.mock("~/server/db", () => ({
  db: {
    membro: { findUnique: mocks.membro },
    meta: { createMany: mocks.criar, update: mocks.atualizar },
    $transaction: mocks.transacao,
  },
}));

import { guardarMeta } from "./actions";

describe("guardarMeta", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    mocks.auth.mockResolvedValue({ user: { membroId: "membro", papel: "DIRECAO" } });
  });

  it("recusa a escrita se o papel atual na base passou a Equipa", async () => {
    mocks.membro.mockResolvedValue({ ativo: true, papel: "EQUIPA" });

    expect(await guardarMeta(2026, 12, "faturacao", "123,45")).toHaveProperty("erro");
    expect(mocks.criar).not.toHaveBeenCalled();
    expect(mocks.atualizar).not.toHaveBeenCalled();
  });

  it("guarda apenas o campo editado e aceita vírgula decimal", async () => {
    mocks.membro.mockResolvedValue({ ativo: true, papel: "DIRECAO" });

    expect(await guardarMeta(2026, 12, "faturacao", "123,45")).toEqual({});
    expect(mocks.atualizar).toHaveBeenCalledWith({
      where: { ano_mes: { ano: 2026, mes: 12 } },
      data: { faturacao: "123.45" },
    });
    expect(mocks.revalidar).toHaveBeenCalledWith("/");
  });
});
