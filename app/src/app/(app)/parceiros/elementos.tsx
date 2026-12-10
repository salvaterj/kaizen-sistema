import type { ReactNode } from "react";
import Link from "next/link";
import "./listas.css";

export function Tabela({ nome, colunas, children }: { nome: string; colunas: string[]; children: ReactNode }) {
  return (
    <div className="tabela-operacional rounded-lg bg-surface shadow-elev" role="region" aria-label={nome} tabIndex={0}>
      <table className="w-full text-left">
        <caption className="sr-only">{nome}</caption>
        <thead>
          <tr>{colunas.map((coluna) => <th key={coluna} scope="col" className="p-4">{coluna}</th>)}</tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

export function LinhaVazia({ colunas, children }: { colunas: number; children: ReactNode }) {
  return <tr><td colSpan={colunas} className="p-4 text-muted">{children}</td></tr>;
}

export function Etiqueta({ tom = "neutro", children }: { tom?: "neutro" | "vermelho" | "ambar" | "verde"; children: ReactNode }) {
  const cores = {
    neutro: "bg-sunk text-muted",
    vermelho: "bg-red-bg text-red",
    ambar: "bg-amber-bg text-amber",
    verde: "bg-ok-bg text-ok",
  };
  return <span className={`inline-block whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ${cores[tom]}`}>{children}</span>;
}

export function SelecaoLista({ nome, opcoes, valor, vazio = "—", obrigatorio, className }: {
  nome: string;
  opcoes: readonly string[];
  valor?: string | null;
  vazio?: string;
  obrigatorio?: boolean;
  className?: string;
}) {
  return (
    <select className={className} name={nome} defaultValue={valor ?? ""} required={obrigatorio}>
      <option value="">{vazio}</option>
      {valor && !opcoes.includes(valor) && <option value={valor}>{valor}</option>}
      {opcoes.map((opcao) => <option key={opcao}>{opcao}</option>)}
    </select>
  );
}

export function PainelFormulario({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <section id="formulario" className="scroll-mt-4 rounded-lg bg-surface p-4 shadow-elev" aria-labelledby="titulo-formulario">
      <h2 id="titulo-formulario" className="mb-4">{titulo}</h2>
      {children}
    </section>
  );
}

export function Rodape({ voltar, guardar = "Guardar", children }: { voltar: string; guardar?: string; children?: ReactNode }) {
  return (
    <div className="rodape-form">
      <Link prefetch={false} href={voltar}>Cancelar</Link>
      <button type="submit">{guardar}</button>
      {children}
    </div>
  );
}

export function Indicadores({ dados }: { dados: [string, ReactNode][] }) {
  return (
    <dl className="kpis-blocos">
      {dados.map(([rotulo, valor]) => (
        <div key={rotulo}>
          <dt className="text-xs text-muted">{rotulo}</dt>
          <dd className="mt-0.5 text-lg font-semibold tabular-nums">{valor}</dd>
        </div>
      ))}
    </dl>
  );
}
