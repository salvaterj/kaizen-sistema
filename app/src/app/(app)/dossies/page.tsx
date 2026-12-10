import Link from "next/link";
import { estadoDossie, type EstadoDossie } from "~/server/calc/evento";
import { db } from "~/server/db";
import { acessoEvento, dataPt, membroAtual, portoes, selecao } from "./lib";

export const metadata = { title: "Dossiês" };

const FILTROS = ["Próximos", "Pré-dossiê", "Pagamento pendente", "Sem pós-serviço", "Executados", "Cancelados", "Todos"] as const;
type Filtro = (typeof FILTROS)[number];

const tom: Record<EstadoDossie, string> = {
  "Pagamento pendente": "bg-red-bg text-red",
  Pago: "bg-ok-bg text-ok",
  Executado: "bg-ok-bg text-ok",
  "Sinal recebido": "bg-amber-bg text-amber",
  Vendido: "bg-sunk text-muted",
  "Pré-dossiê": "bg-sunk text-muted",
  Cancelado: "bg-sunk text-muted",
};

function hojeLisboa() {
  return new Date(`${new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Lisbon" }).format(new Date())}T00:00:00Z`);
}

export default async function Dossies({ searchParams }: { searchParams: Promise<{ f?: string }> }) {
  const membro = await membroAtual();
  const { f } = await searchParams;
  const completo = membro.papel !== "LEITURA";
  const filtro: Filtro = completo ? (FILTROS.find((x) => x === f) ?? "Próximos") : "Todos";
  const [eventos, extras] = await Promise.all([
    db.evento.findMany({ where: acessoEvento(membro), select: selecao, orderBy: { dataInicio: "asc" } }),
    completo ? db.evento.findMany({ select: { id: true, sinalRecebido: true, pagoFinal: true, posServicoFeito: true } }) : Promise.resolve([]),
  ]);
  const extra = new Map(extras.map((e) => [e.id, e]));
  const hoje = hojeLisboa();
  const linhas = eventos.map((e) => {
    const x = extra.get(e.id);
    const estado = completo ? estadoDossie({ fase: e.fase, dataInicio: e.dataInicio, dataFim: e.dataFim, pagoFinal: x?.pagoFinal ?? false, sinalRecebido: x?.sinalRecebido ?? false }, hoje) : null;
    const feitos = portoes.filter(([, k]) => e[k]).length + (x?.sinalRecebido ? 1 : 0);
    return { e, estado, feitos, posServico: x?.posServicoFeito ?? false };
  });
  const passou = (e: (typeof eventos)[number]) => (e.dataFim ?? e.dataInicio) < hoje;
  const lista = linhas.filter(({ e, estado, posServico }) => {
    if (filtro === "Todos") return true;
    if (filtro === "Próximos") return e.fase !== "CANCELADO" && !passou(e);
    if (filtro === "Pré-dossiê") return estado === "Pré-dossiê";
    if (filtro === "Pagamento pendente") return estado === "Pagamento pendente";
    if (filtro === "Sem pós-serviço") return e.fase === "CONFIRMADO" && passou(e) && !posServico;
    if (filtro === "Executados") return estado === "Executado";
    return estado === "Cancelado";
  });

  return (
    <main>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="mr-auto">Dossiês de eventos</h1>
        {completo && <Link className="rounded-md bg-primary px-3 text-sm font-medium text-on-primary" href="/dossies/novo">Novo dossiê</Link>}
      </div>
      <p className="mb-4 mt-1.5 max-w-[68ch] text-muted">Um dossiê por evento, do comercial à execução. É daqui que saem o calendário, a ficha do cliente, as tarefas e os resultados.</p>
      {completo && (
        <div className="filtros" role="group" aria-label="Filtrar dossiês">
          {FILTROS.map((x) => <Link key={x} href={x === "Próximos" ? "/dossies" : `/dossies?f=${encodeURIComponent(x)}`} aria-pressed={filtro === x} replace>{x}</Link>)}
        </div>
      )}
      <div className="mt-3 overflow-x-auto rounded-lg bg-surface shadow-elev">
        <table className="w-full text-left text-sm">
          <thead><tr><th className="p-4">Data</th><th className="p-4">Cliente · ocasião</th><th className="p-4">Pessoas</th><th className="p-4">Chef</th><th className="p-4">Prontidão</th><th className="p-4">Estado</th></tr></thead>
          <tbody>
            {lista.map(({ e, estado, feitos }) => (
              <tr key={e.id} className="border-b border-[var(--line)]">
                <td className="p-4 whitespace-nowrap">{dataPt(e.dataInicio)}{e.dataFim && ` – ${dataPt(e.dataFim)}`}{e.horario && <div className="text-xs text-muted">{e.horario}</div>}</td>
                <td className="p-4"><Link className="font-semibold hover:underline" href={`/dossies/${e.id}`}>{e.cliente.nome} · Nº {e.numero}</Link><div className="text-xs text-muted">{[e.ocasiao, e.cidade].filter(Boolean).join(" · ")}</div></td>
                <td className="p-4">{e.pessoas ?? "—"}</td>
                <td className="p-4">{e.chef?.nome ?? "—"}</td>
                <td className="p-4">{feitos}/{completo ? 5 : 4}{!completo && <span className="block text-xs text-muted">operacionais</span>}</td>
                <td className="p-4">{estado ? <span className={`whitespace-nowrap rounded-md px-2 py-0.5 text-xs font-medium ${tom[estado]}`}>{estado}</span> : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!lista.length && <p className="p-6 text-muted">{eventos.length ? "Sem dossiês neste filtro." : "Ainda não há dossiês disponíveis."}</p>}
      </div>
    </main>
  );
}
