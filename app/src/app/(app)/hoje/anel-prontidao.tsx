/** Anel de prontidão com um segmento por portão (regras §3). Server Component, sem JS de cliente. */
export function AnelProntidao({ feitos, total = 5 }: { feitos: number; total?: number }) {
  const tamanho = 24, raio = 9, traco = 2.8, intervalo = 2.4;
  const c = tamanho / 2, circunferencia = 2 * Math.PI * raio, segmento = circunferencia / total - intervalo;
  const completo = feitos >= total;
  return (
    <span className="inline-flex items-center gap-1.5 align-middle" role="img" aria-label={`Prontidão: ${feitos} de ${total} portões`}>
      <svg width={tamanho} height={tamanho} viewBox={`0 0 ${tamanho} ${tamanho}`} className="block -rotate-90" aria-hidden="true">
        {Array.from({ length: total }, (_, i) => (
          <circle
            key={i}
            cx={c}
            cy={c}
            r={raio}
            fill="none"
            strokeWidth={traco}
            strokeLinecap="round"
            strokeDasharray={`${segmento.toFixed(2)} ${(circunferencia - segmento).toFixed(2)}`}
            strokeDashoffset={(-(i * circunferencia) / total - intervalo / 2).toFixed(2)}
            className={i < feitos ? (completo ? "stroke-ok" : "stroke-copper") : "stroke-line"}
          />
        ))}
      </svg>
      <b className="text-xs font-semibold text-muted">{feitos}/{total}</b>
    </span>
  );
}
