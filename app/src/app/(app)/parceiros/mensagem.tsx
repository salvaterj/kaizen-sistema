"use client";

import { useState } from "react";
import { Copiar } from "../modelos/copiar";
import { controlo, secundario } from "./estilos";

export function Mensagem({ texto, email, telefone }: { texto: string; email?: string | null; telefone?: string | null }) {
  const [rascunho, definirRascunho] = useState(texto);
  const numero = telefone?.replace(/\D/g, "").replace(/^00/, "");
  const destino = numero?.length === 9 ? `351${numero}` : numero;
  return (
    <div className="space-y-3">
      <label className="block">
        Texto da mensagem
        <textarea className={`${controlo} mt-1`} rows={6} value={rascunho} onChange={(evento) => definirRascunho(evento.target.value)} />
      </label>
      <div className="flex flex-wrap items-center gap-2">
        {destino && destino.length >= 8 && (
          <a className={secundario} href={`https://wa.me/${destino}?text=${encodeURIComponent(rascunho)}`} target="_blank" rel="noreferrer">Abrir WhatsApp</a>
        )}
        {email && (
          <a className={secundario} href={`mailto:${encodeURIComponent(email)}?body=${encodeURIComponent(rascunho)}`}>Abrir email</a>
        )}
        <Copiar texto={rascunho} />
      </div>
    </div>
  );
}
