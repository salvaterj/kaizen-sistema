"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "~/server/db";
import { acessoDatas, hojeLisboa, proximaData } from "./lib";
const val = (f: FormData, key: string) => String(f.get(key) ?? "").trim();
function terminar(erro?: string): never { revalidatePath("/datas"); revalidatePath("/"); redirect(erro ? `/datas?erro=${erro}` : "/datas?guardado=1"); }
export async function guardarData(f: FormData) {
 await acessoDatas();
 const id = val(f,"id"), clienteId = val(f,"clienteId"), nome = val(f,"nome"), deQuem = val(f,"deQuem"), ideia = val(f,"ideia"), valor = val(f,"data"), data = new Date(`${valor}T00:00:00Z`);
 if (!clienteId || !nome || nome.length > 200 || !deQuem || deQuem.length > 200 || ideia.length > 5000 || !/^\d{4}-\d{2}-\d{2}$/.test(valor) || Number.isNaN(data.getTime()) || data.toISOString().slice(0,10) !== valor) terminar("dados");
 if (!await db.cliente.findFirst({ where: { id: clienteId, apagadoEm: null }, select: { id: true } })) terminar("dados");
 if (id) { const anterior = await db.dataEspecial.findFirst({ where: { id, cliente: { apagadoEm: null } }, select: { data: true, clienteId: true } }); if (!anterior) terminar("dados"); await db.dataEspecial.update({ where: { id }, data: { clienteId, nome, deQuem, ideia: ideia || null, data, ...(anterior.clienteId !== clienteId || anterior.data.getTime() !== data.getTime() ? { feitoAno: null } : {}) } }); }
 else await db.dataEspecial.create({ data: { clienteId, nome, deQuem, ideia: ideia || null, data } });
 terminar();
}
export async function apagarData(f: FormData) { await acessoDatas(); await db.dataEspecial.deleteMany({ where: { id: val(f,"id"), cliente: { apagadoEm: null } } }); terminar(); }
export async function marcarData(f: FormData) {
 await acessoDatas(); const id = val(f,"id"), kind = val(f,"kind"), feito = val(f,"feito") === "1", hoje = hojeLisboa();
 if (kind === "data") { const item = await db.dataEspecial.findFirst({ where: { id, cliente: { apagadoEm: null } }, select: { data: true } }); if (!item) terminar("dados"); await db.dataEspecial.updateMany({ where: { id, cliente: { apagadoEm: null } }, data: { feitoAno: feito ? proximaData(item.data,hoje).getUTCFullYear() : null } }); }
 else if (kind === "aniversario") { const cliente = await db.cliente.findFirst({ where: { id, apagadoEm: null }, select: { aniversario: true } }); if (!cliente?.aniversario) terminar("dados"); await db.cliente.updateMany({ where: { id, apagadoEm: null }, data: { anivFeitoAno: feito ? proximaData(cliente.aniversario,hoje).getUTCFullYear() : null } }); }
 else terminar("dados"); terminar();
}
