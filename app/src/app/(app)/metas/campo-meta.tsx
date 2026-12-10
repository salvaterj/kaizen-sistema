"use client";

import { useId, useState, useTransition } from "react";
import { guardarMeta } from "./actions";

export function CampoMeta({ ano, mes, campo, titulo, valor }: {
  ano: number;
  mes: number;
  campo: "faturacao" | "nServicos";
  titulo: string;
  valor: string;
}) {
  const idEstado = useId();
  const [rascunho, setRascunho] = useState<string | null>(null);
  const [estado, setEstado] = useState("");
  const [erro, setErro] = useState(false);
  const [pendente, iniciar] = useTransition();

  function guardar() {
    if (pendente || rascunho === null || rascunho === valor) return;
    iniciar(async () => {
      try {
        const resultado = await guardarMeta(ano, mes, campo, rascunho);
        if (resultado.erro) {
          setErro(true);
          setEstado(resultado.erro);
          return;
        }
        setRascunho(null);
        setEstado("Guardado");
      } catch {
        setErro(true);
        setEstado("Falha ao guardar. Saia do campo para tentar novamente.");
      }
    });
  }

  return (
    <>
      <input
        type="text"
        aria-label={titulo}
        aria-invalid={erro || undefined}
        aria-describedby={estado || pendente ? idEstado : undefined}
        inputMode={campo === "faturacao" ? "decimal" : "numeric"}
        className={`min-h-11 rounded-md border border-line bg-surface px-2 text-ink md:min-h-8 ${campo === "faturacao" ? "w-28" : "w-24"}`}
        maxLength={30}
        readOnly={pendente}
        value={rascunho ?? valor}
        onChange={(event) => {
          setRascunho(event.currentTarget.value);
          setErro(false);
          setEstado("");
        }}
        onBlur={guardar}
        onKeyDown={(event) => {
          if (event.key === "Enter") event.currentTarget.blur();
        }}
      />
      <span id={idEstado} role="status" className={erro ? "mt-1 block text-xs text-red" : "sr-only"}>
        {pendente ? "A guardar…" : estado}
      </span>
    </>
  );
}
