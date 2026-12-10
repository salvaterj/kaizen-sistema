import type { Convidado } from "@prisma/client";
import { Apagar } from "../parceiros/comandos";
import { Rodape, SelecaoLista } from "../parceiros/elementos";
import { dataInput } from "../parceiros/lib";
import { apagarConvidado, apagarEvento, guardarConvidado, guardarEvento } from "./actions";
import { CONFIRMACOES, detalheEvento } from "./resumo";

type Evento = { id: string; nome: string; data: Date | null; notas: string | null; orcamento?: { toString(): string } | null };
type Opcao = { id: string; nome: string };

export function EventoForm({ evento, direcao, voltar }: { evento?: Evento; direcao: boolean; voltar: string }) {
  return (
    <form action={guardarEvento} className="form-seccoes">
      {evento && <input type="hidden" name="id" value={evento.id} />}
      <h3 className="grupo">Informações do evento</h3>
      <label className="campo cheio">Nome do evento<input name="nome" required maxLength={200} defaultValue={evento?.nome} /></label>
      <label className="campo">Data<input name="data" type="date" defaultValue={dataInput(evento?.data)} /></label>
      {direcao && (
        <label className="campo">
          Orçamento (€)
          <input name="orcamento" type="number" min="0" max="99999999.99" step="0.01" defaultValue={evento?.orcamento?.toString() ?? ""} />
        </label>
      )}
      <label className="campo cheio">Notas<textarea name="notas" maxLength={5000} defaultValue={evento?.notas ?? ""} /></label>
      <Rodape voltar={voltar}>
        {evento && <Apagar acao={apagarEvento} mensagem="Apagar este evento e todos os seus convidados?" />}
      </Rodape>
    </form>
  );
}

export function ConvidadoForm({ eventoId, convidado, clientes, parceiros, tipos }: {
  eventoId: string;
  convidado?: Convidado;
  clientes: Opcao[];
  parceiros: Opcao[];
  tipos: string[];
}) {
  return (
    <form action={guardarConvidado.bind(null, eventoId)} className="form-seccoes">
      {convidado && <input type="hidden" name="id" value={convidado.id} />}
      <h3 className="grupo">Identificação</h3>
      <label className="campo">
        Tipo de convidado
        <SelecaoLista nome="tipo" opcoes={tipos} valor={convidado ? convidado.tipo : tipos.find((tipo) => tipo === "Cliente")} />
      </label>
      <label className="campo">
        Cliente
        <select name="clienteId" defaultValue={convidado?.clienteId ?? ""}>
          <option value="">Sem cliente</option>
          {clientes.map((cliente) => <option key={cliente.id} value={cliente.id}>{cliente.nome}</option>)}
        </select>
      </label>
      <label className="campo">
        Parceiro
        <select name="parceiroId" defaultValue={convidado?.parceiroId ?? ""}>
          <option value="">Sem parceiro</option>
          {parceiros.map((parceiro) => <option key={parceiro.id} value={parceiro.id}>{parceiro.nome}</option>)}
        </select>
      </label>
      <label className="campo">Nome (se não for cliente nem parceiro)<input name="nome" maxLength={200} defaultValue={convidado?.nome ?? ""} /></label>
      <h3 className="grupo">Convite e acompanhamento</h3>
      <label className="campo">Nº de pessoas<input type="number" name="pessoas" min="0" max="999999" defaultValue={convidado ? convidado.pessoas ?? "" : 2} /></label>
      <label className="campo">Confirmação<SelecaoLista nome="confirmado" opcoes={CONFIRMACOES} valor={convidado?.confirmado} vazio="Por confirmar" /></label>
      <label className="campo campo-check"><input type="checkbox" name="conviteEnviado" defaultChecked={convidado?.conviteEnviado} /> Convite enviado</label>
      <label className="campo campo-check"><input type="checkbox" name="followUpFeito" defaultChecked={convidado?.followUpFeito} /> Follow-up feito</label>
      <label className="campo cheio">Notas<textarea name="notas" maxLength={5000} defaultValue={convidado?.notas ?? ""} /></label>
      <Rodape voltar={detalheEvento(eventoId)}>
        {convidado && <Apagar acao={apagarConvidado.bind(null, eventoId)} mensagem="Retirar este convidado do evento?" />}
      </Rodape>
    </form>
  );
}
