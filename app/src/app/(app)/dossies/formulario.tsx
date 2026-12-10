import type { InputHTMLAttributes } from "react";
import Link from "next/link";
import { guardarDossie } from "./actions";
import { data, urlDossie, type ListasDossie } from "./lib";

export type Opcao = { id: string; nome: string };

type Comercial = {
  id: string;
  clienteId: string;
  prospectouId: string | null;
  meioContato: string | null;
  dataInicio: Date;
  dataFim: Date | null;
  horario: string | null;
  hora: string | null;
  endereco: string | null;
  cidade: string | null;
  codigoPostal: string | null;
  ocasiao: string | null;
  pessoas: number | null;
  lingua: string | null;
  menuVendido: string | null;
  restricoes: string | null;
  fase: string;
  valorVendido: { toString(): string } | null;
  travelFee: { toString(): string } | null;
  valorSinal: { toString(): string } | null;
  taxaIva: { toString(): string };
  dataSinal: Date | null;
  dataPagoFinal: Date | null;
  comFatura: boolean;
  sinalRecebido: boolean;
  pagoFinal: boolean;
};

export function Campo({ label, cheio = false, ...input }: InputHTMLAttributes<HTMLInputElement> & { label: string; cheio?: boolean }) {
  return (
    <label className={cheio ? "campo cheio" : "campo"}>
      {label}
      <input maxLength={5000} {...input} />
    </label>
  );
}

export function Area({ nome, label, valor, cheio = true }: { nome: string; label: string; valor?: string | null; cheio?: boolean }) {
  return (
    <label className={cheio ? "campo cheio" : "campo"}>
      {label}
      <textarea name={nome} rows={3} maxLength={5000} defaultValue={valor ?? ""} />
    </label>
  );
}

export function Escolha({ nome, label, opcoes, atual, vazio, required }: {
  nome: string;
  label: string;
  opcoes: Opcao[];
  atual?: string | null;
  vazio?: string;
  required?: boolean;
}) {
  return (
    <label className="campo">
      {label}
      <select name={nome} defaultValue={atual ?? ""} required={required}>
        {vazio !== undefined && <option value="">{vazio}</option>}
        {opcoes.map(o => <option key={o.id} value={o.id}>{o.nome}</option>)}
      </select>
    </label>
  );
}

export function Opcoes({ nome, label, opcoes, selecionados }: { nome: string; label: string; opcoes: Opcao[]; selecionados: string[] }) {
  return (
    <fieldset className="campo cheio">
      <legend>{label}</legend>
      {opcoes.length ? (
        <div className="dossie-opcoes">
          {opcoes.map(o => (
            <label className="dossie-check" key={o.id}>
              <input name={nome} value={o.id} type="checkbox" defaultChecked={selecionados.includes(o.id)} />
              {o.nome}
            </label>
          ))}
        </div>
      ) : <p>Sem registos disponíveis.</p>}
    </fieldset>
  );
}

export function Caixa({ nome, label, marcado }: { nome: string; label: string; marcado?: boolean }) {
  return (
    <label className="campo dossie-check">
      <input name={nome} type="checkbox" defaultChecked={marcado} />
      {label}
    </label>
  );
}

export function Rodape({ cancelar, guardar = "Guardar alterações" }: { cancelar: string; guardar?: string }) {
  return (
    <div className="rodape-form">
      <Link href={cancelar} prefetch={false}>Cancelar</Link>
      <button type="submit">{guardar}</button>
    </div>
  );
}

function Definicao({ nome, label, opcoes, atual }: { nome: string; label: string; opcoes: string[]; atual?: string | null }) {
  const valores = atual && !opcoes.includes(atual) ? [atual, ...opcoes] : opcoes;
  return <Escolha nome={nome} label={label} atual={atual} vazio="—" opcoes={valores.map(v => ({ id: v, nome: v }))} />;
}

export function Formulario({ evento, clientes, membros, listas, hoje, clienteInicial, membroInicial }: {
  evento?: Comercial;
  clientes: Opcao[];
  membros: Opcao[];
  listas: ListasDossie;
  hoje: Date;
  clienteInicial?: string;
  membroInicial: string;
}) {
  return (
    <form action={guardarDossie} className="form-seccoes">
      {evento && <input type="hidden" name="id" value={evento.id} />}
      <h3 className="grupo">Cliente e contacto</h3>
      <Escolha nome="clienteId" label="Cliente" opcoes={clientes} atual={evento?.clienteId ?? clienteInicial} vazio="Escolher cliente…" required />
      <Escolha nome="prospectouId" label="Quem fez a prospeção" opcoes={membros} atual={evento ? evento.prospectouId : membroInicial} vazio="—" />
      <Definicao nome="meioContato" label="Meio de contacto" opcoes={listas.meioContato} atual={evento?.meioContato} />

      <h3 className="grupo">Quando e onde</h3>
      <Campo name="dataInicio" label="Data de início" type="date" required defaultValue={data(evento?.dataInicio ?? hoje)} />
      <Campo name="dataFim" label="Data de fim (estadias de vários dias)" type="date" defaultValue={data(evento?.dataFim)} />
      <Definicao nome="horario" label="Horário" opcoes={listas.horario} atual={evento?.horario} />
      <Campo name="hora" label="Hora de início" type="time" defaultValue={evento?.hora ?? ""} />
      <Campo name="endereco" label="Morada" defaultValue={evento?.endereco ?? ""} cheio />
      <Campo name="cidade" label="Cidade / localidade" defaultValue={evento?.cidade ?? ""} />
      <Campo name="codigoPostal" label="Código postal" defaultValue={evento?.codigoPostal ?? ""} />

      <h3 className="grupo">O evento</h3>
      <Definicao nome="ocasiao" label="Ocasião" opcoes={listas.ocasiao} atual={evento?.ocasiao} />
      <Campo name="pessoas" label="Nº de pessoas" type="number" min={0} max={999999} defaultValue={evento?.pessoas ?? ""} />
      <Definicao nome="lingua" label="Língua do serviço" opcoes={listas.lingua} atual={evento?.lingua} />
      <Area nome="menuVendido" label="Menu vendido" valor={evento?.menuVendido} />
      <Area nome="restricoes" label="Restrições e alergias do evento (se vazio, usam-se as da ficha do cliente)" valor={evento?.restricoes} />

      <h3 className="grupo">Valores</h3>
      <Campo name="valorVendido" label="Valor vendido (€)" type="number" min={0} max={99999999.99} step="0.01" defaultValue={evento?.valorVendido?.toString()} />
      <Campo name="travelFee" label="Deslocação (€)" type="number" min={0} max={99999999.99} step="0.01" defaultValue={evento?.travelFee?.toString()} />
      <Caixa nome="comFatura" label="Com fatura" marcado={evento?.comFatura} />
      <Campo name="taxaIva" label="Taxa de IVA (%)" type="number" min={0} max={100} step="0.01" defaultValue={evento?.taxaIva.toString() ?? "23"} />
      <Caixa nome="sinalRecebido" label="Sinal recebido" marcado={evento?.sinalRecebido} />
      <Campo name="valorSinal" label="Valor do sinal (€)" type="number" min={0} max={99999999.99} step="0.01" defaultValue={evento?.valorSinal?.toString()} />
      <Campo name="dataSinal" label="Data do sinal" type="date" defaultValue={data(evento?.dataSinal)} />
      <Caixa nome="pagoFinal" label="Pagamento final recebido" marcado={evento?.pagoFinal} />
      <Campo name="dataPagoFinal" label="Data do pagamento final" type="date" defaultValue={data(evento?.dataPagoFinal)} />

      <h3 className="grupo">Fase</h3>
      <Escolha nome="fase" label="Fase do dossiê" atual={evento?.fase ?? "CONFIRMADO"} opcoes={[
        { id: "PRE_DOSSIE", nome: "Pré-dossiê" },
        { id: "CONFIRMADO", nome: "Confirmado" },
        { id: "CANCELADO", nome: "Cancelado" },
      ]} />
      <Rodape cancelar={evento ? urlDossie(evento.id, "comercial") : "/dossies"} guardar={evento ? undefined : "Criar dossiê"} />
    </form>
  );
}
