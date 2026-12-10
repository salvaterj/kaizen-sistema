"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "~/server/db";
import { acessoOperacional, campo, hrefCom } from "../parceiros/lib";

type Filtros = { q: string; categoria: string };

function fim(filtros: Filtros, aviso: Record<string, string>, id?: string): never {
  if (!aviso.erro) {
    revalidatePath("/fornecedores");
    revalidatePath("/custos");
  }
  const editor = id === undefined ? {} : id ? { editar: id } : { novo: "1" };
  redirect(hrefCom("/fornecedores", { ...filtros, ...editor, ...aviso }));
}

export async function guardarFornecedor(filtros: Filtros, form: FormData) {
  await acessoOperacional();
  const id = campo(form, "id");
  const nome = campo(form, "nome");
  const categoria = campo(form, "categoria");
  const contacto = campo(form, "contacto");
  const telefone = campo(form, "telefone");
  const email = campo(form, "email");
  const notas = campo(form, "notas");

  if (!nome || nome.length > 200 || categoria.length > 150 || contacto.length > 200
    || telefone.length > 100 || email.length > 254 || (email && !z.email().safeParse(email).success) || notas.length > 5000) {
    fim(filtros, { erro: "dados" }, id);
  }
  const data = {
    nome, categoria: categoria || null, contacto: contacto || null,
    telefone: telefone || null, email: email || null, notas: notas || null,
  };
  try {
    if (id) {
      const resultado = await db.fornecedor.updateMany({ where: { id }, data });
      if (!resultado.count) throw new Error("Fornecedor indisponível");
    } else {
      await db.fornecedor.create({ data });
    }
  } catch {
    fim(filtros, { erro: "dados" }, id);
  }
  fim(filtros, { guardado: "1" });
}

export async function apagarFornecedor(filtros: Filtros, form: FormData) {
  await acessoOperacional();
  const id = campo(form, "id");
  if (!id) fim(filtros, { erro: "dados" });
  try {
    const resultado = await db.$transaction(async (tx) => tx.fornecedor.deleteMany({
      where: { id, eventos: { none: {} }, custos: { none: {} } },
    }), { isolationLevel: "Serializable" });
    if (!resultado.count) throw new Error("Fornecedor indisponível ou associado");
  } catch {
    fim(filtros, { erro: "vinculos" }, id);
  }
  fim(filtros, { apagado: "1" });
}
