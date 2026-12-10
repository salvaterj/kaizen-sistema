import { redirect } from "next/navigation";
import { membroAtual } from "../dossies/lib";
export async function acessoDatas() { const membro = await membroAtual(); if (membro.papel === "LEITURA") redirect("/tarefas"); return membro; }
export function hojeLisboa() { return new Date(`${new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Lisbon" }).format(new Date())}T00:00:00Z`); }
export function proximaData(data: Date, hoje: Date) { const ocorre = (ano: number) => new Date(Date.UTC(ano, data.getUTCMonth(), data.getUTCDate())); const atual = ocorre(hoje.getUTCFullYear()); return atual < hoje ? ocorre(hoje.getUTCFullYear() + 1) : atual; }
