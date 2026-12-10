import "server-only";
import { redirect } from "next/navigation";
import { parametroNumerico } from "~/server/calc/numero";
import { db } from "~/server/db";
import { acesso } from "../clientes/dados";
import { aniversario, ordenarDatas } from "./recorrencia";

export { proximaData } from "./recorrencia";

export async function acessoDatas() {
  const membro = await acesso();
  if (membro.papel === "LEITURA") redirect("/tarefas");
  return membro;
}

export function hojeLisboa() {
  const hoje = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Lisbon" }).format(new Date());
  return new Date(`${hoje}T00:00:00Z`);
}

export async function prazoDatas() {
  const parametros = await db.parametro.findMany({ where: { chave: "alertaDias" } });
  return parametroNumerico(parametros, "alertaDias", 42, { min: 1 });
}

export const filtrosData = [
  { chave: "todas", nome: "Todas", alerta: null },
  { chave: "urgentes", nome: "Urgentes", alerta: "Urgente" },
  { chave: "preparar", nome: "A preparar", alerta: "Preparar" },
] as const;

export function filtroData(valor: unknown) {
  return filtrosData.find(({ chave }) => chave === valor) ?? filtrosData[0];
}

export async function dadosDatas(hoje: Date) {
  const [datas, clientes, prazo] = await Promise.all([
    db.dataEspecial.findMany({
      where: { cliente: { apagadoEm: null } },
      include: { cliente: { select: { id: true, nome: true } } },
    }),
    db.cliente.findMany({
      where: { apagadoEm: null },
      select: { id: true, codigo: true, nome: true, aniversario: true, anivFeitoAno: true },
      orderBy: { nome: "asc" },
    }),
    prazoDatas(),
  ]);
  const linhas = ordenarDatas([
    ...datas.map((item) => ({ ...item, tipo: "data" as const })),
    ...clientes.flatMap(aniversario),
  ], hoje, prazo);
  return { linhas, clientes };
}

export const dataCurta = new Intl.DateTimeFormat("pt-PT", { day: "numeric", month: "short", timeZone: "UTC" });
