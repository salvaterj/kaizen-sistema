import Link from "next/link";
import { notFound } from "next/navigation";
import { estadoDossie, portoesFeitos, TOTAL_PORTOES } from "~/server/calc/evento";
import { db } from "~/server/db";
import { AnelProntidao } from "../../hoje/anel-prontidao";
import { confirmarVenda, marcarPortao } from "../actions";
import { Etiqueta, Ligacao, Linhas, Painel, Verificacao } from "../blocos";
import { acessoEvento, auditarEvento, dataHoraPt, fase, hojeLisboa, intervaloEvento, membroAtual, portoes, urlDossie, type AbaDossie } from "../lib";
import { Mensagem } from "../mensagem";
import { Anexos, Comentarios, Comercial, Cozinha, Operacao, PosEvento, Tarefas } from "../secoes";
import "../dossies.css";

const abas = [
  ["resumo", "Resumo"],
  ["cozinha", "Cozinha F&B"],
  ["operacao", "Operação"],
  ["tarefas", "Tarefas"],
  ["comentarios", "Comentários"],
  ["anexos", "Anexos"],
  ["comercial", "Comercial"],
  ["pos-evento", "Pós-evento"],
] as const satisfies readonly (readonly [AbaDossie, string])[];

type Pesquisa = { tab?: string; editar?: string; erro?: string; guardado?: string; comentarios?: string; ocorrencia?: string; mensagem?: string };

async function carregarDossie(id: string, membro: Awaited<ReturnType<typeof membroAtual>>) {
  const edita = membro.papel !== "LEITURA";
  return db.evento.findFirst({
    where: { id, ...acessoEvento(membro) },
    select: {
      id: true, numero: true, clienteId: true, fase: true, ocasiao: true, dataInicio: true, dataFim: true,
      horario: true, hora: true, cidade: true, endereco: true, codigoPostal: true, pessoas: true, lingua: true,
      restricoes: true, menuVendido: true, menuAprovado: true, grupoFeito: true, horarioAvisado: true, briefingDado: true,
      cliente: { select: { nome: true, alergias: true } }, chef: { select: { nome: true } },
      ...(edita ? { pagoFinal: true, sinalRecebido: true } : {}),
    },
  });
}

type Evento = NonNullable<Awaited<ReturnType<typeof carregarDossie>>>;

async function Resumo({ evento, edita }: { evento: Evento; edita: boolean }) {
  const id = evento.id;
  const [registos, escalas, tarefas, comentarios] = await Promise.all([
    db.portaoRegisto.findMany({
      where: { eventoId: id, ...(!edita && { portao: { not: "SINAL_RECEBIDO" } }) },
      select: { portao: true, marcado: true, em: true, membro: { select: { nome: true } } },
      orderBy: [{ em: "desc" }, { id: "desc" }], distinct: ["portao"],
    }),
    db.evento.findUnique({
      where: { id },
      select: {
        staffCozinha: { select: { membro: { select: { nome: true } } }, orderBy: { membro: { nome: "asc" } } },
        staffSala: { select: { membro: { select: { nome: true } } }, orderBy: { membro: { nome: "asc" } } },
      },
    }),
    edita ? db.tarefa.count({ where: { eventoId: id, feito: false } }) : null,
    db.comentario.count({ where: { eventoId: id } }),
  ]);
  const equipa = [
    evento.chef?.nome,
    ...escalas?.staffCozinha.map(e => e.membro.nome) ?? [],
    ...escalas?.staffSala.map(e => e.membro.nome) ?? [],
  ];
  const presentes = [...new Set(equipa.filter(Boolean))];
  const visiveis = portoes.filter(([codigo]) => edita || codigo !== "SINAL_RECEBIDO");
  const historico = new Map(registos.map(registo => [registo.portao, registo]));
  return (
    <div className="dossie-paineis">
      <Painel titulo="Briefing do evento">
        <Linhas linhas={[
          ["Local", [evento.endereco, evento.codigoPostal, evento.cidade].filter(Boolean).join(", ")],
          ["Equipa", presentes.join(", ")],
          ["Menu", evento.menuVendido],
        ]} />
        <div className="dossie-linha mt-4">
          {tarefas !== null && <Ligacao href={urlDossie(id, "tarefas")}>Tarefas abertas ({tarefas})</Ligacao>}
          <Ligacao href={urlDossie(id, "comentarios")}>Comentários ({comentarios})</Ligacao>
        </div>
      </Painel>
      <Painel titulo={edita ? "Prontidão" : "Prontidão operacional"}>
        <ul className="dossie-registos">
          {visiveis.map(([codigo, campo, label]) => {
            const registo = historico.get(codigo);
            const marcado = evento[campo] ?? false;
            return (
              <li key={codigo}>
                <Verificacao label={label} marcado={marcado} action={edita ? marcarPortao.bind(null, id, codigo, !marcado) : undefined} />
                {registo && (
                  <p className="pl-6 text-xs text-muted">
                    {registo.marcado ? "Marcado" : "Desmarcado"} por {registo.membro.nome} · {dataHoraPt(registo.em)}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      </Painel>
    </div>
  );
}

export default async function Dossie({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Pesquisa> }) {
  const [membro, { id }, query] = await Promise.all([membroAtual(), params, searchParams]);
  const evento = await carregarDossie(id, membro);
  if (!evento) notFound();

  const edita = membro.papel !== "LEITURA";
  const direcao = membro.papel === "DIRECAO";
  const separadores = edita ? abas : abas.filter(([chave]) => chave !== "comercial" && chave !== "tarefas");
  const aba = separadores.find(([chave]) => chave === (query.tab ?? (query.comentarios === "1" ? "comentarios" : undefined)))?.[0] ?? "resumo";
  const hoje = hojeLisboa();
  const estado = edita ? estadoDossie({ ...evento, pagoFinal: evento.pagoFinal ?? false, sinalRecebido: evento.sinalRecebido ?? false }, hoje) : undefined;
  const feitos = portoesFeitos({ ...evento, sinalRecebido: evento.sinalRecebido ?? false });
  const restricoes = evento.restricoes?.trim() || evento.cliente.alergias;
  const contexto = { id, edita, editar: query.editar, hoje };

  await db.$transaction([
    auditarEvento(db, membro.id, "VER", id, { secao: aba }),
    db.mencao.updateMany({
      where: { membroId: membro.id, lidaEm: null, comentario: { eventoId: id } },
      data: { lidaEm: new Date() },
    }),
  ]);

  return (
    <main>
      <Link className="text-sm text-muted" href="/dossies">‹ Dossiês</Link>
      <header className="dossie-cabecalho shadow-elev">
        <div className="dossie-linha">
          <Etiqueta estado={estado}>{fase(evento.fase)}</Etiqueta>
          <Etiqueta>Nº {evento.numero}</Etiqueta>
          {evento.ocasiao && <Etiqueta>{evento.ocasiao}</Etiqueta>}
          <AnelProntidao feitos={feitos} total={edita ? TOTAL_PORTOES : TOTAL_PORTOES - 1} />
        </div>
        <h1 className="my-2">{evento.cliente.nome}</h1>
        <p className="text-muted">
          {[
            intervaloEvento(evento.dataInicio, evento.dataFim), evento.horario, evento.hora, evento.cidade || evento.endereco,
            evento.pessoas != null && `${evento.pessoas} ${evento.pessoas === 1 ? "pessoa" : "pessoas"}`, evento.lingua,
          ].filter(Boolean).join(" · ")}
        </p>
        {restricoes && <div className="dossie-aviso" role="note"><strong>Restrições e alergias</strong><p>{restricoes}</p></div>}
        <div className="dossie-linha mt-4">
          <Ligacao href={`/clientes/${evento.clienteId}`}>Ficha do cliente</Ligacao>
          {edita && (
            <>
              <Ligacao href={urlDossie(id, aba, { mensagem: "1" })}>Mensagem ao cliente</Ligacao>
              <Ligacao href={urlDossie(id, "tarefas", { editar: "tarefa" })}>Nova tarefa</Ligacao>
              <Ligacao href={`/anexos?evento=${encodeURIComponent(id)}`}>Anexar</Ligacao>
              {direcao && <Ligacao href={`/custos?evento=${encodeURIComponent(id)}`}>Lançar custo</Ligacao>}
              {evento.fase === "PRE_DOSSIE" && (
                <form action={confirmarVenda.bind(null, id)}>
                  <button className="dossie-botao dossie-botao-primario">Confirmar venda</button>
                </form>
              )}
            </>
          )}
        </div>
      </header>

      <nav className="work-tabs" aria-label="Secções do dossiê">
        {separadores.map(([chave, label]) => (
          <Link key={chave} href={urlDossie(id, chave)} aria-current={chave === aba ? "page" : undefined} prefetch={false} scroll={false}>{label}</Link>
        ))}
      </nav>
      {query.erro && (
        <p className="dossie-aviso" role="alert">
          {query.erro === "anexos" ? "Retire os ficheiros anexados antes de apagar o dossiê." : "Verifique os campos preenchidos e tente novamente."}
        </p>
      )}
      {query.guardado && (
        <p className="mb-3 rounded-md bg-ok-bg p-2 text-sm text-ok" role="status">
          {query.ocorrencia ? "Pós-evento guardado. Foi aberta uma ocorrência." : "Alterações guardadas."}
        </p>
      )}

      {edita && query.mensagem && (
        <div className="mb-4">
          <Mensagem id={id} clienteId={evento.clienteId} aba={aba} hoje={hoje} agradecimento={query.mensagem === "agradecimento"} />
        </div>
      )}
      {aba === "resumo" && <Resumo evento={evento} edita={edita} />}
      {aba === "cozinha" && <Cozinha {...contexto} />}
      {aba === "operacao" && <Operacao {...contexto} />}
      {aba === "tarefas" && <Tarefas {...contexto} membroId={membro.id} />}
      {aba === "comentarios" && <Comentarios {...contexto} membroId={membro.id} />}
      {aba === "anexos" && <Anexos {...contexto} />}
      {aba === "comercial" && edita && <Comercial {...contexto} direcao={direcao} membroId={membro.id} />}
      {aba === "pos-evento" && <PosEvento {...contexto} />}
    </main>
  );
}
