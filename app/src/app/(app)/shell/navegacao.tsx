"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/", label: "Hoje", icon: "hoje" },
  { href: "/tarefas", label: "Tarefas", icon: "tarefas" },
  { href: "/calendario", label: "Calendário", icon: "calendario" },
  { href: "/dossies", label: "Dossiês", icon: "dossies" },
  { href: "/clientes", label: "Clientes", icon: "clientes" },
  { href: "/pipeline", label: "Pipeline", icon: "pipeline" },
  { href: "/datas", label: "Datas especiais", icon: "calendario" },
  { href: "/parceiros", label: "Parceiros", icon: "clientes" },
  { href: "/fornecedores", label: "Fornecedores", icon: "clientes" },
  { href: "/relacionamento", label: "Relacionamento", icon: "clientes" },
  { href: "/ocorrencias", label: "Ocorrências", icon: "tarefas" },
  { href: "/rotina", label: "Rotina", icon: "tarefas" },
  { href: "/modelos", label: "Mensagens", icon: "mensagens" },
  { href: "/metas", label: "Metas", icon: "metas", direcao: true },
  { href: "/custos", label: "Custos", icon: "custos", direcao: true },
  { href: "/definicoes", label: "Definições", icon: "tarefas", direcao: true },
  { href: "/equipa", label: "Equipa", icon: "equipa", direcao: true },
] as const;

function Icon({ name }: { name: string }) {
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
    {name === "hoje" && <><path d="m3 10 9-7 9 7v10H3z" /><path d="M9 20v-6h6v6" /></>}
    {name === "tarefas" && <><rect x="4" y="3" width="16" height="18" rx="2" /><path d="m8 9 1.5 1.5L12 8M14 10h3M8 16h9" /></>}
    {name === "calendario" && <><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4M17 3v4M3 10h18"/></>}
    {name === "pipeline" && <><path d="M4 4h4v16H4zM10 4h4v11h-4zM16 4h4v7h-4z"/></>}
    {name === "mensagens" && <><path d="M4 4h16v12H8l-4 4zM8 8h8M8 12h6"/></>}
    {name === "metas" && <><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="1"/></>}
    {name === "dossies" && <><rect x="4" y="4" width="16" height="17" rx="2" /><path d="M8 4V2h8v2M8 10h8M8 14h8" /></>}
    {name === "custos" && <><circle cx="12" cy="12" r="9" /><path d="M15 8h-3a3 3 0 0 0 0 8h3M7 11h7M7 13h7" /></>}
    {name === "clientes" && <><circle cx="9" cy="8" r="3" /><path d="M3 20v-2a6 6 0 0 1 12 0v2M16 5a3 3 0 0 1 0 6M17 14a5 5 0 0 1 4 5v1" /></>}
    {name === "equipa" && <><circle cx="12" cy="8" r="3" /><path d="M6 20v-2a6 6 0 0 1 12 0v2M5 5a3 3 0 0 0 0 6M19 5a3 3 0 0 1 0 6M3 14a5 5 0 0 0-1 3M21 14a5 5 0 0 1 1 3" /></>}
  </svg>;
}

export function Navegacao({ direcao, leitura }: { direcao: boolean; leitura: boolean }) {
  const pathname = usePathname();
  const visiveis = links.filter(link => (!("direcao" in link) || direcao) && (!leitura || ["/tarefas", "/dossies", "/clientes", "/calendario"].includes(link.href)));
  const renderLink = (link: typeof links[number], secundaria = false) => {
    const active = link.href === "/" ? pathname === "/" : pathname === link.href || pathname.startsWith(`${link.href}/`);
    return <Link key={link.href} href={link.href} className={secundaria ? "nav-secondary" : undefined} aria-current={active ? "page" : undefined}>
      <Icon name={link.icon} /><span>{link.label}</span>
    </Link>;
  };
  return <nav className="shell-nav" aria-label="Navegação principal">
    {visiveis.map((link, index) => renderLink(link, index >= 4))}
    {visiveis.length > 4 && <details className="nav-more">
      <summary aria-label="Mais secções"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M4 6h16M4 12h16M4 18h16" /></svg><span>Mais</span></summary>
      <div className="nav-more-menu">{visiveis.slice(4).map(link => <Link key={link.href} href={link.href}>{link.label}</Link>)}</div>
    </details>}
  </nav>;
}
