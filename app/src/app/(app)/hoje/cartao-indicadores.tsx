export type Indicador = { valor: string; rotulo: string; tom?: "amber" | "red" };

export function CartaoIndicadores({ titulo, subtitulo, itens, aviso }: { titulo: string; subtitulo?: string; itens: Indicador[]; aviso?: string }) {
  return (
    <section>
      <h2 className="secao-rotulo">{titulo}{subtitulo && <span className="ml-2 font-normal text-muted">{subtitulo}</span>}</h2>
      <div className="kpis-blocos">
        {itens.map((i) => (
          <div key={i.rotulo}>
            <p className={`text-[22px] font-semibold leading-tight ${i.tom === "amber" ? "text-amber" : i.tom === "red" ? "text-red" : ""}`}>{i.valor}</p>
            <p className="mt-0.5 text-xs text-muted">{i.rotulo}</p>
          </div>
        ))}
      </div>
      {aviso && <p role="note" className="mt-2 rounded-md bg-amber-bg p-2 text-xs text-amber">{aviso}</p>}
    </section>
  );
}
