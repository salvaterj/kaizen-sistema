import Link from "next/link";

export function CartaoRotina({ feitas, total }: { feitas: number; total: number }) {
  const fracao = total ? feitas / total : 0;
  return (
    <Link href="/rotina" className="block rounded-lg bg-surface p-5 shadow-elev active:scale-[.97]">
      <h2 className="text-lg">Rotina de hoje · {feitas} de {total} feitas</h2>
      <div className="mt-3 h-1 overflow-hidden rounded-full bg-sunk" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={feitas} aria-label="Rotina diária">
        <div className="h-full bg-ok" style={{ width: `${Math.min(100, fracao * 100)}%` }} />
      </div>
      <p className="mt-2 text-xs text-muted">{total && feitas >= total ? "Rotina diária concluída." : "Abrir a rotina com as tarefas de hoje."}</p>
    </Link>
  );
}
