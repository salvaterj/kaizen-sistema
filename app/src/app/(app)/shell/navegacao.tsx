"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

type Chave =
  | "hoje" | "tarefas" | "calendario" | "dossies" | "pipeline" | "relacionamento" | "clientes" | "datas"
  | "parceiros" | "fornecedores" | "ocorrencias" | "rotina" | "modelos" | "custos" | "metas" | "definicoes" | "equipa";

type Item = { href: string; label: string; icon: Chave; direcao?: boolean };

/** Mesma organização e ordem do protótipo (NAV_GROUPS). Equipa fica com as Definições. */
export const GRUPOS: { titulo: string; itens: Item[] }[] = [
  { titulo: "O meu trabalho", itens: [
    { href: "/", label: "Hoje", icon: "hoje" },
    { href: "/tarefas", label: "Tarefas", icon: "tarefas" },
    { href: "/calendario", label: "Calendário", icon: "calendario" },
  ] },
  { titulo: "Eventos", itens: [
    { href: "/dossies", label: "Dossiês", icon: "dossies" },
    { href: "/pipeline", label: "Pipeline", icon: "pipeline" },
    { href: "/relacionamento", label: "Relacionamento", icon: "relacionamento" },
  ] },
  { titulo: "Pessoas", itens: [
    { href: "/clientes", label: "Clientes", icon: "clientes" },
    { href: "/datas", label: "Datas especiais", icon: "datas" },
    { href: "/parceiros", label: "Parceiros", icon: "parceiros" },
    { href: "/fornecedores", label: "Fornecedores", icon: "fornecedores" },
  ] },
  { titulo: "Operação", itens: [
    { href: "/ocorrencias", label: "Ocorrências", icon: "ocorrencias" },
    { href: "/rotina", label: "Rotina", icon: "rotina" },
    { href: "/modelos", label: "Mensagens", icon: "modelos" },
  ] },
  { titulo: "Direção", itens: [
    { href: "/custos", label: "Custos", icon: "custos", direcao: true },
    { href: "/metas", label: "Metas", icon: "metas", direcao: true },
    { href: "/definicoes", label: "Definições", icon: "definicoes", direcao: true },
    { href: "/equipa", label: "Equipa e acessos", icon: "equipa", direcao: true },
  ] },
];

/** Telemóvel: os 4 principais + "Mais" (como o protótipo). */
const MOVEL = ["/", "/calendario", "/dossies", "/clientes"];

// Ícones do protótipo (IC), em traço de 1.7.
const ICONES: Record<Chave, string> = {
  hoje: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  calendario: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  tarefas: '<path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>',
  dossies: '<path d="M9 3h6a1 1 0 0 1 1 1v2H8V4a1 1 0 0 1 1-1z"/><path d="M16 5h2a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h2"/><path d="M9 12h6M9 16h4"/>',
  pipeline: '<rect x="3" y="3" width="5" height="18" rx="1"/><rect x="10" y="3" width="5" height="12" rx="1"/><rect x="17" y="3" width="4" height="8" rx="1"/>',
  relacionamento: '<path d="M8 22h8M12 15v7M7 3h10l-1 7a4 4 0 0 1-8 0z"/>',
  clientes: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/>',
  datas: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7"/><path d="M7.5 8a2.5 2.5 0 0 1 0-5C11 3 12 8 12 8s1-5 4.5-5a2.5 2.5 0 0 1 0 5"/>',
  parceiros: '<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>',
  fornecedores: '<path d="M1 4h14v12H1z"/><path d="M15 8h4l3 3v5h-7z"/><circle cx="5.5" cy="18.5" r="2"/><circle cx="18.5" cy="18.5" r="2"/>',
  custos: '<path d="M4 10h11M4 14h8"/><path d="M19 6.5A7.5 7.5 0 0 0 13.6 4 8 8 0 0 0 6 12a8 8 0 0 0 7.6 8c2.1 0 4-.9 5.4-2.5"/>',
  ocorrencias: '<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/>',
  metas: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>',
  rotina: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  modelos: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
  definicoes: '<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>',
  equipa: '<circle cx="12" cy="8" r="3"/><path d="M6 20v-2a6 6 0 0 1 12 0v2M5 5a3 3 0 0 0 0 6M19 5a3 3 0 0 1 0 6"/>',
};

function Icone({ nome }: { nome: Chave }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" dangerouslySetInnerHTML={{ __html: ICONES[nome] }} />
  );
}

function ativo(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

export function Navegacao({ direcao, leitura }: { direcao: boolean; leitura: boolean }) {
  const pathname = usePathname();
  const permitido = (i: Item) => (!i.direcao || direcao) && (!leitura || ["/tarefas", "/dossies", "/clientes", "/calendario"].includes(i.href));
  const grupos = GRUPOS.map((g) => ({ ...g, itens: g.itens.filter(permitido) })).filter((g) => g.itens.length > 0);
  const todos = grupos.flatMap((g) => g.itens);
  const principais = todos.filter((i) => MOVEL.includes(i.href));
  const resto = todos.filter((i) => !MOVEL.includes(i.href));
  const noResto = resto.some((i) => ativo(pathname, i.href));

  const link = (i: Item, extra?: string) => (
    <Link key={i.href} href={i.href} className={extra} aria-current={ativo(pathname, i.href) ? "page" : undefined}>
      <Icone nome={i.icon} /><span>{i.label}</span>
    </Link>
  );

  return (
    <nav className="shell-nav" aria-label="Navegação principal">
      {/* Computador: grupos com cabeçalho */}
      <div className="nav-desktop">
        {grupos.map((g) => (
          <div key={g.titulo} className="nav-grupo">
            <div className="nav-titulo">{g.titulo}</div>
            {g.itens.map((i) => link(i))}
          </div>
        ))}
      </div>
      {/* Telemóvel: 4 principais + Mais */}
      <div className="nav-mobile">
        {principais.map((i) => link(i))}
        {resto.length > 0 && (
          <details className="nav-more">
            <summary aria-label="Mais secções" data-ativo={noResto ? "sim" : undefined}>
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"><path d="M4 6h16M4 12h16M4 18h16" /></svg>
              <span>Mais</span>
            </summary>
            <div className="nav-more-menu">
              {grupos.map((g) => {
                const itens = g.itens.filter((i) => !MOVEL.includes(i.href));
                return itens.length ? (
                  <div key={g.titulo}>
                    <div className="nav-titulo">{g.titulo}</div>
                    {itens.map((i) => <Link key={i.href} href={i.href} aria-current={ativo(pathname, i.href) ? "page" : undefined}>{i.label}</Link>)}
                  </div>
                ) : null;
              })}
            </div>
          </details>
        )}
      </div>
    </nav>
  );
}
