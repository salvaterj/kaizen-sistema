"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";

import { GRUPOS } from "./navegacao";
import { pesquisar, type Resultado } from "./pesquisa-actions";

/** Pesquisa rápida: secções (local) + clientes, dossiês e tarefas (servidor). Atalho ⌘/Ctrl K. */
export function Pesquisa({ direcao }: { direcao: boolean }) {
  const router = useRouter();
  const dialogo = useRef<HTMLDialogElement>(null);
  const [consulta, setConsulta] = useState("");
  const [remotos, setRemotos] = useState<Resultado[]>([]);
  const [, iniciar] = useTransition();

  const seccoes = useMemo(
    () => GRUPOS.flatMap((g) => g.itens).filter((i) => direcao || !i.direcao).map((i) => ({ href: i.href, titulo: i.label })),
    [direcao],
  );
  const termo = consulta.trim().toLowerCase();
  const locais = termo ? seccoes.filter((s) => s.titulo.toLowerCase().includes(termo)) : seccoes.slice(0, 6);

  function abrir() {
    dialogo.current?.showModal();
  }
  function fechar() {
    dialogo.current?.close();
    setConsulta("");
    setRemotos([]);
  }
  function ir(href: string) {
    fechar();
    router.push(href);
  }

  useEffect(() => {
    const aoTeclar = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        abrir();
      }
    };
    window.addEventListener("keydown", aoTeclar);
    return () => window.removeEventListener("keydown", aoTeclar);
  }, []);

  useEffect(() => {
    if (consulta.trim().length < 2) {
      setRemotos([]);
      return;
    }
    const espera = setTimeout(() => {
      iniciar(async () => setRemotos(await pesquisar(consulta)));
    }, 250);
    return () => clearTimeout(espera);
  }, [consulta]);

  return (
    <>
      <button type="button" className="pesquisar" onClick={abrir} aria-label="Pesquisar">
        <span>Pesquisar</span><kbd>⌘ / Ctrl K</kbd>
      </button>
      <dialog ref={dialogo} className="comandos" aria-label="Pesquisar" onClick={(e) => { if (e.target === e.currentTarget) fechar(); }}>
        <div className="comandos-cabeca">
          <input autoFocus type="search" value={consulta} onChange={(e) => setConsulta(e.target.value)} placeholder="Secções, clientes, dossiês ou tarefas" aria-label="Pesquisar" />
          <button type="button" onClick={fechar}>Fechar</button>
        </div>
        <div className="comandos-lista">
          {locais.map((s) => <button key={s.href} type="button" onClick={() => ir(s.href)}>{s.titulo}<small>Secção</small></button>)}
          {remotos.map((r) => <button key={r.href} type="button" onClick={() => ir(r.href)}>{r.titulo}<small>{r.tipo}</small></button>)}
          {termo.length >= 2 && !locais.length && !remotos.length && <p>Sem resultados.</p>}
        </div>
      </dialog>
    </>
  );
}
