"use server";

import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "~/server/db";
import { acessoDirecao, campo, dataValida, hrefCom } from "../parceiros/lib";
import { AVULSO, type FiltrosCusto } from "./filtros";

function atualizarCustos() {
  revalidatePath("/custos");
  revalidatePath("/fornecedores");
  revalidatePath("/dossies/[id]", "page");
  revalidatePath("/metas");
  revalidatePath("/");
}

function fim(filtros: FiltrosCusto, aviso: Record<string, string>, id?: string): never {
  if (!aviso.erro) atualizarCustos();
  const editor = id === undefined ? {} : id ? { editar: id } : { novo: "1" };
  redirect(hrefCom("/custos", { ...filtros, ...editor, ...aviso }));
}

export async function guardarCusto(filtros: FiltrosCusto, form: FormData) {
  await acessoDirecao();
  const id = campo(form, "id");
  const data = dataValida(campo(form, "data"));
  const eventoId = campo(form, "eventoId") || null;
  const escolha = campo(form, "fornecedorId");
  const fornecedorId = escolha && escolha !== AVULSO ? escolha : null;
  const avulso = campo(form, "fornecedorAvulso");
  const categoria = campo(form, "categoria");
  const descricao = campo(form, "descricao");
  const valor = campo(form, "valor").replace(",", ".");

  if (!data || !categoria || categoria.length > 150 || !descricao || descricao.length > 2000
    || avulso.length > 120 || /[\r\n]/.test(avulso) || (escolha === AVULSO && !avulso)
    || (fornecedorId && avulso) || !/^\d{1,8}(\.\d{1,2})?$/.test(valor) || new Prisma.Decimal(valor).lte(0)) {
    fim(filtros, { erro: "dados" }, id);
  }

  const [evento, fornecedor] = await Promise.all([
    eventoId ? db.evento.findUnique({ where: { id: eventoId }, select: { id: true } }) : true,
    fornecedorId ? db.fornecedor.findUnique({ where: { id: fornecedorId }, select: { id: true } }) : true,
  ]);
  if (!evento || !fornecedor) fim(filtros, { erro: "dados" }, id);

  const dados = {
    data, eventoId, fornecedorId, fornecedorAvulso: avulso || null,
    categoria, descricao, valor: new Prisma.Decimal(valor), pago: form.get("pago") === "on",
  };
  try {
    if (id) {
      const resultado = await db.custo.updateMany({ where: { id }, data: dados });
      if (!resultado.count) throw new Error("Lançamento indisponível");
    } else {
      await db.custo.create({ data: dados });
    }
  } catch {
    fim(filtros, { erro: "guardar" }, id);
  }
  fim(filtros, { guardado: "1" });
}

export async function apagarCusto(filtros: FiltrosCusto, form: FormData) {
  await acessoDirecao();
  const id = campo(form, "id");
  if (!id) fim(filtros, { erro: "dados" });
  const resultado = await db.custo.deleteMany({ where: { id } });
  fim(filtros, resultado.count ? { apagado: "1" } : { erro: "ausente" });
}

export async function marcarPagamento(id: string, valor: string) {
  await acessoDirecao();
  if (valor !== "true" && valor !== "false") return false;
  const resultado = await db.custo.updateMany({ where: { id }, data: { pago: valor === "true" } });
  if (!resultado.count) return false;
  atualizarCustos();
  return true;
}
