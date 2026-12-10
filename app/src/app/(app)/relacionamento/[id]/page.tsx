import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "~/server/db";
import { hojeLisboa } from "../../datas/lib";
import { CampoRapido } from "../../parceiros/comandos";
import { Etiqueta, Indicadores, LinhaVazia, PainelFormulario, Tabela } from "../../parceiros/elementos";
import { primario, secundario } from "../../parceiros/estilos";
import { acessoOperacional, dataPt, euros, hrefCom, opcoesDaLista, parametro, type Query } from "../../parceiros/lib";
import { atualizarConvidado } from "../actions";
import { ConvidadoForm, EventoForm } from "../formularios";
import { CONFIRMACOES, detalheEvento, resumoEvento } from "../resumo";

export const metadata = { title: "Evento de relacionamento" };

export default async function EventoRelacionamento({ params, searchParams }: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Query>;
}) {
  const membro = await acessoOperacional();
  const direcao = membro.papel === "DIRECAO";
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const caminho = detalheEvento(id);
  const hoje = hojeLisboa();
  const evento = await db.eventoRelacionamento.findUnique({
    where: { id },
    select: {
      id: true, nome: true, data: true, notas: true,
      ...(direcao ? { orcamento: true } : {}),
      convidados: {
        include: {
          cliente: { select: { nome: true, apagadoEm: true } },
          parceiro: { select: { nome: true } },
        },
      },
    },
  });
  if (!evento) notFound();

  const editarEvento = parametro(query, "editar") === "1";
  const idConvidado = parametro(query, "convidado");
  const convidado = evento.convidados.find((item) => item.id === idConvidado);
  const editarConvidado = !!convidado || parametro(query, "novoConvidado") === "1";
  const resumo = resumoEvento(evento.data, evento.convidados, hoje);
  const [clientes, parceiros, tipos] = editarConvidado ? await Promise.all([
    db.cliente.findMany({ where: { apagadoEm: null }, select: { id: true, nome: true }, orderBy: { nome: "asc" } }),
    db.parceiro.findMany({ select: { id: true, nome: true }, orderBy: { nome: "asc" } }),
    opcoesDaLista("tipoConvidado"),
  ]) : [[], [], []];

  const colunas = ["Convidado", "Tipo", "Convite enviado", "Confirmado", "Pessoas", "Notas", ...(resumo.passado ? ["Follow-up feito"] : [])];
  const filtro = parametro(query, "filtro");
  const pendentes = filtro === "pendentes" && resumo.passado;
  const lista = evento.convidados
    .filter((item) => !pendentes || (item.confirmado === "Sim" && !item.followUpFeito))
    .map((item) => ({ item, nome: item.nome || item.cliente?.nome || item.parceiro?.nome || "Convidado" }))
    .sort((a, b) => a.nome.localeCompare(b.nome, "pt-PT"));
  if (lista.length || convidado) {
    const ids = new Set(lista.map(({ item }) => item.id));
    if (convidado) ids.add(convidado.id);
    await db.registoAuditoria.createMany({
      data: Array.from(ids, (entidadeId) => ({ membroId: membro.id, entidade: "Convidado", entidadeId, acao: "VER" })),
    });
  }

  const orcamento = direcao && evento.orcamento !== null && evento.orcamento !== undefined ? Number(evento.orcamento) : null;

  return (
    <main className="space-y-4">
      <Link className="text-muted underline" href="/relacionamento">‹ Eventos de relacionamento</Link>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1>{evento.nome}</h1>
        <div className="flex flex-wrap gap-2">
          <Link prefetch={false} className={secundario} href={`${hrefCom(caminho, { editar: "1" })}#formulario`}>Editar evento</Link>
          <Link prefetch={false} className={primario} href={`${hrefCom(caminho, { novoConvidado: "1" })}#formulario`}>Adicionar convidado</Link>
        </div>
      </div>
      <p className="text-muted">{evento.data ? dataPt(evento.data) : "Data a definir"}</p>
      {evento.notas && <p className="whitespace-pre-wrap text-muted">{evento.notas}</p>}
      {query.erro && (
        <p role="alert" className="rounded-md bg-red-bg p-3 text-red">
          {query.erro === "convidado" ? "Confira os dados. Indique um nome, cliente ou parceiro e selecione apenas um vínculo."
            : query.erro === "apagar" ? "Não foi possível apagar o registo."
              : "Não foi possível guardar o evento. Confira os dados."}
        </p>
      )}
      {(query.guardado || query.apagado) && (
        <p role="status" className="rounded-md bg-sunk p-3">
          {query.apagado ? "Convidado retirado." : query.guardado === "evento" ? "Evento guardado." : "Convidado guardado."}
        </p>
      )}
      {editarEvento && (
        <PainelFormulario titulo="Editar evento">
          <EventoForm evento={evento} direcao={direcao} voltar={caminho} />
        </PainelFormulario>
      )}
      {!editarEvento && editarConvidado && (
        <PainelFormulario titulo={convidado ? "Editar convidado" : "Adicionar convidado"}>
          <ConvidadoForm key={convidado?.id ?? "novo"} eventoId={id} convidado={convidado} clientes={clientes} parceiros={parceiros} tipos={tipos} />
        </PainelFormulario>
      )}
      <Indicadores dados={[
        ["Convidados", resumo.convidados],
        ["Convites enviados", resumo.enviados],
        ["Confirmados", resumo.confirmados],
        ["Pessoas confirmadas", resumo.pessoas],
        ...(direcao ? [
          ["Orçamento", orcamento === null ? "—" : euros(orcamento)],
          ["Custo por pessoa", orcamento === null || !resumo.pessoas ? "—" : euros(orcamento / resumo.pessoas)],
        ] as [string, string][] : []),
      ]} />
      {resumo.passado && (
        <section className="rounded-lg bg-surface p-4 shadow-elev">
          <h2 className="secao-rotulo">Depois do evento</h2>
          <p>Contacte os convidados confirmados até {dataPt(resumo.limite)}.</p>
          <div className="mt-2">
            <Etiqueta tom={resumo.pendentes ? "vermelho" : "verde"}>
              {resumo.pendentes ? `${resumo.pendentes} por contactar` : "Sem contactos pendentes"}
            </Etiqueta>
          </div>
        </section>
      )}
      <nav className="work-tabs" aria-label="Lista de convidados">
        <Link prefetch={false} href={caminho} aria-current={!pendentes ? "page" : undefined}>Todos os convidados</Link>
        {resumo.passado && (
          <Link prefetch={false} href={hrefCom(caminho, { filtro: "pendentes" })} aria-current={pendentes ? "page" : undefined}>Follow-up pendente</Link>
        )}
      </nav>
      <Tabela nome="Convidados" colunas={colunas}>
        {!lista.length && <LinhaVazia colunas={colunas.length}>{pendentes ? "Sem follow-ups pendentes." : "Ainda sem convidados."}</LinhaVazia>}
        {lista.map(({ item, nome }) => (
          <tr key={item.id}>
            <td className="min-w-36 p-4">
              <Link prefetch={false} href={`${hrefCom(caminho, { convidado: item.id, filtro })}#formulario`} className="font-semibold underline">{nome}</Link>
              {item.clienteId && item.cliente && !item.cliente.apagadoEm && (
                <Link href={`/clientes/${item.clienteId}`} className="block text-xs text-muted underline">Ver ficha</Link>
              )}
            </td>
            <td className="p-4">{item.tipo || "—"}</td>
            <td className="p-4">
              <CampoRapido
                tipo="check"
                inicial={item.conviteEnviado}
                acao={atualizarConvidado.bind(null, id, item.id, "conviteEnviado")}
                rotulo={`Convite enviado a ${nome}`}
              />
            </td>
            <td className="p-4">
              <CampoRapido
                tipo="select"
                inicial={item.confirmado ?? ""}
                opcoes={CONFIRMACOES}
                acao={atualizarConvidado.bind(null, id, item.id, "confirmado")}
                rotulo={`Confirmação de ${nome}`}
              />
            </td>
            <td className="p-4">
              <CampoRapido
                tipo="numero"
                inicial={item.pessoas?.toString() ?? ""}
                acao={atualizarConvidado.bind(null, id, item.id, "pessoas")}
                rotulo={`Número de pessoas de ${nome}`}
              />
            </td>
            <td className="min-w-40 whitespace-pre-wrap p-4">{item.notas || "—"}</td>
            {resumo.passado && (
              <td className="p-4">
                {item.confirmado === "Sim" ? (
                  <CampoRapido
                    tipo="check"
                    inicial={item.followUpFeito}
                    acao={atualizarConvidado.bind(null, id, item.id, "followUpFeito")}
                    rotulo={`Follow-up feito com ${nome}`}
                  />
                ) : "—"}
              </td>
            )}
          </tr>
        ))}
      </Tabela>
    </main>
  );
}
