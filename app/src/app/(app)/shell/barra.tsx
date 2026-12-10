"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { GRUPOS } from "./navegacao";
import { Pesquisa } from "./pesquisa";

const CRIAR = [
  { href: "/dossies/novo", label: "Novo dossiê" },
  { href: "/tarefas?nova=1", label: "Nova tarefa" },
  { href: "/pipeline?novo=1", label: "Novo lead" },
  { href: "/clientes/novo", label: "Novo cliente" },
];

/** Título da secção atual, como o protótipo, e o menu "+ Criar". */
export function Barra({ podeCriar, direcao }: { podeCriar: boolean; direcao: boolean }) {
  const pathname = usePathname();
  const itens = GRUPOS.flatMap((g) => g.itens);
  const atual = itens
    .filter((i) => (i.href === "/" ? pathname === "/" : pathname === i.href || pathname.startsWith(`${i.href}/`)))
    .sort((a, b) => b.href.length - a.href.length)[0];

  return (
    <>
      <span className="shell-titulo">{atual?.label ?? "KAI ZEN Experience"}</span>
      <Pesquisa direcao={direcao} />
      {podeCriar && (
        <details className="criar">
          <summary>+ Criar</summary>
          <div className="criar-menu">
            {CRIAR.map((c) => <Link key={c.href} href={c.href}>{c.label}</Link>)}
          </div>
        </details>
      )}
    </>
  );
}
