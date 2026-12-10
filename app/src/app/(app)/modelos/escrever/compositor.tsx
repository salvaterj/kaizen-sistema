"use client";

import { useState, useTransition } from "react";

import { obterDestinatario } from "../actions";
import { Copiar } from "../copiar";
import { numeroWhatsApp, preencherMensagem, type Destinatario } from "../mensagem";

type Opcao = { id: string; nome: string };
type Modelo = { id: string; titulo: string; texto: string };

export function Compositor({ modelos, clientes, parceiros, modeloInicial, destinatarioInicial }: {
  modelos: Modelo[];
  clientes: Opcao[];
  parceiros: Opcao[];
  modeloInicial?: string;
  destinatarioInicial: Destinatario | null;
}) {
  const modeloPadrao = modelos.find((modelo) => modelo.id === modeloInicial) ?? modelos[0];
  const [modeloId, setModeloId] = useState(modeloPadrao?.id ?? "");
  const [destinatario, setDestinatario] = useState(destinatarioInicial);
  const [destino, setDestino] = useState(destinatarioInicial?.chave ?? "");
  const [texto, setTexto] = useState(preencherMensagem(modeloPadrao?.texto ?? "", destinatarioInicial));
  const [erro, setErro] = useState("");
  const [pendente, iniciar] = useTransition();

  function trocarModelo(id: string) {
    setModeloId(id);
    const modelo = modelos.find((item) => item.id === id);
    setTexto(preencherMensagem(modelo?.texto ?? "", destinatario));
  }

  function trocarDestinatario(chave: string) {
    setErro("");
    setDestino(chave);
    iniciar(async () => {
      try {
        const dados = chave ? await obterDestinatario(chave) : null;
        if (chave && !dados) {
          setErro("O destinatário deixou de estar disponível.");
          setDestino(destinatario?.chave ?? "");
          return;
        }

        setDestinatario(dados);
        const modelo = modelos.find((item) => item.id === modeloId);
        if (modelo) setTexto(preencherMensagem(modelo.texto, dados));
      } catch {
        setErro("Não foi possível obter os dados do destinatário. Tente novamente.");
        setDestino(destinatario?.chave ?? "");
      }
    });
  }

  const telefone = numeroWhatsApp(destinatario?.telefone);
  const email = destinatario?.email?.trim();
  const mensagemPronta = !pendente && texto.trim().length > 0;
  const lead = destinatarioInicial?.chave.startsWith("lead:") ? destinatarioInicial : null;

  return (
    <section className="form-seccoes mt-5 max-w-3xl rounded-lg bg-surface p-4 shadow-elev" aria-label="Mensagem">
      <label className="campo">
        Destinatário
        <select value={destino} onChange={(event) => trocarDestinatario(event.currentTarget.value)} disabled={pendente}>
          <option value="">Sem destinatário (só copiar)</option>
          {lead && <optgroup label="Oportunidade"><option value={lead.chave}>{lead.nome}</option></optgroup>}
          {clientes.length > 0 && (
            <optgroup label="Clientes">
              {clientes.map(({ id, nome }) => <option key={id} value={`cliente:${id}`}>{nome}</option>)}
            </optgroup>
          )}
          {parceiros.length > 0 && (
            <optgroup label="Parceiros">
              {parceiros.map(({ id, nome }) => <option key={id} value={`parceiro:${id}`}>{nome}</option>)}
            </optgroup>
          )}
        </select>
      </label>
      <label className="campo">
        Modelo
        <select value={modeloId} onChange={(event) => trocarModelo(event.currentTarget.value)} disabled={pendente}>
          <option value="">Sem modelo</option>
          {modelos.map(({ id, titulo }) => <option key={id} value={id}>{titulo}</option>)}
        </select>
      </label>
      <label className="campo cheio">
        Texto da mensagem
        <textarea value={texto} rows={9} maxLength={10000} onChange={(event) => setTexto(event.currentTarget.value)} disabled={pendente} />
        <span className="mt-1 block">Complete os campos entre parênteses retos antes de enviar.</span>
      </label>
      {pendente && <p role="status" className="campo cheio">A obter dados do destinatário…</p>}
      {erro && <p role="alert" className="campo cheio !text-red">{erro}</p>}
      <div className="col-span-full flex flex-wrap items-center gap-2 border-t border-line pt-3">
        <Copiar texto={texto} disabled={pendente} />
        {mensagemPronta && email && (
          <a href={`mailto:${encodeURIComponent(email)}?body=${encodeURIComponent(texto)}`} className="inline-flex min-h-11 items-center rounded-md border border-line px-3 hover:bg-sunk">
            Abrir email
          </a>
        )}
        {mensagemPronta && telefone && (
          <a href={`https://wa.me/${telefone}?text=${encodeURIComponent(texto)}`} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center rounded-md bg-primary px-3 text-on-primary">
            Abrir WhatsApp
          </a>
        )}
      </div>
    </section>
  );
}
