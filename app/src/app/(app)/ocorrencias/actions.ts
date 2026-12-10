"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "~/server/db";
import { acessoOperacional, dataValida } from "../parceiros/lib";

export async function guardarOcorrencia(form: FormData) {
  await acessoOperacional();
  const get = (k: string) => String(form.get(k) ?? "").trim();
  const id = get("id"), data = get("data"), clienteId = get("clienteId"), eventoId = get("eventoId"), tipo = get("tipo"), descricao = get("descricao"), gravidade = get("gravidade"), acao = get("acao"), estado = get("estado"), resolucao = get("dataResolucao"), licao = get("licao");
  const inicio = dataValida(data), fim = resolucao ? dataValida(resolucao) : null;
  if (!inicio || !tipo || !descricao || !["Aberta", "Em curso", "Resolvida"].includes(estado) || [tipo, gravidade].some(v => v.length > 200) || [descricao, acao, licao].some(v => v.length > 5000) || (resolucao && !fim) || (fim && (fim < inicio || estado !== "Resolvida"))) redirect("/ocorrencias?erro=dados");
  const [cliente, evento] = await Promise.all([
    clienteId ? db.cliente.findFirst({ where: { id: clienteId, apagadoEm: null }, select: { id: true } }) : null,
    eventoId ? db.evento.findUnique({ where: { id: eventoId }, select: { clienteId: true } }) : null,
  ]);
  if ((clienteId && !cliente) || (eventoId && !evento) || (clienteId && evento && evento.clienteId !== clienteId)) redirect("/ocorrencias?erro=ligacao");
  const hoje = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Lisbon", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  const dataResolucao = estado === "Resolvida" ? fim ?? dataValida(hoje) : null;
  if (dataResolucao && dataResolucao < inicio) redirect("/ocorrencias?erro=dados");
  const dados = { data: inicio, clienteId: clienteId || null, eventoId: eventoId || null, tipo, descricao, gravidade: gravidade || null, acao: acao || null, estado, dataResolucao, licao: licao || null };
  try {
    if (id) { const r = await db.ocorrencia.updateMany({ where: { id }, data: dados }); if (!r.count) throw new Error("ausente"); }
    else await db.ocorrencia.create({ data: dados });
  } catch { redirect("/ocorrencias?erro=guardar"); }
  revalidatePath("/ocorrencias"); revalidatePath("/"); redirect("/ocorrencias?guardado=1");
}
export async function apagarOcorrencia(form: FormData) {
  await acessoOperacional();
  const id = String(form.get("id") ?? "");
  if (!id) redirect("/ocorrencias?erro=dados");
  await db.ocorrencia.deleteMany({ where: { id } });
  revalidatePath("/ocorrencias"); revalidatePath("/"); redirect("/ocorrencias?apagado=1");
}
