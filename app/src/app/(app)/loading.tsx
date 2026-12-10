/**
 * Mostrado de imediato ao mudar de secção, enquanto o servidor prepara a página.
 * Sem animação (regra de design: nada anima em navegação ou listas).
 */
export default function Carregando() {
  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-8" aria-busy="true" aria-live="polite">
      <div className="h-9 w-56 rounded-md bg-sunk" />
      <div className="mt-3 h-4 w-72 max-w-full rounded-md bg-sunk" />
      <div className="mt-8 space-y-3 rounded-lg bg-surface p-5 shadow-elev">
        <div className="h-6 w-48 rounded-md bg-sunk" />
        <div className="h-11 rounded-md bg-sunk" />
        <div className="h-11 rounded-md bg-sunk" />
        <div className="h-11 rounded-md bg-sunk" />
      </div>
      <span className="sr-only">A carregar…</span>
    </main>
  );
}
