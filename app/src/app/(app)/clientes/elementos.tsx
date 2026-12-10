import type { ReactNode } from "react";
import type { EstadoCliente } from "~/server/calc/cliente";

const classeEstado: Record<EstadoCliente, string> = {
  "Ativo": "ok",
  "Em risco": "aviso",
  "Inativo": "perigo",
  "Novo": "",
};

export function Estado({ estado }: { estado: EstadoCliente }) {
  return <span className={`cliente-tag ${classeEstado[estado]}`}>{estado}</span>;
}

export function Nivel({ nivel }: { nivel: string }) {
  return <span className={`cliente-tag ${nivel === "VIP" ? "aviso" : ""}`}>{nivel}</span>;
}

export function Dados({ linhas }: { linhas: readonly (readonly [string, ReactNode])[] }) {
  return (
    <dl className="cliente-dados">
      {linhas.map(([nome, valor]) => <Linha key={nome} nome={nome} valor={valor} />)}
    </dl>
  );
}

function Linha({ nome, valor }: { nome: string; valor: ReactNode }) {
  return <><dt>{nome}</dt><dd>{valor ?? <span className="text-muted">—</span>}</dd></>;
}

export function Secao({ titulo, id, children }: { titulo: string; id?: string; children: ReactNode }) {
  return (
    <section id={id} className="min-w-0 rounded-lg bg-surface p-4 shadow-elev">
      <h2 className="mb-3">{titulo}</h2>
      {children}
    </section>
  );
}

export function Vazio({ children }: { children: ReactNode }) {
  return <p className="text-sm text-muted">{children}</p>;
}
