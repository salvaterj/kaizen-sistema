"use client";

import { useState, useTransition } from "react";
import { criarLinkSenha } from "./actions";

export function LinkSenha({ membroId }: { membroId: string }) {
  const [link, setLink] = useState("");
  const [erro, setErro] = useState("");
  const [copiado, setCopiado] = useState(false);
  const [pendente, iniciar] = useTransition();

  return (
    <div className="mt-5 border-t border-line pt-4">
      <button type="button" className="rounded-md border border-line px-3 py-2" disabled={pendente} onClick={() => iniciar(async () => {
        setLink(""); setErro(""); setCopiado(false);
        try {
          const resultado = await criarLinkSenha(membroId);
          if (resultado.token) setLink(`${window.location.origin}/entrar/definir-senha#token=${resultado.token}`);
          else setErro(resultado.erro ?? "Não foi possível criar o link.");
        } catch { setErro("Não foi possível criar o link. Tente novamente."); }
      })}>{pendente ? "A gerar…" : "Gerar link de senha"}</button>
      {erro && <p role="alert" className="mt-2 text-red">{erro}</p>}
      {link && <div className="mt-3">
        <p className="text-sm text-muted">Envie este link pelo WhatsApp. É válido por 24 horas e pode ser usado uma vez.</p>
        <input aria-label="Link de senha" className="mt-2 w-full rounded-md bg-sunk p-2" readOnly value={link} onFocus={(e) => e.currentTarget.select()} />
        <button type="button" className="mt-2 rounded-md border border-line px-3 py-2" onClick={async () => {
          try { await navigator.clipboard.writeText(link); setCopiado(true); } catch { setErro("Selecione e copie o link acima."); }
        }}>{copiado ? "Copiado" : "Copiar link"}</button>
      </div>}
    </div>
  );
}
