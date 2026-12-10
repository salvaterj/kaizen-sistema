"use server";

import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "~/server/db";
import { diaUtc } from "../calendario/datas";
import { membroAtual } from "../dossies/lib";
import { tarefasVisiveis, urlTarefas, type ContextoTarefas } from "./lib";

async function utilizador() {
  const membro = await membroAtual();
  if (membro.papel === "LEITURA") redirect("/tarefas?erro=acesso");
  return membro;
}

const schema = z.object({
  titulo: z.string().trim().min(1).max(200),
  responsavelId: z.string().min(1),
  vencimento: z.union([z.iso.date(), z.literal("")]),
  eventoId: z.string(),
  clienteId: z.string(),
  notas: z.string().trim().max(5000),
});

const valor = (form: FormData, chave: string) => String(form.get(chave) ?? "");

function terminar(contexto: ContextoTarefas, erro?: string): never {
  if (!erro) {
    for (const caminho of ["/tarefas", "/calendario", "/", "/dossies/[id]"]) {
      revalidatePath(caminho, caminho.includes("[id]") ? "page" : undefined);
    }
  }
  redirect(urlTarefas({ ...contexto, ...(erro ? { erro } : { abrir: undefined, guardado: "1" }) }));
}

export async function guardarTarefa(contexto: ContextoTarefas, form: FormData) {
  const membro = await utilizador();
  const visiveis = tarefasVisiveis(membro);
  const id = valor(form, "id");
  const parentId = valor(form, "parentId");
  const origem = { ...contexto, ...(id ? { abrir: id } : parentId ? { subtarefa: parentId } : { nova: "1" }) };
  const chaves = ["titulo", "responsavelId", "vencimento", "eventoId", "clienteId", "notas"];
  const parsed = schema.safeParse(Object.fromEntries(chaves.map((chave) => [chave, valor(form, chave)])));
  if (!parsed.success || (id && parentId)) terminar(origem, "dados");

  const dados = parsed.data;
  const existente = id ? await db.tarefa.findFirst({ where: { id, ...visiveis } }) : null;
  if (id && !existente) terminar(contexto, "acesso");

  const [responsavel, parent, evento, cliente] = await Promise.all([
    db.membro.findFirst({
      where: { id: dados.responsavelId, ...(dados.responsavelId === existente?.responsavelId ? {} : { ativo: true }) },
      select: { id: true },
    }),
    parentId ? db.tarefa.findFirst({
      where: { id: parentId, parentId: null, feito: false, ...visiveis },
      select: { id: true },
    }) : null,
    dados.eventoId ? db.evento.findUnique({
      where: { id: dados.eventoId },
      select: { clienteId: true },
    }) : null,
    dados.clienteId ? db.cliente.findFirst({
      where: { id: dados.clienteId, ...(dados.clienteId === existente?.clienteId ? {} : { apagadoEm: null }) },
      select: { id: true },
    }) : null,
  ]);

  const ligacaoInvalida = evento && dados.clienteId && evento.clienteId !== dados.clienteId &&
    (dados.eventoId !== existente?.eventoId || dados.clienteId !== existente.clienteId);
  if (!responsavel || (parentId && !parent) || (dados.eventoId && !evento) || (dados.clienteId && !cliente) || ligacaoInvalida) {
    terminar(origem, "dados");
  }

  const data = {
    titulo: dados.titulo,
    responsavelId: dados.responsavelId,
    vencimento: dados.vencimento ? diaUtc(dados.vencimento) : null,
    eventoId: dados.eventoId || null,
    clienteId: dados.clienteId || null,
    notas: dados.notas || null,
  };

  if (id) {
    const alteradas = await db.tarefa.updateMany({ where: { id, ...visiveis }, data });
    if (!alteradas.count) terminar(contexto, "acesso");
  } else {
    const criada = await db.$transaction(async (tx) => {
      if (parentId) {
        // Mantém a tarefa principal aberta e bloqueada até a subtarefa ser criada.
        const principal = await tx.tarefa.updateMany({
          where: { id: parentId, parentId: null, feito: false, ...visiveis },
          data: { feito: false },
        });
        if (!principal.count) return false;
      }
      await tx.tarefa.create({ data: { ...data, criadoPorId: membro.id, parentId: parentId || null } });
      return true;
    });
    if (!criada) terminar(contexto, "dados");
  }
  terminar(contexto);
}

export async function concluirTarefa(contexto: ContextoTarefas, form: FormData) {
  const membro = await utilizador();
  const id = valor(form, "id");
  const pedido = valor(form, "feito");
  if (pedido !== "0" && pedido !== "1") terminar(contexto, "dados");
  const feito = pedido === "1";
  const where = { id, ...tarefasVisiveis(membro) };
  const alteradas = await db.tarefa.updateMany({
    where: { ...where, feito: !feito },
    data: { feito, feitoEm: feito ? new Date() : null },
  });
  if (!alteradas.count && !await db.tarefa.findFirst({ where, select: { id: true } })) {
    terminar(contexto, "acesso");
  }
  terminar(contexto);
}

export async function apagarTarefa(contexto: ContextoTarefas & { abrir?: string }, form: FormData) {
  const membro = await utilizador();
  const where = { id: valor(form, "id"), ...tarefasVisiveis(membro) };
  try {
    const apagadas = await db.tarefa.deleteMany({ where: { ...where, subtarefas: { none: {} } } });
    if (apagadas.count === 0) {
      const existente = await db.tarefa.findFirst({ where, select: { id: true } });
      terminar(contexto, existente ? "subtarefas" : "acesso");
    }
  } catch (error) {
    if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== "P2003") throw error;
    terminar(contexto, "subtarefas");
  }
  terminar(contexto);
}
