export type Indicador = { valor: string; rotulo: string; tom?: "amber" | "red" };

export function CartaoIndicadores({ titulo, subtitulo, itens, aviso }: { titulo: string; subtitulo?: string; itens: Indicador[]; aviso?: string }) {
  return (
    <section className="rounded-lg bg-surface p-5 shadow-elev">
      <h2 className="text-lg">{titulo}{subtitulo && <span className="ml-2 text-sm text-muted">{subtitulo}</span>}</h2>
      <div className="mt-3 grid grid-cols-2 gap-3">
        {itens.map((i) => (
          <div key={i.rotulo} className="rounded-md bg-sunk p-3">
            <p className={`text-xl font-semibold ${i.tom === "amber" ? "text-amber" : i.tom === "red" ? "text-red" : ""}`}>{i.valor}</p>
            <p className="mt-0.5 text-xs text-muted">{i.rotulo}</p>
          </div>
        ))}
      </div>
      {aviso && <p role="note" className="mt-3 rounded-md bg-amber-bg p-2 text-xs text-amber">{aviso}</p>}
    </section>
  );
}
