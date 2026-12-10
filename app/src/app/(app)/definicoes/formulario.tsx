"use client";

import { type FormEvent, type ReactNode, useState, useTransition } from "react";

type Resultado = { erro?: string; mensagem?: string };

export function Formulario({ acao, botao, children }: {
  acao: (dados: FormData) => Promise<Resultado>;
  botao: string;
  children: ReactNode;
}) {
  const [estado, setEstado] = useState<Resultado>({});
  const [pendente, iniciar] = useTransition();

  function guardar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pendente) return;

    const dados = new FormData(event.currentTarget);
    iniciar(async () => {
      setEstado({});
      try {
        setEstado(await acao(dados));
      } catch {
        setEstado({ erro: "Não foi possível guardar. Tente novamente." });
      }
    });
  }

  return (
    <form method="post" className="rounded-lg bg-surface p-4 shadow-elev" onSubmit={guardar}>
      <fieldset className="form-seccoes min-w-0" disabled={pendente}>
        {children}
        {estado.erro && <p role="alert" className="campo cheio !text-red">{estado.erro}</p>}
        {estado.mensagem && <p role="status" className="campo cheio !text-ok">{estado.mensagem}</p>}
        <div className="rodape-form">
          <button type="submit">{pendente ? "A guardar…" : botao}</button>
        </div>
      </fieldset>
    </form>
  );
}
