"use client";

import { useEffect, useState, useTransition } from "react";

export function Apagar({ acao, mensagem }: { acao: (form: FormData) => void | Promise<void>; mensagem: string }) {
  return (
    <button
      type="submit"
      formAction={acao}
      formNoValidate
      className="apagar-registo"
      onClick={(evento) => {
        if (!window.confirm(mensagem)) evento.preventDefault();
      }}
    >
      Apagar
    </button>
  );
}

type TipoCampo =
  | { tipo: "check"; inicial: boolean }
  | { tipo: "select"; inicial: string; opcoes: readonly string[] }
  | { tipo: "numero"; inicial: string };

export function CampoRapido({ acao, rotulo, ...campo }: TipoCampo & {
  acao: (valor: string) => Promise<boolean>;
  rotulo: string;
}) {
  const inicial = String(campo.inicial);
  const [valor, definirValor] = useState(inicial);
  const [erro, definirErro] = useState(false);
  const [pendente, iniciar] = useTransition();

  useEffect(() => definirValor(inicial), [inicial]);

  function guardar(novo: string) {
    definirValor(novo);
    definirErro(false);
    if (novo === inicial) return;
    iniciar(async () => {
      const guardado = await acao(novo).catch(() => false);
      if (!guardado) {
        definirValor(inicial);
        definirErro(true);
      }
    });
  }

  return (
    <div aria-busy={pendente}>
      {campo.tipo === "check" && (
        <input
          type="checkbox"
          aria-label={rotulo}
          className="size-4 accent-primary"
          checked={valor === "true"}
          disabled={pendente}
          onChange={(evento) => guardar(String(evento.currentTarget.checked))}
        />
      )}
      {campo.tipo === "select" && (
        <select
          aria-label={rotulo}
          className="rounded-md border border-line bg-surface px-2 py-1"
          value={valor}
          disabled={pendente}
          onChange={(evento) => guardar(evento.currentTarget.value)}
        >
          <option value="">—</option>
          {valor && !campo.opcoes.includes(valor) && <option>{valor}</option>}
          {campo.opcoes.map((opcao) => <option key={opcao}>{opcao}</option>)}
        </select>
      )}
      {campo.tipo === "numero" && (
        <input
          type="number"
          min={0}
          max={999999}
          step={1}
          aria-label={rotulo}
          className="w-20 rounded-md border border-line bg-surface px-2 py-1"
          value={valor}
          disabled={pendente}
          onChange={(evento) => definirValor(evento.currentTarget.value)}
          onBlur={(evento) => {
            if (evento.currentTarget.validity.valid && !evento.currentTarget.validity.badInput) {
              guardar(evento.currentTarget.value);
            } else {
              definirValor(inicial);
              definirErro(true);
            }
          }}
          onKeyDown={(evento) => {
            if (evento.key === "Enter") evento.currentTarget.blur();
          }}
        />
      )}
      {erro && <span role="alert" className="block text-xs text-red">Não foi possível guardar.</span>}
    </div>
  );
}
