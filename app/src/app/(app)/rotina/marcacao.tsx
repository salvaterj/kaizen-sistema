"use client";

import { useFormStatus } from "react-dom";

export function Marcacao({ feito, tarefa }: { feito: boolean; tarefa: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      role="checkbox"
      aria-checked={feito}
      aria-label={tarefa}
      aria-busy={pending}
      disabled={pending}
      className="grid size-11 place-items-center md:size-8"
    >
      <span
        aria-hidden="true"
        className={`grid size-5 place-items-center rounded border ${feito ? "border-primary bg-primary text-on-primary" : "border-muted"}`}
      >
        {feito ? "✓" : ""}
      </span>
    </button>
  );
}
