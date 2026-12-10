import "server-only";

import type { Papel } from "@prisma/client";

import { db } from "~/server/db";

/**
 * Cache em memória do membro (papel, estado, versão de sessão).
 *
 * Cada pedido precisava de 2-3 idas à base só para saber quem é o utilizador
 * (callback da sessão + verificação em cada página). Com a base noutra região,
 * cada ida custa centenas de ms. Aqui o resultado vale poucos segundos.
 *
 * Segurança: a app corre numa só instância, e `esquecerMembros()` é chamado
 * sempre que a direção altera uma conta ou alguém define a senha, por isso
 * desativar ou despromover tem efeito imediato. Com várias instâncias, o
 * limite passa a ser TTL_MS.
 */
const TTL_MS = 15_000;

export type MembroEmCache = {
  id: string;
  nome: string;
  papel: Papel;
  ativo: boolean;
  sessaoVersao: number;
};

const guardados = new Map<string, { ate: number; membro: Promise<MembroEmCache | null> }>();

export function membroEmCache(id: string): Promise<MembroEmCache | null> {
  const agora = Date.now();
  const existente = guardados.get(id);
  if (existente && existente.ate > agora) return existente.membro;

  const membro = db.membro.findUnique({
    where: { id },
    select: { id: true, nome: true, papel: true, ativo: true, sessaoVersao: true },
  });
  guardados.set(id, { ate: agora + TTL_MS, membro });
  // Uma falha não fica em cache.
  membro.catch(() => guardados.delete(id));
  if (guardados.size > 500) {
    for (const [chave, v] of guardados) if (v.ate <= agora) guardados.delete(chave);
  }
  return membro;
}

/** Chamar depois de alterar qualquer conta (papel, estado, email, senha). */
export function esquecerMembros() {
  guardados.clear();
}
