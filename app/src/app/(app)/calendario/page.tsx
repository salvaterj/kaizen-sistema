import Link from "next/link";
import { db } from "~/server/db";
import { membroAtual } from "../dossies/lib";

const dia = 86400000;
const iso = (d: Date) => d.toISOString().slice(0, 10);
const curto = (d: Date) => new Intl.DateTimeFormat("pt-PT", { day: "numeric", month: "short", timeZone: "UTC" }).format(d);

export default async function Calendario({ searchParams }: { searchParams: Promise<{ mes?: string; meus?: string }> }) {
  const membro = await membroAtual();
  const params = await searchParams;
  const hoje = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Lisbon" }).format(new Date());
  const mes = /^\d{4}-(0[1-9]|1[0-2])$/.test(params.mes ?? "") && Number(params.mes!.slice(0, 4)) >= 1900 && Number(params.mes!.slice(0, 4)) <= 9998 ? params.mes! : hoje.slice(0, 7);
  const primeiro = new Date(`${mes}-01T00:00:00Z`);
  const inicio = new Date(primeiro.getTime() - ((primeiro.getUTCDay() + 6) % 7) * dia);
  const fim = new Date(inicio.getTime() + 42 * dia);
  const fimMes = new Date(Date.UTC(primeiro.getUTCFullYear(), primeiro.getUTCMonth() + 1, 1));
  const meus = membro.papel === "LEITURA" || params.meus === "1";
  const escala = { OR: [{ chefId: membro.id }, { staffCozinha: { some: { membroId: membro.id } } }, { staffSala: { some: { membroId: membro.id } } }] };
  const [eventos, tarefas] = await Promise.all([
    db.evento.findMany({ where: { fase: { not: "CANCELADO" }, dataInicio: { lt: fim }, OR: [{ dataFim: { gte: inicio } }, { dataFim: null, dataInicio: { gte: inicio } }], ...(meus ? { AND: [escala] } : {}) }, select: { id: true, numero: true, dataInicio: true, dataFim: true, ocasiao: true, cidade: true, horario: true, fase: true, cliente: { select: { nome: true } } }, orderBy: { dataInicio: "asc" } }),
    db.tarefa.findMany({ where: { responsavelId: membro.id, feito: false, vencimento: { gte: inicio, lt: fim } }, select: { id: true, titulo: true, vencimento: true }, orderBy: { vencimento: "asc" } }),
  ]);
  const url = (d: Date) => `/calendario?mes=${iso(d).slice(0, 7)}${meus && membro.papel !== "LEITURA" ? "&meus=1" : ""}`;
  const meses = (n: number) => new Date(Date.UTC(primeiro.getUTCFullYear(), primeiro.getUTCMonth() + n, 1));
  const agenda = eventos.filter(e => e.dataInicio < fimMes && (e.dataFim ?? e.dataInicio) >= primeiro);
  return <main className="mx-auto max-w-7xl px-4 py-8"><div className="flex flex-wrap items-center justify-between gap-3"><h1 className="text-3xl capitalize">{new Intl.DateTimeFormat("pt-PT", { month: "long", year: "numeric", timeZone: "UTC" }).format(primeiro)}</h1><nav className="flex gap-2" aria-label="Navegar por mês"><Link className="rounded border border-line px-3 py-2" href={url(meses(-1))} aria-label="Mês anterior">‹</Link><Link className="rounded border border-line px-3 py-2" href={`/calendario${meus && membro.papel !== "LEITURA" ? "?meus=1" : ""}`}>Hoje</Link><Link className="rounded border border-line px-3 py-2" href={url(meses(1))} aria-label="Mês seguinte">›</Link></nav></div>
    <p className="my-3 text-sm text-muted">Eventos dos dossiês e as suas tarefas abertas. Estadias aparecem em todos os dias.</p>{membro.papel !== "LEITURA" && <Link className="inline-block rounded border border-line px-3 py-2 text-sm" href={`/calendario?mes=${mes}${meus ? "" : "&meus=1"}`} aria-pressed={meus}>Só onde estou na equipa {meus ? "✓" : ""}</Link>}
    <div className="mt-5 overflow-x-auto rounded-lg border border-line bg-surface"><div className="min-w-[700px]"><div className="grid grid-cols-7 bg-sunk text-center text-sm font-medium">{["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"].map(d => <div key={d} className="p-2">{d}</div>)}</div><div className="grid grid-cols-7">{Array.from({ length: 42 }, (_, i) => { const d = new Date(inicio.getTime() + i * dia); const k = iso(d); const evs = eventos.filter(e => e.dataInicio <= d && (e.dataFim ?? e.dataInicio) >= d); const ts = tarefas.filter(t => t.vencimento && iso(t.vencimento) === k); return <div key={k} className={`min-h-28 border-t border-r border-line p-2 text-sm ${d.getUTCMonth() !== primeiro.getUTCMonth() ? "bg-sunk text-muted" : ""}`}><span className={k === hoje ? "rounded-full bg-primary px-2 py-1 text-on-primary" : ""}>{d.getUTCDate()}</span>{evs.map(e => <Link key={e.id} className="mt-1 block truncate rounded bg-sunk px-1 hover:underline" href={`/dossies/${e.id}`}>{e.cliente.nome}</Link>)}{ts.map(t => <Link key={t.id} className="mt-1 block truncate text-xs text-muted hover:underline" href={`/tarefas?abrir=${encodeURIComponent(t.id)}`}>• {t.titulo}</Link>)}</div>; })}</div></div></div>
    <section className="mt-6"><h2 className="text-xl">Agenda do mês</h2>{agenda.length ? <ul className="mt-3 divide-y divide-line rounded-lg bg-surface px-4">{agenda.map(e => <li key={e.id} className="py-3"><Link href={`/dossies/${e.id}`} className="font-medium hover:underline">{e.cliente.nome} · Dossiê #{e.numero}</Link><p className="text-sm text-muted">{curto(e.dataInicio)}{e.dataFim && iso(e.dataFim) !== iso(e.dataInicio) ? ` – ${curto(e.dataFim)}` : ""}{[e.ocasiao, e.horario, e.cidade, e.fase === "PRE_DOSSIE" ? "Pré-dossiê" : null].filter(Boolean).map(x => ` · ${x}`)}</p></li>)}</ul> : <p className="mt-3 text-sm text-muted">Sem eventos neste mês.</p>}</section>
  </main>;
}
