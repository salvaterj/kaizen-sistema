"use client";

import { useEffect, useState } from "react";

export function Tema() {
  const [escuro, setEscuro] = useState(false);
  useEffect(() => {
    try {
      const salvo = localStorage.getItem("kaizen-tema") === "escuro";
      setEscuro(salvo);
      document.documentElement.dataset.theme = salvo ? "dark" : "light";
    } catch {
      document.documentElement.dataset.theme = "light";
    }
  }, []);
  return <button type="button" className="rounded-md px-3 py-2 text-sm text-muted hover:bg-sunk" onClick={() => {
    const proximo = !escuro;
    setEscuro(proximo);
    document.documentElement.dataset.theme = proximo ? "dark" : "light";
    try { localStorage.setItem("kaizen-tema", proximo ? "escuro" : "claro"); } catch { /* A escolha vale nesta sessão. */ }
  }}>{escuro ? "Tema claro" : "Tema escuro"}</button>;
}
