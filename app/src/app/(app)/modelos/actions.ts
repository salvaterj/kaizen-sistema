"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { auth } from "~/server/auth";
import { ETAPAS_ABERTAS } from "~/server/calc/pipeline";
import { db } from "~/server/db";
import { hojeLisboa, proximaData } from "../datas/lib";
import type { Destinatario } from "./mensagem";

const dataPt = new Intl.DateTimeFormat("pt-PT", {
  day: "2-digit", month: "short", year: "numeric", timeZone: "UTC",
});

async function autorizar() {
  const session = await auth();
  const membro = session?.user.membroId ? await db.membro.findUnique({
    where: { id: session.user.membroId },
    select: { id: true, ativo: true, papel: true },
  }) : null;
  if (!membro?.ativo) redirect("/entrar");
  if (membro.papel === "LEITURA") redirect("/tarefas");
  return membro.id;
}

export async function guardarModelo(form: FormData) {
  await autorizar();
  const id = String(form.get("id") ?? "");
  const titulo = String(form.get("titulo") ?? "").trim();
  const texto = String(form.get("texto") ?? "").trim();
  if (!titulo || titulo.length > 200 || !texto || texto.length > 10000 || id.length > 100) {
    redirect("/modelos?erro=dados");
  }
  if (id) {
    const { count } = await db.modeloMensagem.updateMany({ where: { id }, data: { titulo, texto } });
    if (!count) redirect("/modelos?erro=ausente");
  } else {
    await db.modeloMensagem.create({ data: { titulo, texto } });
  }
  revalidatePath("/modelos");
  revalidatePath("/modelos/escrever");
  redirect("/modelos?guardado=1");
}

export async function apagarModelo(form: FormData) {
  await autorizar();
  const id = String(form.get("id") ?? "");
  if (!id || id.length > 100) redirect("/modelos?erro=dados");
  await db.modeloMensagem.deleteMany({ where: { id } });
  revalidatePath("/modelos");
  revalidatePath("/modelos/escrever");
  redirect("/modelos?guardado=1");
}

function rotuloEvento(ocasiao: string | null | undefined, data: Date | null | undefined) {
  return [ocasiao?.toLocaleLowerCase("pt-PT"), data ? dataPt.format(data) : ""].filter(Boolean).join(" de ");
}

export async function obterDestinatario(chave: string): Promise<Destinatario | null> {
  const membroId = await autorizar();
  const partes = typeof chave === "string" && /^(cliente|parceiro|lead):([^:]{1,100})$/.exec(chave);
  if (!partes) return null;
  const [, tipo, id] = partes;
  if (!id) return null;

  if (tipo === "parceiro") {
    const parceiro = await db.parceiro.findUnique({
      where: { id },
      select: { nome: true, contacto: true, telefone: true, email: true },
    });
    if (!parceiro) return null;
    return {
      chave,
      nome: parceiro.nome,
      contacto: parceiro.contacto && !/equipa/i.test(parceiro.contacto) ? parceiro.contacto : undefined,
      telefone: parceiro.telefone ?? undefined,
      email: parceiro.email ?? undefined,
    };
  }

  const hoje = hojeLisboa();
  return db.$transaction(async (tx) => {
    const lead = tipo === "lead" ? await tx.oportunidade.findUnique({
      where: { id },
      select: { clienteId: true, nomeLead: true, tipoEvento: true, dataEvento: true },
    }) : null;
    if (tipo === "lead" && !lead) return null;
    const clienteId = lead ? lead.clienteId : id;
    if (!clienteId) {
      return lead?.nomeLead ? {
        chave,
        nome: lead.nomeLead,
        evento: rotuloEvento(lead.tipoEvento, lead.dataEvento),
      } : null;
    }

    const cliente = await tx.cliente.findFirst({
      where: { id: clienteId, apagadoEm: null },
      select: {
        nome: true,
        email: true,
        telemovel: true,
        prefGastronomia: true,
        oportunidades: {
          where: { etapa: { in: [...ETAPAS_ABERTAS] } },
          orderBy: [{ entrada: "desc" }, { numero: "desc" }],
          take: 1,
          select: { tipoEvento: true, dataEvento: true },
        },
        datas: {
          orderBy: { id: "asc" },
          select: { nome: true, deQuem: true, data: true },
        },
      },
    });
    if (!cliente) return null;

    const especial = cliente.datas
      .map((data) => ({ ...data, proxima: proximaData(data.data, hoje) }))
      .sort((a, b) => a.proxima.getTime() - b.proxima.getTime())[0];
    const oportunidade = lead ?? cliente.oportunidades[0];
    await tx.registoAuditoria.create({
      data: { membroId, acao: "VER", entidade: "Cliente", entidadeId: clienteId },
    });
    return {
      chave,
      nome: cliente.nome,
      contacto: cliente.nome.replace(/^EXEMPLO\s*–\s*/, ""),
      preferencia: cliente.prefGastronomia?.split(/[,;\n]/)[0]?.trim().toLocaleLowerCase("pt-PT"),
      evento: rotuloEvento(oportunidade?.tipoEvento, oportunidade?.dataEvento),
      dataEspecial: especial ? `${/Filho|Cônjuge|Pessoal/.test(especial.deQuem) ? "de" : "da"} ${especial.nome}` : undefined,
      telefone: cliente.telemovel ?? undefined,
      email: cliente.email ?? undefined,
    };
  });
}
