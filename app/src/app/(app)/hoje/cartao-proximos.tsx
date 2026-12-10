import Link from "next/link";

import type { EstadoDossie } from "~/server/calc/evento";
import { AnelProntidao } from "./anel-prontidao";

export type EventoProximo = { id: string; data: string; titulo: string; secundaria: string; estado: EstadoDossie; portoes: number };

const tom: Record<EstadoDossie, string> = {
  "Pagamento pendente": "bg-red-bg text-red",
  Pago: "bg-ok-bg text-ok",
  Executado: "bg-ok-bg text-ok",
  "Sinal recebido": "bg-amber-bg text-amber",
  Vendido: "bg-sunk text-muted",
  "Pré-dossiê": "bg-sunk text-muted",
  Cancelado: "bg-sunk text-muted",
};

export function CartaoProximos({ eventos }: { eventos: EventoProximo[] }) {
  return (
    <section className="rounded-lg bg-surface p-5 shadow-elev">
      <h2 className="text-xl">Próximos eventos</h2>
      {eventos.length ? (
        <ul className="mt-2 divide-y divide-line">
          {eventos.map((e) => (
            <li key={e.id}>
              <Link href={`/dossies/${e.id}`} className="-mx-2 grid min-h-11 grid-cols-[auto_1fr_auto] items-center gap-3 rounded-md px-2 py-3 text-sm hover:bg-sunk active:scale-[.97]">
                <span className="min-w-11 font-semibold tabular-nums">{e.data}</span>
                <span className="min-w-0">
                  <span className="block truncate font-medium">{e.titulo}</span>
                  {e.secundaria && <span className="block truncate text-xs text-muted">{e.secundaria}</span>}
                </span>
                <span className="flex flex-col items-end gap-1.5">
                  <span className={`whitespace-nowrap rounded-md px-2 py-0.5 text-xs font-medium ${tom[e.estado]}`}>{e.estado}</span>
                  <AnelProntidao feitos={e.portoes} />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 text-sm text-muted">Sem eventos agendados.</p>
      )}
      <Link href="/calendario" className="mt-3 inline-flex min-h-11 items-center rounded-md bg-sunk px-4 text-sm font-medium shadow-elev active:scale-[.97]">
        Abrir calendário
      </Link>
    </section>
  );
}
