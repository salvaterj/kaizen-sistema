import type { Prisma } from "@prisma/client";
import { guardarDossie } from "./actions";
import { data, selecao, type ListasDossie } from "./lib";

type Evento = Prisma.EventoGetPayload<{ select: typeof selecao }>;
type Opcao = { id: string; nome: string };

export function Formulario({ evento, clientes, membros, listas }: { evento?: Evento; clientes: Opcao[]; membros: Opcao[]; listas: ListasDossie }) {
  const valor = (nome: keyof Evento) => String(evento?.[nome] ?? "");
  const campo = (nome: keyof Evento, label: string, tipo = "text", cheio = false) => (
    <label className={`campo ${cheio ? "cheio" : ""}`}>{label}<input name={nome} type={tipo} defaultValue={valor(nome)} /></label>
  );
  const area = (nome: keyof Evento, label: string) => (
    <label className="campo cheio">{label}<textarea name={nome} rows={3} defaultValue={valor(nome)} /></label>
  );
  // O valor guardado mantém-se visível mesmo que entretanto tenha saído da lista.
  const lista = (nome: keyof Evento, label: string, opcoes: string[]) => {
    const atual = valor(nome);
    const todas = atual && !opcoes.includes(atual) ? [atual, ...opcoes] : opcoes;
    return (
      <label className="campo">{label}
        <select name={nome} defaultValue={atual}><option value="">—</option>{todas.map((o) => <option key={o} value={o}>{o}</option>)}</select>
      </label>
    );
  };
  const pessoa = (nome: "chefId" | "prospectouId", label: string) => (
    <label className="campo">{label}
      <select name={nome} defaultValue={evento?.[nome] ?? ""}><option value="">— ninguém —</option>{membros.map((m) => <option key={m.id} value={m.id}>{m.nome}</option>)}</select>
    </label>
  );
  return (
    <form action={guardarDossie} className="form-seccoes">
      {evento && <input type="hidden" name="id" value={evento.id} />}
      <h3 className="grupo">Cliente e contacto</h3>
      <label className="campo">Cliente *
        <select name="clienteId" required defaultValue={evento?.clienteId ?? ""}><option value="">Escolher cliente…</option>{clientes.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}</select>
      </label>
      {pessoa("prospectouId", "Quem prospectou")}
      {lista("meioContato", "Meio de contacto", listas.meioContato)}
      <h3 className="grupo">Quando e onde</h3>
      <label className="campo">Data (início) *<input className="" type="date" name="dataInicio" required defaultValue={evento ? data(evento.dataInicio) : ""} /></label>
      <label className="campo">Data de fim (estadias de vários dias)<input type="date" name="dataFim" defaultValue={evento ? data(evento.dataFim) : ""} /></label>
      {lista("horario", "Horário", listas.horario)}
      {campo("hora", "Hora de início", "time")}
      {campo("endereco", "Endereço", "text", true)}
      {campo("cidade", "Cidade / localidade")}
      {campo("codigoPostal", "Código postal")}
      <h3 className="grupo">O evento</h3>
      {lista("ocasiao", "Ocasião", listas.ocasiao)}
      {campo("pessoas", "Nº de pessoas", "number")}
      {lista("lingua", "Língua do serviço", listas.lingua)}
      {pessoa("chefId", "Chef responsável")}
      {area("menuVendido", "Menu vendido")}
      {area("restricoes", "Restrições / alergias deste evento (vazio = usa as da ficha do cliente)")}
      <h3 className="grupo">Operação</h3>
      {area("equipamentos", "Equipamentos")}
      {area("obsFnb", "Observações de cozinha")}
      {area("itinerario", "Itinerário (uma linha por momento, ex.: “12:30 Canapés”)")}
      {area("obsOperacao", "Observações de operação")}
      <h3 className="grupo">Fase</h3>
      <label className="campo">Fase do dossiê
        <select name="fase" defaultValue={evento?.fase ?? "CONFIRMADO"}><option value="PRE_DOSSIE">Pré-dossiê</option><option value="CONFIRMADO">Confirmado</option><option value="CANCELADO">Cancelado</option></select>
      </label>
      <div className="rodape-form">
        <a href={evento ? `/dossies/${evento.id}` : "/dossies"}>Cancelar</a>
        <button type="submit">{evento ? "Guardar alterações" : "Guardar dossiê"}</button>
      </div>
    </form>
  );
}
