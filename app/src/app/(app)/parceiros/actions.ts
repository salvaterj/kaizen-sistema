"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "~/server/db";
import { hojeLisboa } from "../datas/lib";
import { acessoOperacional, campo, dataValida, hrefCom } from "./lib";

type Filtros = { q: string; situacao: string };

function fim(filtros: Filtros, aviso: Record<string, string>, id?: string): never {
  if (!aviso.erro) {
    revalidatePath("/parceiros");
    revalidatePath("/");
  }
  const editor = id === undefined ? {} : id ? { editar: id } : { novo: "1" };
  redirect(hrefCom("/parceiros", { ...filtros, ...editor, ...aviso }));
}

export async function guardarParceiro(filtros: Filtros, form: FormData) {
  await acessoOperacional();
  const id = campo(form, "id");
  const nome = campo(form, "nome");
  const contacto = campo(form, "contacto");
  const tipo = campo(form, "tipo");
  const email = campo(form, "email");
  const telefone = campo(form, "telefone");
  const zona = campo(form, "zona");
  const notas = campo(form, "notas");
  const ultimo = campo(form, "ultimoContacto");
  const ultimoContacto = dataValida(ultimo);

  if (!nome || [nome, contacto, tipo, email, telefone, zona].some((valor) => valor.length > 200)
    || notas.length > 5000 || (email && !z.email().safeParse(email).success) || (ultimo && !ultimoContacto)) {
    fim(filtros, { erro: "dados" }, id);
  }

  const data = {
    nome, ultimoContacto, contacto: contacto || null, tipo: tipo || null, email: email || null,
    telefone: telefone || null, zona: zona || null, notas: notas || null,
  };
  try {
    if (id) {
      const resultado = await db.parceiro.updateMany({ where: { id }, data });
      if (!resultado.count) throw new Error("Parceiro indisponível");
    } else {
      await db.parceiro.create({ data });
    }
  } catch {
    fim(filtros, { erro: "guardar" }, id);
  }
  fim(filtros, { guardado: "1" });
}

export async function contactado(filtros: Filtros, form: FormData) {
  await acessoOperacional();
  const id = campo(form, "id");
  const resultado = await db.parceiro.updateMany({ where: { id }, data: { ultimoContacto: hojeLisboa() } });
  fim(filtros, resultado.count ? { contactado: "1" } : { erro: "guardar" });
}

export async function apagarParceiro(filtros: Filtros, form: FormData) {
  await acessoOperacional();
  const id = campo(form, "id");
  if (!id) fim(filtros, { erro: "dados" });
  try {
    await db.$transaction(async (tx) => {
      const parceiro = await tx.parceiro.findUnique({
        where: { id },
        select: { _count: { select: { oportunidades: true, clientes: true, convidados: true } } },
      });
      if (!parceiro || Object.values(parceiro._count).some((total) => total > 0)) {
        throw new Error("Parceiro indisponível ou associado");
      }
      await tx.parceiro.delete({ where: { id } });
    }, { isolationLevel: "Serializable" });
  } catch {
    fim(filtros, { erro: "associado" }, id);
  }
  fim(filtros, { apagado: "1" });
}
