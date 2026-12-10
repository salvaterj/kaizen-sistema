import Link from "next/link";

import { eur, pct } from "./formato";

/**
 * A EQUIPA só recebe a percentagem (nunca valores em euros): o servidor monta o `modo`
 * certo e nenhum valor em euros chega ao JSX no modo "equipa".
 */
export type DadosMeta =
  | { modo: "equipa"; mes: string; fracao: number | null }
  | { modo: "direcao"; mes: string; fracao: number | null; faturacao: number; metaFaturacao: number | null; servicos: number; metaServicos: number | null };

function Barra({ fracao }: { fracao: number }) {
  return (
    <div className="mt-3 h-1 overflow-hidden rounded-full bg-sunk" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.min(100, Math.round(fracao * 100))} aria-label="Meta do mês">
      <div className="h-full bg-ok" style={{ width: `${Math.min(100, fracao * 100)}%` }} />
    </div>
  );
}

export function CartaoMeta(d: DadosMeta) {
  const semMeta = d.modo === "equipa" ? d.fracao === null : d.metaFaturacao === null && d.metaServicos === null;
  return (
    <section className="rounded-lg bg-surface p-5 shadow-elev">
      <h2 className="text-lg">Meta de {d.mes}{d.fracao !== null && ` · ${pct(d.fracao)}`}</h2>
      {semMeta ? (
        <p className="mt-2 text-sm text-muted">
          Sem meta definida este mês.{" "}
          {d.modo === "direcao" && <Link href="/metas" className="inline-flex min-h-11 items-center underline">Definir meta</Link>}
        </p>
      ) : d.modo === "equipa" ? (
        <>
          <Barra fracao={d.fracao ?? 0} />
          <p className="mt-2 text-xs text-muted">Faturação do mês face à meta.</p>
        </>
      ) : (
        <>
          {d.fracao !== null && <Barra fracao={d.fracao} />}
          <p className="mt-2 text-sm text-muted">
            {d.metaFaturacao !== null ? `${eur(d.faturacao)} de ${eur(d.metaFaturacao)}` : `${eur(d.faturacao)} faturados (sem meta de faturação)`}
            {d.metaServicos !== null && ` · ${d.servicos} de ${d.metaServicos} serviços`}
          </p>
          <Link href="/metas" className="mt-1 inline-flex min-h-11 items-center text-sm underline">Ver metas</Link>
        </>
      )}
    </section>
  );
}
