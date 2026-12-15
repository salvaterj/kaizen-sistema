"use client";

import { useEffect, useState } from "react";
import { useFormStatus } from "react-dom";
import { definirSenha } from "./actions";

function Guardar() {
  const { pending } = useFormStatus();
  return <button disabled={pending} className="mt-2 min-h-11 rounded-md bg-primary text-on-primary disabled:opacity-60">{pending ? "A guardar…" : "Guardar senha"}</button>;
}

export function FormularioSenha({ tokenInicial }: { tokenInicial?: string }) {
  const [token, setToken] = useState(tokenInicial ?? "");
  const [carregou, setCarregou] = useState(!!tokenInicial);

  useEffect(() => {
    if (!tokenInicial) setToken(new URLSearchParams(window.location.hash.slice(1)).get("token") ?? "");
    setCarregou(true);
  }, [tokenInicial]);

  if (!carregou) return <p className="mt-4 text-sm text-muted">A abrir o link…</p>;
  if (!token) return <p role="alert" className="mt-4">Este link é inválido ou expirou. Peça outro à direção.</p>;
  return <form action={definirSenha} className="mt-5 flex flex-col gap-3">
    <input type="hidden" name="token" value={token} />
    <label htmlFor="senha">Nova senha</label>
    <input id="senha" name="senha" type="password" minLength={12} maxLength={256} required autoComplete="new-password" className="min-h-11 rounded-md bg-sunk px-3" />
    <label htmlFor="confirmacao">Confirmar senha</label>
    <input id="confirmacao" name="confirmacao" type="password" minLength={12} maxLength={256} required autoComplete="new-password" className="min-h-11 rounded-md bg-sunk px-3" />
    <Guardar />
  </form>;
}
