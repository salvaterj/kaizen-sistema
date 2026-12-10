"use client";

import { useState, useTransition } from "react";
import { criarLinkSenha } from "./actions";

export function LinkSenha({ membroId, primeiroAcesso }: { membroId: string; primeiroAcesso: boolean }) {
  const [link, setLink] = useState("");
  const [erro, setErro] = useState("");
  const [copiado, setCopiado] = useState(false);
  const [pendente, iniciar] = useTransition();

  function gerar() {
    iniciar(async () => {
      setErro("");
      setCopiado(false);
      try {
        const resultado = await criarLinkSenha(membroId);
        if (resultado.token) {
          const url = new URL("/entrar/definir-senha", window.location.origin);
          url.hash = new URLSearchParams({ token: resultado.token }).toString();
          setLink(url.toString());
        } else {
          setLink("");
          setErro(resultado.erro ?? "Não foi possível criar o link.");
        }
      } catch {
        setLink("");
        setErro("Não foi possível criar o link. Tente novamente.");
      }
    });
  }

  async function copiar() {
    try {
      await navigator.clipboard.writeText(link);
      setErro("");
      setCopiado(true);
    } catch {
      setErro("Selecione e copie o link manualmente.");
    }
  }

  return (
    <section id={`acesso-${membroId}`} className="mt-7 scroll-mt-4 border-t border-line pt-4">
      <h3 className="secao-rotulo">{primeiroAcesso ? "Primeiro acesso" : "Reposição da palavra-passe"}</h3>
      <p className="mb-3 mt-1 text-sm text-muted">Cada novo link substitui o anterior e pode ser usado uma vez durante 24 horas.</p>
      <button type="button" className="min-h-11 rounded-md border border-line px-3 hover:bg-sunk" disabled={pendente} onClick={gerar}>
        {pendente ? "A gerar…" : primeiroAcesso ? "Gerar link de primeiro acesso" : "Gerar link de reposição"}
      </button>
      {link && !pendente && (
        <div className="mt-3">
          <p role="status" className="text-sm text-muted">{copiado ? "Link copiado." : "Link criado. Partilhe-o diretamente com a pessoa."}</p>
          <input
            aria-label={primeiroAcesso ? "Link de primeiro acesso" : "Link de reposição"}
            className="mt-2 w-full rounded-md bg-sunk p-2"
            readOnly
            value={link}
            onFocus={(event) => event.currentTarget.select()}
          />
          <button type="button" className="mt-2 min-h-11 rounded-md border border-line px-3 hover:bg-sunk" onClick={copiar}>Copiar link</button>
        </div>
      )}
      {erro && <p role="alert" className="mt-2 text-sm text-red">{erro}</p>}
    </section>
  );
}
