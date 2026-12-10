"use client";

import type { Papel } from "@prisma/client";
import { useActionState, useId, useState } from "react";

import { guardarMembro } from "./actions";
import { perfis, type Pessoa } from "./perfis";

export function Formulario({ membro }: { membro?: Pessoa }) {
  const [estado, guardar, pendente] = useActionState(guardarMembro, { erro: "" });
  const [nome, setNome] = useState(membro?.nome ?? "");
  const [email, setEmail] = useState(membro?.email ?? "");
  const [funcao, setFuncao] = useState(membro?.funcao ?? "");
  const [papel, setPapel] = useState<Papel>(membro?.papel ?? "EQUIPA");
  const [ativo, setAtivo] = useState(membro?.ativo ?? true);
  const descricao = useId();

  return (
    <form action={guardar} className="form-seccoes mt-3">
      {membro && <input type="hidden" name="id" value={membro.id} />}
      <div className="grupo">Identificação</div>
      <label className="campo">
        Nome
        <input name="nome" required maxLength={120} value={nome} onChange={(event) => setNome(event.currentTarget.value)} />
      </label>
      <label className="campo">
        Email de acesso
        <input name="email" type="email" required maxLength={254} value={email} onChange={(event) => setEmail(event.currentTarget.value)} />
      </label>
      <label className="campo">
        Função (opcional)
        <input name="funcao" maxLength={120} value={funcao} onChange={(event) => setFuncao(event.currentTarget.value)} />
      </label>

      <div className="grupo">Acesso</div>
      <label className="campo">
        Perfil de acesso
        <select name="papel" value={papel} aria-describedby={descricao} onChange={(event) => setPapel(event.currentTarget.value as Papel)}>
          {Object.entries(perfis).map(([valor, perfil]) => <option key={valor} value={valor}>{perfil.nome}</option>)}
        </select>
        <span id={descricao} className="mt-1 block">{perfis[papel].descricao}</span>
      </label>
      <label className="campo">
        Estado da conta
        <select name="ativo" value={ativo ? "on" : "off"} onChange={(event) => setAtivo(event.currentTarget.value === "on")}>
          <option value="on">Ativo</option>
          <option value="off">Inativo</option>
        </select>
      </label>
      {estado.erro && <p role="alert" className="campo cheio !text-red">{estado.erro}</p>}
      <div className="rodape-form">
        <button type="submit" disabled={pendente}>
          {pendente ? "A guardar…" : membro ? "Guardar alterações" : "Adicionar pessoa"}
        </button>
      </div>
    </form>
  );
}
