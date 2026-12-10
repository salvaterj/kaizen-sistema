import type { ReactNode } from "react";
import Link from "next/link";
import type { EstadoDossie } from "~/server/calc/evento";

const tons: Record<EstadoDossie, string> = {
  "Pagamento pendente": "bg-red-bg text-red",
  "Pago": "bg-ok-bg text-ok",
  "Executado": "bg-ok-bg text-ok",
  "Sinal recebido": "bg-amber-bg text-amber",
  "Vendido": "bg-sunk text-muted",
  "Pré-dossiê": "bg-sunk text-muted",
  "Cancelado": "bg-sunk text-muted",
};

export function Etiqueta({ estado, children }: { estado?: EstadoDossie; children?: ReactNode }) {
  return <span className={`dossie-etiqueta ${estado ? tons[estado] : "bg-sunk text-muted"}`}>{estado ?? children}</span>;
}

export function Painel({ titulo, acao, children, id }: { titulo: string; acao?: ReactNode; children: ReactNode; id?: string }) {
  return (
    <section className="dossie-painel shadow-elev" id={id}>
      <div className="dossie-linha mb-3 justify-between">
        <h2 className="text-xl">{titulo}</h2>
        {acao}
      </div>
      {children}
    </section>
  );
}

export function Ligacao({ href, children, primaria = false }: { href: string; children: ReactNode; primaria?: boolean }) {
  return (
    <Link href={href} prefetch={false} className={`dossie-botao ${primaria ? "dossie-botao-primario" : ""}`}>
      {children}
    </Link>
  );
}

export function Linhas({ linhas }: { linhas: [string, ReactNode][] }) {
  return (
    <dl className="grid gap-x-5 gap-y-3 text-sm sm:grid-cols-2">
      {linhas.map(([rotulo, valor]) => (
        <div className="min-w-0" key={rotulo}>
          <dt className="text-muted">{rotulo}</dt>
          <dd className="whitespace-pre-wrap wrap-anywhere">{valor === "" || valor == null ? "—" : valor}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Verificacao({ label, marcado, action }: { label: string; marcado: boolean; action?: () => Promise<void> }) {
  const conteudo = (
    <>
      <span aria-hidden="true" className={`dossie-caixa ${marcado ? "dossie-caixa-marcada" : ""}`}>{marcado ? "✓" : ""}</span>
      <span>{label}</span>
    </>
  );
  if (!action) {
    return <span className="dossie-item-check"><span className="sr-only">{marcado ? "Marcado: " : "Por marcar: "}</span>{conteudo}</span>;
  }
  return (
    <form action={action}>
      <button className="dossie-item-check" type="submit" role="checkbox" aria-checked={marcado}>{conteudo}</button>
    </form>
  );
}
