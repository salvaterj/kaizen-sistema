"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type DragEvent, type ReactNode } from "react";
import { moverOportunidade } from "./actions";
import { etapas, urlPipeline } from "./lib";
import "./pipeline.css";

export function Quadro({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [arrastado, setArrastado] = useState<{ id: string; etapa: string } | null>(null);
  const [destino, setDestino] = useState<string>();
  const [aMover, iniciarMovimento] = useTransition();

  function coluna(event: DragEvent) {
    return (event.target as HTMLElement).closest<HTMLElement>("[data-etapa-destino]");
  }

  return (
    <div
      className="pipeline-quadro"
      role="region"
      aria-label="Quadro de oportunidades"
      tabIndex={0}
      aria-busy={aMover}
      data-destino={destino}
      onDragStart={(event) => {
        const cartao = (event.target as HTMLElement).closest<HTMLElement>("[data-lead]");
        if (!cartao || aMover) {
          event.preventDefault();
          return;
        }
        const { lead, etapa } = cartao.dataset;
        if (!lead || !etapa) return;
        event.dataTransfer.effectAllowed = "move";
        event.dataTransfer.setData("text/plain", lead);
        setArrastado({ id: lead, etapa });
      }}
      onDragOver={(event) => {
        const etapa = coluna(event)?.dataset.etapaDestino;
        if (!arrastado || !etapa || arrastado.etapa === etapa) return;
        event.preventDefault();
        event.dataTransfer.dropEffect = "move";
        setDestino(etapa);
      }}
      onDragLeave={(event) => {
        const atual = coluna(event);
        if (!atual?.contains(event.relatedTarget as Node | null)) setDestino(undefined);
      }}
      onDragEnd={() => {
        setArrastado(null);
        setDestino(undefined);
      }}
      onDrop={(event) => {
        const etapa = coluna(event)?.dataset.etapaDestino;
        setDestino(undefined);
        setArrastado(null);
        if (!arrastado || etapa === arrastado.etapa || !etapas.some((e) => e.id === etapa)) return;
        event.preventDefault();
        if (etapa === "PERDIDO") {
          router.push(urlPipeline({ perder: arrastado.id }), { scroll: false });
          return;
        }
        const form = new FormData();
        form.set("id", arrastado.id);
        form.set("de", arrastado.etapa);
        form.set("etapa", etapa!);
        iniciarMovimento(() => moverOportunidade(form));
      }}
    >
      {children}
    </div>
  );
}
