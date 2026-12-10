"use client";
import { useState } from "react";
export function Copiar({ texto }: { texto: string }) {
  const [estado, setEstado] = useState("");
  async function copiar() { try { await navigator.clipboard.writeText(texto); setEstado("Copiado."); } catch { setEstado("Não foi possível copiar; selecione e copie o texto manualmente."); } }
  return <div><button type="button" onClick={copiar} className="rounded border px-3 py-1 text-sm">Copiar texto</button><span role="status" className="ml-2 text-sm">{estado}</span></div>;
}
