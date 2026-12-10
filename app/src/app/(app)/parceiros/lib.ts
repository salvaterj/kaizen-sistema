import "server-only";
import { redirect } from "next/navigation";
import { db } from "~/server/db";
import { membroAtual } from "../dossies/lib";

export async function acessoOperacional() {
  const membro = await membroAtual();
  if (membro.papel === "LEITURA") redirect("/");
  return membro;
}

export async function acessoDirecao() {
  const membro = await membroAtual();
  if (membro.papel !== "DIRECAO") redirect("/");
  const atual = await db.membro.findUnique({
    where: { id: membro.id },
    select: { papel: true, ativo: true },
  });
  if (!atual?.ativo || atual.papel !== "DIRECAO") redirect("/");
}

export function dataValida(texto: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(texto)) return null;
  const data = new Date(`${texto}T00:00:00.000Z`);
  return !Number.isNaN(data.getTime()) && dataInput(data) === texto ? data : null;
}

export const dataInput = (data?: Date | null) => data?.toISOString().slice(0, 10) ?? "";
const calendario = new Intl.DateTimeFormat("pt-PT", { timeZone: "UTC" });
export const dataPt = (data?: Date | null) => data ? calendario.format(data) : "—";

export async function opcoesDaLista(lista: string) {
  const linhas = await db.listaOpcao.findMany({
    where: { lista },
    orderBy: [{ ordem: "asc" }, { valor: "asc" }],
    select: { valor: true },
  });
  return linhas.map((linha) => linha.valor);
}

export type Query = Record<string, string | string[] | undefined>;

export function parametro(query: Query, chave: string) {
  const valor = query[chave];
  return typeof valor === "string" ? valor.trim().slice(0, 200) : "";
}

export function hrefCom(caminho: string, filtros: Record<string, string | undefined> = {}) {
  const query = new URLSearchParams();
  for (const [nome, valor] of Object.entries(filtros)) {
    if (valor) query.set(nome, valor);
  }
  return query.size ? `${caminho}?${query}` : caminho;
}

export const campo = (form: FormData, nome: string) => String(form.get(nome) ?? "").trim();

export const normalizar = (texto: string) =>
  texto.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLocaleLowerCase("pt-PT");

const moeda = new Intl.NumberFormat("pt-PT", { style: "currency", currency: "EUR" });
export const euros = (valor: number) => moeda.format(valor);
