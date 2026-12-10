"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { auth } from "~/server/auth";
import { db } from "~/server/db";

async function utilizador() {
  const session = await auth();
  if (!session?.user.membroId) redirect("/entrar");
  const membro = await db.membro.findUnique({ where: { id: session.user.membroId }, select: { id: true, ativo: true, papel: true } });
  if (!membro?.ativo) redirect("/entrar");
  if (membro.papel === "LEITURA") redirect("/tarefas?erro=acesso");
  return membro;
}
const schema = z.object({
  titulo: z.string().trim().min(1).max(200), responsavelId: z.string().min(1),
  vencimento: z.string().refine(v => !v || (/^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v)) && new Date(v).toISOString().slice(0, 10) === v)),
  eventoId: z.string(), clienteId: z.string(), notas: z.string().trim().max(5000),
});
const valor = (f: FormData, k: string) => String(f.get(k) ?? "");
function terminar(erro?: string): never { revalidatePath("/tarefas"); redirect(erro ? `/tarefas?erro=${erro}` : "/tarefas?guardado=1"); }

export async function guardarTarefa(f: FormData) {
  const membro = await utilizador();
  const id = valor(f, "id"), parentId = valor(f, "parentId");
  const parsed = schema.safeParse(Object.fromEntries(["titulo", "responsavelId", "vencimento", "eventoId", "clienteId", "notas"].map(k => [k, valor(f, k)])));
  if (!parsed.success) terminar("dados");
  const d = parsed.data;
  const [responsavel, existente, parent, evento, cliente] = await Promise.all([
    db.membro.findFirst({ where: { id: d.responsavelId, ativo: true }, select: { id: true } }),
    id ? db.tarefa.findUnique({ where: { id }, select: { id: true } }) : null,
    parentId && !id ? db.tarefa.findUnique({ where: { id: parentId }, select: { parentId: true, feito: true } }) : null,
    d.eventoId ? db.evento.findUnique({ where: { id: d.eventoId }, select: { id: true } }) : null,
    d.clienteId ? db.cliente.findUnique({ where: { id: d.clienteId }, select: { id: true } }) : null,
  ]);
  if (!responsavel || (id && !existente) || (parentId && !id && (!parent || parent.parentId || parent.feito)) || (d.eventoId && !evento) || (d.clienteId && !cliente)) terminar("dados");
  const data = { titulo: d.titulo, responsavelId: d.responsavelId, vencimento: d.vencimento ? new Date(`${d.vencimento}T00:00:00.000Z`) : null, eventoId: d.eventoId || null, clienteId: d.clienteId || null, notas: d.notas || null };
  if (id) await db.tarefa.update({ where: { id }, data });
  else await db.tarefa.create({ data: { ...data, criadoPorId: membro.id, parentId: parentId || null } });
  terminar();
}

export async function concluirTarefa(f: FormData) {
  await utilizador();
  const id = valor(f, "id"), feito = valor(f, "feito") === "1";
  await db.tarefa.updateMany({ where: { id }, data: { feito, feitoEm: feito ? new Date() : null } });
  terminar();
}

export async function apagarTarefa(f: FormData) {
  await utilizador();
  const id = valor(f, "id");
  let apagada = false;
  try {
    const result = await db.tarefa.deleteMany({ where: { id, subtarefas: { none: {} } } });
    apagada = result.count > 0;
  } catch { /* Uma subtarefa pode ter sido criada em simultâneo. */ }
  terminar(apagada ? undefined : "subtarefas");
}
