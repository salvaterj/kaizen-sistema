"use client";

import { useState } from "react";

export function Copiar({ texto, disabled }: { texto: string; disabled?: boolean }) {
  const [estado, setEstado] = useState<{ texto: string; mensagem: string } | null>(null);

  async function copiar() {
    try {
      await navigator.clipboard.writeText(texto);
      setEstado({ texto, mensagem: "Texto copiado." });
    } catch {
      setEstado({ texto, mensagem: "Selecione e copie o texto manualmente." });
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        className="min-h-11 rounded-md border border-line px-3 hover:bg-sunk disabled:opacity-60"
        disabled={disabled || !texto.trim()}
        onClick={copiar}
      >
        Copiar texto
      </button>
      <span role="status" className="text-sm text-muted">{estado?.texto === texto && estado.mensagem}</span>
    </div>
  );
}
