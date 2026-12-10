"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, type ReactNode } from "react";

export function Painel({ titulo, fechar, children }: { titulo: string; fechar: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  const router = useRouter();
  useEffect(() => {
    const dialogo = ref.current;
    if (dialogo && !dialogo.open) dialogo.showModal();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={id}
      onCancel={(event) => {
        event.preventDefault();
        router.replace(fechar, { scroll: false });
      }}
      className="fixed inset-y-0 right-0 m-0 ml-auto h-dvh max-h-dvh w-full max-w-[620px] overflow-y-auto border-l border-line bg-surface p-4 text-ink backdrop:bg-black/30"
    >
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 id={id}>{titulo}</h2>
        <Link href={fechar} replace scroll={false} className="grid size-10 place-items-center text-xl" aria-label="Fechar">×</Link>
      </div>
      {children}
    </dialog>
  );
}
