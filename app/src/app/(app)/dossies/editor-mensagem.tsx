"use client";

import { useState } from "react";

type Modelo = { id: string; titulo: string; texto: string };

export function EditorMensagem({ modelos, modeloInicial, telemovel, email }: {
  modelos: Modelo[];
  modeloInicial?: string;
  telemovel: string | null;
  email: string | null;
}) {
  const [modeloId, setModeloId] = useState(modeloInicial ?? "");
  const [texto, setTexto] = useState(() => modelos.find(m => m.id === modeloInicial)?.texto ?? "");
  const corpo = encodeURIComponent(texto);
  const numero = telemovel?.replace(/\D/g, "").replace(/^00/, "") ?? "";
  const local = numero.length === 9 && !/^(\+|00)/.test(telemovel?.trim() ?? "");
  const whatsapp = numero.length >= 8 ? (local ? `351${numero}` : numero) : null;
  return (
    <div className="form-seccoes">
      {modelos.length > 0 && (
        <label className="campo cheio">Modelo
          <select value={modeloId} onChange={e => {
            setModeloId(e.target.value);
            setTexto(modelos.find(m => m.id === e.target.value)?.texto ?? "");
          }}>
            <option value="">Mensagem livre</option>
            {modelos.map(modelo => <option key={modelo.id} value={modelo.id}>{modelo.titulo}</option>)}
          </select>
        </label>
      )}
      <label className="campo cheio">Mensagem
        <textarea rows={5} maxLength={10000} value={texto} onChange={e => setTexto(e.target.value)} />
      </label>
      <div className="campo cheio dossie-linha">
        {whatsapp && (
          <a className="dossie-botao" href={`https://wa.me/${whatsapp}?text=${corpo}`} target="_blank" rel="noopener noreferrer">Abrir WhatsApp</a>
        )}
        {email && <a className="dossie-botao" href={`mailto:${encodeURIComponent(email)}?body=${corpo}`}>Abrir email</a>}
        {!whatsapp && !email && <p>O cliente ainda não tem contactos na ficha.</p>}
      </div>
    </div>
  );
}
