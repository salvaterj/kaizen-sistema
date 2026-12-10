"use server";

import { auth } from "~/server/auth";
import { db } from "~/server/db";
import { membroEmCache } from "~/server/membro-cache";

export type Resultado = { href: string; titulo: string; tipo: "Cliente" | "Dossiê" | "Tarefa" };

/** Pesquisa rápida (⌘K) em clientes, dossiês e tarefas. Respeita o acesso do papel. */
export async function pesquisar(consulta: string): Promise<Resultado[]> {
  const termo = consulta.trim().slice(0, 80);
  if (termo.length < 2) return [];
  const sessao = await auth();
  if (!sessao?.user.membroId) return [];
  const membro = await membroEmCache(sessao.user.membroId);
  if (!membro?.ativo) return [];
  const leitura = membro.papel === "LEITURA";
  const contem = { contains: termo, mode: "insensitive" as const };

  const [clientes, dossies, tarefas] = await Promise.all([
    leitura ? [] : db.cliente.findMany({ where: { apagadoEm: null, nome: contem }, select: { id: true, nome: true }, orderBy: { nome: "asc" }, take: 5 }),
    db.evento.findMany({
      where: {
        cliente: { nome: contem },
        ...(leitura ? { OR: [{ chefId: membro.id }, { staffCozinha: { some: { membroId: membro.id } } }, { staffSala: { some: { membroId: membro.id } } }] } : {}),
      },
      select: { id: true, numero: true, cliente: { select: { nome: true } } },
      orderBy: { dataInicio: "desc" },
      take: 5,
    }),
    db.tarefa.findMany({
      where: { titulo: contem, ...(leitura ? { responsavelId: membro.id } : {}) },
      select: { id: true, titulo: true },
      orderBy: { criadoEm: "desc" },
      take: 5,
    }),
  ]);

  return [
    ...clientes.map((c) => ({ tipo: "Cliente" as const, titulo: c.nome, href: `/clientes/${c.id}` })),
    ...dossies.map((d) => ({ tipo: "Dossiê" as const, titulo: `${d.cliente.nome} · Nº ${d.numero}`, href: `/dossies/${d.id}` })),
    ...tarefas.map((t) => ({ tipo: "Tarefa" as const, titulo: t.titulo, href: `/tarefas?abrir=${encodeURIComponent(t.id)}#tarefa-${encodeURIComponent(t.id)}` })),
  ];
}
