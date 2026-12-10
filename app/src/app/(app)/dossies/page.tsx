import Link from "next/link";
import { db } from "~/server/db";
import { acessoEvento, dataPt, fase, membroAtual, portoes, selecao } from "./lib";
export const metadata = { title: "Dossiês" };
export default async function Dossies() {
 const membro = await membroAtual();
 const eventos = await db.evento.findMany({ where: acessoEvento(membro), select: selecao, orderBy: { dataInicio: "asc" } });
 const sinais = membro.papel !== "LEITURA" ? await db.evento.findMany({ select: { id: true, sinalRecebido: true } }) : [];
 const sinaisPorId = new Map(sinais.map(s => [s.id, s.sinalRecebido]));
 return <main className="mx-auto max-w-6xl px-4 py-10"><div className="flex flex-wrap items-center justify-between gap-4"><div><h1 className="text-4xl">Dossiês de eventos</h1><p className="mt-2 text-muted">Um dossiê por evento, do comercial à execução.</p></div>{membro.papel !== "LEITURA" && <Link className="rounded-md bg-primary px-4 py-3 text-on-primary" href="/dossies/novo">Novo dossiê</Link>}</div>
 <div className="mt-8 overflow-x-auto rounded-xl bg-surface shadow-elev"><table className="w-full text-left text-sm"><thead><tr className="border-b border-[var(--line)]"><th className="p-4">Data</th><th className="p-4">Cliente · ocasião</th><th className="p-4">Pessoas</th><th className="p-4">Chef</th><th className="p-4">Prontidão</th><th className="p-4">Fase</th></tr></thead><tbody>{eventos.map(e => { const n = portoes.filter(([, k]) => e[k]).length + (sinaisPorId.get(e.id) ? 1 : 0); return <tr key={e.id} className="border-b border-[var(--line)]"><td className="p-4 whitespace-nowrap">{dataPt(e.dataInicio)}{e.dataFim && ` – ${dataPt(e.dataFim)}`}</td><td className="p-4"><Link className="font-semibold underline" href={`/dossies/${e.id}`}>{e.cliente.nome} · Nº {e.numero}</Link><div className="text-muted">{[e.ocasiao, e.cidade].filter(Boolean).join(" · ")}</div></td><td className="p-4">{e.pessoas ?? "—"}</td><td className="p-4">{e.chef?.nome ?? "—"}</td><td className="p-4">{n}/{membro.papel !== "LEITURA" ? 5 : 4}{membro.papel === "LEITURA" && <span className="block text-xs text-muted">operacionais</span>}</td><td className="p-4">{fase(e.fase)}</td></tr> })}</tbody></table>{!eventos.length && <p className="p-6 text-muted">Ainda não há dossiês disponíveis.</p>}</div></main>;
}
