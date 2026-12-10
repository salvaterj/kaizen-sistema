"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { auditarClientes, escreverCliente, lerData } from "../clientes/dados";
import { acessoDatas, filtroData, hojeLisboa } from "./lib";
import { proximaData } from "./recorrencia";

type Contexto = { cliente?: string; filtro?: string };

function destino(contexto: Contexto) {
  if (contexto.cliente) return `/clientes/${encodeURIComponent(contexto.cliente)}`;
  const filtro = filtroData(contexto.filtro).chave;
  return filtro === "todas" ? "/datas" : `/datas?filtro=${filtro}`;
}

function comParametro(url: string, parametro: string) {
  return `${url}${url.includes("?") ? "&" : "?"}${parametro}`;
}

function concluir(contexto: Contexto, ids: string[]): never {
  revalidatePath("/");
  revalidatePath("/datas");
  for (const id of ids) revalidatePath(`/clientes/${id}`);
  redirect(comParametro(destino(contexto), "guardado=data"));
}

const campo = (form: FormData, chave: string) => String(form.get(chave) ?? "").trim();

export async function guardarData(id: string | null, contexto: Contexto, form: FormData) {
  const membro = await acessoDatas();
  const clienteId = campo(form, "clienteId");
  const nome = campo(form, "nome");
  const deQuem = campo(form, "deQuem");
  const ideia = campo(form, "ideia");
  const data = lerData(campo(form, "data"));
  const params = new URLSearchParams({
    erro: "dados",
    ...(id ? { editar: id } : { novo: "1" }),
    ...(contexto.cliente ? { cliente: contexto.cliente } : {}),
    ...(contexto.filtro ? { filtro: filtroData(contexto.filtro).chave } : {}),
  });
  const voltar = `/datas?${params}`;
  if (!clienteId || !nome || nome.length > 200 || !deQuem || deQuem.length > 200 || ideia.length > 5000 || !data) {
    redirect(voltar);
  }

  let ids: string[];
  try {
    ids = await escreverCliente(membro.id, async (tx) => {
      await tx.cliente.findUniqueOrThrow({ where: { id: clienteId, apagadoEm: null }, select: { id: true } });
      const dados = { clienteId, nome, deQuem, data, ideia: ideia || null };
      if (id) {
        const anterior = await tx.dataEspecial.findUniqueOrThrow({
          where: { id, cliente: { apagadoEm: null } },
          select: { clienteId: true, data: true },
        });
        const mudou = anterior.clienteId !== clienteId || anterior.data.getTime() !== data.getTime();
        await tx.dataEspecial.update({
          where: { id },
          data: { ...dados, ...(mudou ? { feitoAno: null } : {}) },
        });
        const afetados = [clienteId, anterior.clienteId];
        await auditarClientes(membro.id, afetados, "EDITAR", "datas", tx);
        return afetados;
      }
      await tx.dataEspecial.create({ data: dados });
      await auditarClientes(membro.id, [clienteId], "EDITAR", "datas", tx);
      return [clienteId];
    });
  } catch {
    params.set("erro", "guardar");
    redirect(`/datas?${params}`);
  }

  concluir(contexto, ids);
}

export async function apagarData(id: string, contexto: Contexto, form: FormData) {
  const membro = await acessoDatas();
  if (form.get("confirmar") !== "on") redirect(comParametro(destino(contexto), "erro=data"));

  let clienteId: string;
  try {
    clienteId = await escreverCliente(membro.id, async (tx) => {
      const item = await tx.dataEspecial.delete({
        where: { id, cliente: { apagadoEm: null } },
        select: { clienteId: true },
      });
      await auditarClientes(membro.id, [item.clienteId], "APAGAR", "datas", tx);
      return item.clienteId;
    });
  } catch {
    redirect(comParametro(destino(contexto), "erro=data"));
  }

  concluir(contexto, [clienteId]);
}

export async function marcarData(
  referencia: { tipo: "data" | "aniversario"; id: string; clienteId: string; original: number; ano: number },
  feito: boolean,
  contexto: Contexto,
) {
  const membro = await acessoDatas();
  const hoje = hojeLisboa();
  const { tipo, id, ano } = referencia;

  let clienteId: string;
  try {
    clienteId = await escreverCliente(membro.id, async (tx) => {
      const aniversario = tipo === "aniversario";
      const item = aniversario
        ? await tx.cliente.findUniqueOrThrow({
          where: { id, apagadoEm: null },
          select: { id: true, aniversario: true, anivFeitoAno: true },
        }).then((cliente) => ({ clienteId: cliente.id, data: cliente.aniversario, feitoAno: cliente.anivFeitoAno }))
        : await tx.dataEspecial.findUniqueOrThrow({
          where: { id, cliente: { apagadoEm: null } },
          select: { clienteId: true, data: true, feitoAno: true },
        });
      if (!item.data || item.clienteId !== referencia.clienteId || item.data.getTime() !== referencia.original
        || proximaData(item.data, hoje).getUTCFullYear() !== ano) {
        throw new Error("Ocorrência alterada.");
      }
      if ((item.feitoAno === ano) !== feito) {
        if (aniversario) await tx.cliente.update({ where: { id }, data: { anivFeitoAno: feito ? ano : null } });
        else await tx.dataEspecial.update({ where: { id }, data: { feitoAno: feito ? ano : null } });
        await auditarClientes(membro.id, [item.clienteId], "EDITAR", aniversario ? "aniversário" : "datas", tx);
      }
      return item.clienteId;
    });
  } catch {
    redirect(comParametro(destino(contexto), "erro=data"));
  }

  concluir(contexto, [clienteId]);
}
