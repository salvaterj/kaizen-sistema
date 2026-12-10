"use client";

import { useState } from "react";
import { AVULSO } from "./filtros";

export function EscolherFornecedor({ lista, inicial, avulso }: {
  lista: { id: string; nome: string }[];
  inicial: string;
  avulso: string;
}) {
  const [fornecedor, definirFornecedor] = useState(inicial);
  return (
    <>
      <label className="campo">
        Fornecedor
        <select name="fornecedorId" value={fornecedor} onChange={(evento) => definirFornecedor(evento.target.value)}>
          <option value="">Sem fornecedor</option>
          <option value={AVULSO}>Fornecedor avulso</option>
          {lista.map((item) => <option key={item.id} value={item.id}>{item.nome}</option>)}
        </select>
      </label>
      <label className="campo" hidden={fornecedor !== AVULSO}>
        Nome do fornecedor avulso
        <input name="fornecedorAvulso" defaultValue={avulso} maxLength={120} required={fornecedor === AVULSO} disabled={fornecedor !== AVULSO} />
      </label>
    </>
  );
}
