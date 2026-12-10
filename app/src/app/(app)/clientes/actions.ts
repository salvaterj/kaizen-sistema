"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { acesso, auditarClientes, escreverCliente, lerData } from "./dados";
import { campos, type OrigemNovoCliente } from "./campos";

function atualizarEcras(id: string) {
  revalidatePath("/");
  revalidatePath("/clientes");
  revalidatePath(`/clientes/${id}`);
  revalidatePath("/datas");
}

export async function guardarCliente(id: string | null, origem: OrigemNovoCliente | undefined, form: FormData) {
  const membro = await acesso(true);
  const destino = id ? `/clientes/${encodeURIComponent(id)}/editar` : "/clientes/novo";
  const falhar = (erro: string): never => {
    const params = new URLSearchParams({ erro });
    if (!id && origem?.oportunidade) params.set("oportunidade", origem.oportunidade);
    if (!id && origem?.nome) params.set("nome", origem.nome);
    redirect(`${destino}?${params}`);
  };
  const codigo = String(form.get("codigo") ?? "").trim();
  const nome = String(form.get("nome") ?? "").trim();
  if (!nome || nome.length > 5000 || (!id && codigo && !/^[a-zA-Z0-9-]{1,50}$/.test(codigo))) falhar("dados");

  const dados: Omit<Prisma.ClienteUncheckedCreateInput, "codigo"> = { nome };
  for (const [chave, , tipo] of campos) {
    if (chave === "nome") continue;
    if (tipo === "checkbox") {
      dados[chave] = form.get(chave) === "on";
      continue;
    }
    const valor = String(form.get(chave) ?? "").trim();
    if (valor.length > 5000) falhar("dados");
    if (chave === "email" && valor && !z.email().safeParse(valor).success) falhar("dados");
    if (tipo === "date") {
      const data = valor ? lerData(valor) : null;
      if (valor && !data) falhar("dados");
      dados[chave] = data;
    } else {
      dados[chave] = valor || null;
    }
  }

  let clienteId: string | null;
  try {
    clienteId = await escreverCliente(membro.id, async (tx) => {
      const anterior = id ? await tx.cliente.findUniqueOrThrow({ where: { id, apagadoEm: null } }) : null;

      if (dados.responsavelId && dados.responsavelId !== anterior?.responsavelId) {
        const responsavel = await tx.membro.findUnique({
          where: { id: String(dados.responsavelId), ativo: true },
          select: { id: true },
        });
        if (!responsavel) return null;
      }
      dados.rgpdData = dados.rgpd ? (anterior?.rgpd ? anterior.rgpdData : new Date()) : null;
      if (anterior) {
        const aniversario = dados.aniversario instanceof Date ? dados.aniversario : null;
        const mudouAniversario = anterior.aniversario?.getTime() !== aniversario?.getTime();
        await tx.cliente.update({
          where: { id: anterior.id },
          data: { ...dados, ...(mudouAniversario ? { anivFeitoAno: null } : {}) },
        });
        await auditarClientes(membro.id, [anterior.id], "EDITAR", "perfil", tx);
        return anterior.id;
      }

      // Mantém a sequência dos códigos automáticos quando há criações simultâneas.
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(21892027)`;
      const existentes = codigo ? [] : await tx.cliente.findMany({ select: { codigo: true } });
      const maior = existentes.reduce((n, c) => Math.max(n, Number(/^K-(\d+)$/.exec(c.codigo)?.[1] ?? 0)), 0);
      const cliente = await tx.cliente.create({
        data: {
          ...dados,
          codigo: codigo || `K-${String(maior + 1).padStart(4, "0")}`,
        },
        select: { id: true },
      });
      if (origem?.oportunidade) {
        await tx.oportunidade.update({
          where: { id: origem.oportunidade, clienteId: null, AND: { eventoId: null } },
          data: { clienteId: cliente.id },
          select: { id: true },
        });
      }
      await auditarClientes(membro.id, [cliente.id], "CRIAR", "perfil", tx);
      return cliente.id;
    }, id ? undefined : Prisma.TransactionIsolationLevel.ReadCommitted);
  } catch (erro) {
    if (erro instanceof Prisma.PrismaClientKnownRequestError) {
      if (erro.code === "P2002") return falhar("codigo");
      if (erro.code === "P2025" && !id && origem?.oportunidade) return falhar("oportunidade");
    }
    return falhar("guardar");
  }

  if (!clienteId) return falhar("dados");
  atualizarEcras(clienteId);
  if (!id && origem?.oportunidade) {
    revalidatePath("/pipeline");
    redirect(`/clientes/${clienteId}?guardado=associado`);
  }
  redirect(`/clientes/${clienteId}?guardado=perfil`);
}

export async function apagarCliente(id: string, form: FormData) {
  const membro = await acesso(true);
  const perfil = `/clientes/${encodeURIComponent(id)}/editar`;
  if (membro.papel !== "DIRECAO" || form.get("confirmar") !== "on") redirect(`${perfil}?erro=apagar`);
  const anonimizar = form.get("anonimizar") === "on";

  try {
    await escreverCliente(membro.id, async (tx, papel) => {
      if (papel !== "DIRECAO") throw new Error("Acesso recusado.");
      await tx.cliente.update({
        where: { id, apagadoEm: null },
        data: {
          apagadoEm: new Date(),
          ...(anonimizar ? {
            nome: "Cliente anonimizado",
            crmId: null,
            empresaFamilia: null,
            nivel: null,
            idioma: null,
            cidadePais: null,
            telemovel: null,
            email: null,
            contactoPA: null,
            morada: null,
            rgpd: false,
            rgpdData: null,
            nda: false,
            origem: null,
            recomendadoPor: null,
            parceiroOrigemId: null,
            responsavelId: null,
            trabalho: null,
            hobbies: null,
            infoPessoal: null,
            familia: null,
            aniversario: null,
            anivFeitoAno: null,
            prefGastronomia: null,
            alergias: null,
            prefVinhos: null,
            prefAmbiente: null,
            proximoContacto: null,
            acaoPrevista: null,
            notas: null,
          } : {}),
        },
      });
      if (anonimizar) {
        await tx.dataEspecial.deleteMany({ where: { clienteId: id } });
        await tx.mimo.deleteMany({ where: { clienteId: id } });
      }
      await auditarClientes(membro.id, [id], "APAGAR", anonimizar ? "anonimização" : "arquivo", tx);
    });
  } catch {
    redirect(`${perfil}?erro=apagar`);
  }

  atualizarEcras(id);
  redirect(anonimizar ? "/clientes?apagado=perfil" : "/clientes?apagado=arquivo");
}

export async function guardarMimo(id: string, form: FormData) {
  const membro = await acesso(true);
  const ficha = `/clientes/${encodeURIComponent(id)}`;
  const data = lerData(String(form.get("data") ?? ""));
  const oque = String(form.get("oque") ?? "").trim();
  const ocasiao = String(form.get("ocasiao") ?? "").trim();
  const custo = String(form.get("custo") ?? "").trim().replace(",", ".");
  if (!data || !oque || oque.length > 200 || ocasiao.length > 200 || (custo && !/^\d{1,8}(\.\d{1,2})?$/.test(custo))) {
    redirect(`${ficha}/mimos/novo?erro=dados`);
  }
  try {
    await escreverCliente(membro.id, async (tx, papel) => {
      if (custo && papel !== "DIRECAO") throw new Error("Acesso recusado.");
      await tx.cliente.findUniqueOrThrow({ where: { id, apagadoEm: null }, select: { id: true } });
      await tx.mimo.create({
        data: { clienteId: id, data, oque, ocasiao: ocasiao || null, custo: custo ? new Prisma.Decimal(custo) : null },
      });
      await auditarClientes(membro.id, [id], "EDITAR", "mimos", tx);
    });
  } catch {
    redirect(`${ficha}/mimos/novo?erro=guardar`);
  }

  revalidatePath(ficha);
  redirect(`${ficha}?guardado=mimo`);
}
