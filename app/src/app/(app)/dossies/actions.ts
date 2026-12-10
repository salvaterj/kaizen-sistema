"use server";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "~/server/db";
import { membroAtual } from "./lib";

const texto = z.string().trim().max(5000).transform(v => v || null);
const schema = z.object({
 clienteId: z.string().min(1), fase: z.enum(["PRE_DOSSIE", "CONFIRMADO", "CANCELADO"]),
 dataInicio: z.iso.date(), dataFim: z.union([z.iso.date(), z.literal("")]),
 horario: texto, hora: texto, endereco: texto, cidade: texto, codigoPostal: texto, ocasiao: texto,
 pessoas: z.union([z.literal(""), z.string().regex(/^\d{1,6}$/)]), lingua: texto, menuVendido: texto,
 restricoes: texto, meioContato: texto, chefId: texto, prospectouId: texto, equipamentos: texto, obsFnb: texto, itinerario: texto, obsOperacao: texto,
}).refine(v => !v.dataFim || v.dataFim >= v.dataInicio);
export async function guardarDossie(form: FormData) {
 const membro = await membroAtual();
 if (membro.papel === "LEITURA") throw new Error("Sem autorização.");
 const id = String(form.get("id") ?? "");
 const keys = ["clienteId", "fase", "dataInicio", "dataFim", "horario", "hora", "endereco", "cidade", "codigoPostal", "ocasiao", "pessoas", "lingua", "menuVendido", "restricoes", "meioContato", "chefId", "prospectouId", "equipamentos", "obsFnb", "itinerario", "obsOperacao"];
 const parsed = schema.safeParse(Object.fromEntries(keys.map(k => [k, String(form.get(k) ?? "")])));
 if (!parsed.success) redirect(id ? `/dossies/${encodeURIComponent(id)}?erro=dados` : "/dossies/novo?erro=dados");
 const v = parsed.data;
 const existente = id ? await db.evento.findUnique({ where: { id }, select: { clienteId: true, chefId: true, prospectouId: true } }) : null;
 if (id && !existente) redirect("/dossies");
 const cliente = await db.cliente.findFirst({ where: { id: v.clienteId, ...(existente?.clienteId === v.clienteId ? {} : { apagadoEm: null }) }, select: { id: true } });
 if (!cliente) redirect(id ? `/dossies/${encodeURIComponent(id)}?erro=cliente` : "/dossies/novo?erro=cliente");
 for (const [membroId, anterior] of [[v.chefId, existente?.chefId], [v.prospectouId, existente?.prospectouId]]) if (membroId && membroId !== anterior && !await db.membro.findFirst({ where: { id: membroId, ativo: true }, select: { id: true } })) redirect(id ? `/dossies/${encodeURIComponent(id)}?erro=dados` : "/dossies/novo?erro=dados");
 const dados = { ...v, dataInicio: new Date(`${v.dataInicio}T00:00:00Z`), dataFim: v.dataFim ? new Date(`${v.dataFim}T00:00:00Z`) : null, pessoas: v.pessoas ? Number(v.pessoas) : null };
 const evento = id ? await db.evento.update({ where: { id }, data: dados, select: { id: true } }) : await db.evento.create({ data: dados, select: { id: true } });
 revalidatePath("/dossies"); revalidatePath(`/dossies/${evento.id}`); redirect(`/dossies/${evento.id}?guardado=1`);
}
const portas = { MENU_APROVADO: "menuAprovado", GRUPO_FEITO: "grupoFeito", HORARIO_AVISADO: "horarioAvisado", BRIEFING_DADO: "briefingDado", SINAL_RECEBIDO: "sinalRecebido" } as const;
export async function marcarPortao(form: FormData) {
 const membro = await membroAtual();
 if (membro.papel === "LEITURA") throw new Error("Sem autorização.");
 const id = String(form.get("id") ?? "");
 const portao = z.enum(["MENU_APROVADO", "GRUPO_FEITO", "HORARIO_AVISADO", "BRIEFING_DADO", "SINAL_RECEBIDO"]).parse(form.get("portao"));
 const marcado = form.get("marcado") === "true";
 await db.$transaction(async tx => {
   await tx.evento.update({ where: { id }, data: { [portas[portao]]: marcado } });
   await tx.portaoRegisto.create({ data: { eventoId: id, membroId: membro.id, portao, marcado } });
 });
 revalidatePath("/dossies"); revalidatePath(`/dossies/${id}`);
}

async function eventoAutorizado(id: string, editar = false) {
 const membro = await membroAtual();
 if (editar && membro.papel === "LEITURA") throw new Error("Sem autorização.");
 const { acessoEvento } = await import("./lib");
 const evento = await db.evento.findFirst({ where: { id, ...acessoEvento(membro) }, select: { id: true } });
 if (!evento) throw new Error("Sem autorização.");
 return membro;
}
const dinheiro = z.string().regex(/^(?:\d{1,8}(?:[.,]\d{1,2})?)?$/).transform(v => v ? v.replace(",", ".") : null);
const dia = z.union([z.iso.date(), z.literal("")]).transform(v => v ? new Date(`${v}T00:00:00Z`) : null);
export async function guardarComercial(form: FormData) {
 const id = String(form.get("id") ?? ""); await eventoAutorizado(id, true);
 const schema = z.object({ valorVendido: dinheiro, travelFee: dinheiro, valorSinal: dinheiro, taxaIva: z.string().regex(/^\d{1,3}(?:[.,]\d{1,2})?$/).transform(v => v.replace(",", ".")).refine(v => Number(v) <= 100), dataSinal: dia, dataPagoFinal: dia });
 const parsed = schema.safeParse(Object.fromEntries(["valorVendido", "travelFee", "valorSinal", "taxaIva", "dataSinal", "dataPagoFinal"].map(k => [k, String(form.get(k) ?? "")])));
 if (!parsed.success) redirect(`/dossies/${encodeURIComponent(id)}?erro=dados`);
 await db.evento.update({ where: { id }, data: { ...parsed.data, comFatura: form.get("comFatura") === "on", pagoFinal: form.get("pagoFinal") === "on" } });
 revalidatePath(`/dossies/${id}`); revalidatePath("/dossies"); redirect(`/dossies/${encodeURIComponent(id)}?guardado=1`);
}
export async function guardarPosEvento(form: FormData) {
 const id = String(form.get("id") ?? ""); await eventoAutorizado(id, true);
 const schema = z.object({ satisfacao: z.enum(["", "1", "2", "3", "4", "5"]), feedback: texto, correuBem: texto, melhorar: texto, notasProximo: texto });
 const parsed = schema.safeParse(Object.fromEntries(["satisfacao", "feedback", "correuBem", "melhorar", "notasProximo"].map(k => [k, String(form.get(k) ?? "")])));
 if (!parsed.success) redirect(`/dossies/${encodeURIComponent(id)}?erro=dados`);
 const v = parsed.data;
 const reclamacao = form.get("reclamacao") === "on";
 await db.$transaction(async (tx) => {
   await tx.$executeRaw`SELECT pg_advisory_xact_lock(21892028, hashtext(${id}))`;
   const anterior = await tx.evento.findUnique({ where: { id }, select: { reclamacao: true, clienteId: true } });
   if (!anterior) throw new Error("Dossiê não encontrado.");
   await tx.evento.update({ where: { id }, data: { ...v, satisfacao: v.satisfacao ? Number(v.satisfacao) : null, reclamacao, posServicoFeito: form.get("posServicoFeito") === "on" } });
   if (reclamacao && !anterior.reclamacao) {
     const hoje = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Lisbon" }).format(new Date());
     await tx.ocorrencia.create({ data: {
       data: new Date(`${hoje}T00:00:00Z`), eventoId: id, clienteId: anterior.clienteId,
       tipo: "Reclamação", descricao: v.feedback || "Reclamação registada no pós-evento.",
     } });
   }
 }, { timeout: 30000, maxWait: 10000 });
 revalidatePath(`/dossies/${id}`); redirect(`/dossies/${encodeURIComponent(id)}?guardado=1`);
}
export async function abrirComentarios(form: FormData) {
 const id = String(form.get("id") ?? ""); const membro = await eventoAutorizado(id);
 await db.mencao.updateMany({ where: { membroId: membro.id, lidaEm: null, comentario: { eventoId: id } }, data: { lidaEm: new Date() } });
 revalidatePath("/"); redirect(`/dossies/${encodeURIComponent(id)}?comentarios=1#comentarios`);
}
export async function comentar(form: FormData) {
 const id = String(form.get("id") ?? ""); const membro = await eventoAutorizado(id, true);
 const textoComentario = z.string().trim().min(1).max(5000).parse(form.get("texto"));
 const nomes = [...textoComentario.matchAll(/@([\p{L}\p{M}]+)/gu)].map(m => m[1]!.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase());
 const membros = nomes.length ? await db.membro.findMany({ where: { ativo: true, id: { not: membro.id }, OR: [{ papel: { not: "LEITURA" } }, { eventosChef: { some: { id } } }, { escalasCozinha: { some: { eventoId: id } } }, { escalasSala: { some: { eventoId: id } } }] }, select: { id: true, nome: true } }) : [];
 const mencionados = membros.filter(m => nomes.includes(m.nome.trim().split(/\s+/)[0]!.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase()));
 await db.comentario.create({ data: { eventoId: id, autorId: membro.id, texto: textoComentario, mencoes: { create: mencionados.map(m => ({ membroId: m.id })) } } });
 revalidatePath(`/dossies/${id}`); redirect(`/dossies/${encodeURIComponent(id)}?comentarios=1#comentarios`);
}
export async function criarTarefa(form: FormData) {
 const id = String(form.get("id") ?? ""); const membro = await eventoAutorizado(id, true);
 const schema = z.object({ titulo: z.string().trim().min(1).max(200), responsavelId: z.string().min(1), vencimento: dia });
 const parsed = schema.safeParse(Object.fromEntries(["titulo", "responsavelId", "vencimento"].map(k => [k, String(form.get(k) ?? "")])));
 if (!parsed.success || !await db.membro.findFirst({ where: { id: parsed.success ? parsed.data.responsavelId : "", ativo: true }, select: { id: true } })) redirect(`/dossies/${encodeURIComponent(id)}?erro=dados`);
 await db.tarefa.create({ data: { ...parsed.data, eventoId: id, criadoPorId: membro.id } });
 revalidatePath("/tarefas"); revalidatePath(`/dossies/${id}`); redirect(`/dossies/${encodeURIComponent(id)}#tarefas`);
}
export async function marcarTarefa(form: FormData) {
 const id = String(form.get("id") ?? ""); await eventoAutorizado(id, true);
 const feito = form.get("feito") === "true";
 await db.tarefa.updateMany({ where: { id: String(form.get("tarefaId") ?? ""), eventoId: id }, data: { feito, feitoEm: feito ? new Date() : null } });
 revalidatePath("/tarefas"); revalidatePath(`/dossies/${id}`);
}
