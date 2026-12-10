import Link from "next/link";
import { db } from "~/server/db";
import { hojeLisboa } from "../datas/lib";
import { Etiqueta, Indicadores, PainelFormulario } from "../parceiros/elementos";
import { controlo, primario, secundario } from "../parceiros/estilos";
import { acessoOperacional, dataPt, euros, hrefCom, normalizar, parametro, type Query } from "../parceiros/lib";
import { EventoForm } from "./formularios";
import { detalheEvento, resumoEvento } from "./resumo";

export const metadata = { title: "Eventos de relacionamento" };
const CAMINHO = "/relacionamento";

export default async function Relacionamento({ searchParams }: { searchParams: Promise<Query> }) {
  const membro = await acessoOperacional();
  const direcao = membro.papel === "DIRECAO";
  const query = await searchParams;
  const q = parametro(query, "q");
  const novo = parametro(query, "novo") === "1";
  const hoje = hojeLisboa();
  const eventos = await db.eventoRelacionamento.findMany({
    select: {
      id: true, nome: true, data: true, notas: true,
      ...(direcao ? { orcamento: true } : {}),
      convidados: { select: { confirmado: true, pessoas: true, conviteEnviado: true, followUpFeito: true } },
    },
    orderBy: [{ data: { sort: "asc", nulls: "last" } }, { nome: "asc" }],
  });
  const pesquisa = normalizar(q);
  const lista = eventos.filter((evento) => normalizar([evento.nome, evento.notas].join(" ")).includes(pesquisa));

  return (
    <main className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1>Eventos de relacionamento</h1>
        <Link href={`${hrefCom(CAMINHO, { q, novo: "1" })}#formulario`} className={primario}>Novo evento</Link>
      </div>
      <p className="text-muted">Eventos da empresa para clientes e parceiros, com convites e follow-up.</p>
      {query.erro && <p role="alert" className="rounded-md bg-red-bg p-3 text-red">Não foi possível guardar o evento. Confira os dados.</p>}
      {query.apagado && <p role="status" className="rounded-md bg-sunk p-3">Evento apagado.</p>}
      {novo && (
        <PainelFormulario titulo="Novo evento">
          <EventoForm direcao={direcao} voltar={hrefCom(CAMINHO, { q })} />
        </PainelFormulario>
      )}
      <form action={CAMINHO} className="flex flex-wrap items-end gap-2">
        <label className="min-w-44 flex-1">
          Pesquisar eventos
          <input type="search" name="q" className={controlo} maxLength={200} defaultValue={q} placeholder="Nome ou notas" />
        </label>
        <button className={secundario}>Pesquisar</button>
      </form>
      {!lista.length && <p className="rounded-lg bg-surface p-4 text-muted shadow-elev">Sem eventos neste filtro.</p>}
      <div className="grid gap-3 xl:grid-cols-2">
        {lista.map((evento) => {
          const resumo = resumoEvento(evento.data, evento.convidados, hoje);
          return (
            <Link prefetch={false} key={evento.id} className="space-y-2 rounded-lg bg-surface p-4 shadow-elev hover:bg-sunk" href={detalheEvento(evento.id)}>
              <h2>{evento.nome}</h2>
              <p className="text-muted">
                {evento.data ? dataPt(evento.data) : "Data a definir"}
                {direcao && evento.orcamento != null && ` · Orçamento de ${euros(Number(evento.orcamento))}`}
              </p>
              <Indicadores dados={[
                ["Convidados", resumo.convidados],
                ["Convites enviados", resumo.enviados],
                ["Confirmados", resumo.confirmados],
                ["Pessoas confirmadas", resumo.pessoas],
              ]} />
              {resumo.pendentes > 0 && <Etiqueta tom="vermelho">{resumo.pendentes} por contactar</Etiqueta>}
            </Link>
          );
        })}
      </div>
    </main>
  );
}
