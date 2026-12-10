import Link from "next/link";
import type { Ocorrencia } from "@prisma/client";
import { diasEntre } from "~/server/calc/numero";
import { db } from "~/server/db";
import { hojeLisboa } from "../datas/lib";
import { Apagar } from "../parceiros/comandos";
import { Etiqueta, LinhaVazia, PainelFormulario, Rodape, SelecaoLista, Tabela } from "../parceiros/elementos";
import { controlo, primario, secundario } from "../parceiros/estilos";
import { acessoOperacional, dataInput, dataPt, hrefCom, normalizar, opcoesDaLista, parametro, type Query } from "../parceiros/lib";
import { Mensagem } from "../parceiros/mensagem";
import { apagarOcorrencia, guardarOcorrencia, resolverOcorrencia } from "./actions";
import { ESTADOS, FILTROS_ESTADO, type FiltrosOcorrencia } from "./estado";

export const metadata = { title: "Ocorrências" };

const CAMINHO = "/ocorrencias";
const colunas = ["Data", "Cliente", "Tipo", "Descrição", "Gravidade", "Estado", "Dias", "Lição", "Ações"];
type Cliente = { id: string; nome: string; codigo: string };
type Evento = { id: string; numero: number; cliente: { nome: string } };

function Formulario({ ocorrencia, clientes, eventos, tipos, gravidades, hoje, filtros, eventoInicial }: {
  ocorrencia?: Ocorrencia;
  clientes: Cliente[];
  eventos: Evento[];
  tipos: string[];
  gravidades: string[];
  hoje: Date;
  filtros: FiltrosOcorrencia;
  eventoInicial: string;
}) {
  return (
    <form action={guardarOcorrencia.bind(null, filtros)} className="form-seccoes">
      {ocorrencia && <input type="hidden" name="id" value={ocorrencia.id} />}
      <h3 className="grupo">Ocorrência</h3>
      <label className="campo">Data<input name="data" type="date" required defaultValue={dataInput(ocorrencia?.data ?? hoje)} /></label>
      <label className="campo">
        Cliente
        <select name="clienteId" defaultValue={(ocorrencia ? ocorrencia.clienteId : filtros.cliente) ?? ""}>
          <option value="">Sem cliente</option>
          {clientes.map((cliente) => <option key={cliente.id} value={cliente.id}>{cliente.codigo} · {cliente.nome}</option>)}
        </select>
      </label>
      <label className="campo">
        Serviço
        <select name="eventoId" defaultValue={(ocorrencia ? ocorrencia.eventoId : eventoInicial) ?? ""}>
          <option value="">Sem serviço</option>
          {eventos.map((evento) => <option key={evento.id} value={evento.id}>#{evento.numero} · {evento.cliente.nome}</option>)}
        </select>
      </label>
      <label className="campo">Tipo<SelecaoLista nome="tipo" opcoes={tipos} valor={ocorrencia?.tipo} obrigatorio /></label>
      <label className="campo">Gravidade<SelecaoLista nome="gravidade" opcoes={gravidades} valor={ocorrencia?.gravidade} /></label>
      <label className="campo cheio">Descrição<textarea name="descricao" required maxLength={5000} defaultValue={ocorrencia?.descricao ?? ""} /></label>
      <h3 className="grupo">Resolução</h3>
      <label className="campo">
        Estado
        <select name="estado" defaultValue={ocorrencia?.estado ?? "Aberta"}>
          {ESTADOS.map((estado) => <option key={estado}>{estado}</option>)}
        </select>
      </label>
      <label className="campo">Data de resolução<input name="dataResolucao" type="date" defaultValue={dataInput(ocorrencia?.dataResolucao)} /></label>
      <label className="campo cheio">Ação tomada<textarea name="acao" maxLength={5000} defaultValue={ocorrencia?.acao ?? ""} /></label>
      <label className="campo cheio">Lição aprendida (para a equipa)<textarea name="licao" maxLength={5000} defaultValue={ocorrencia?.licao ?? ""} /></label>
      <Rodape voltar={hrefCom(CAMINHO, filtros)}>
        {ocorrencia && <Apagar acao={apagarOcorrencia.bind(null, filtros)} mensagem="Apagar esta ocorrência?" />}
      </Rodape>
    </form>
  );
}

export default async function Ocorrencias({ searchParams }: { searchParams: Promise<Query> }) {
  const membro = await acessoOperacional();
  const query = await searchParams;
  const estado = FILTROS_ESTADO.find((item) => item.valor === parametro(query, "estado"))?.valor ?? "abertas";
  const filtros = { estado, cliente: parametro(query, "cliente"), q: parametro(query, "q") };
  const novo = parametro(query, "novo") === "1";
  const idEditar = parametro(query, "editar");
  const idMensagem = parametro(query, "mensagem");
  const hoje = hojeLisboa();

  const [ocorrencias, clientes, eventos, tipos, gravidades, editar, mensagem, modelo] = await Promise.all([
    db.ocorrencia.findMany({
      where: {
        ...(filtros.cliente && { clienteId: filtros.cliente }),
        ...(estado === "resolvidas" && { estado: "Resolvida" }),
        ...(estado === "abertas" && { estado: { not: "Resolvida" } }),
      },
      include: {
        cliente: { select: { id: true, nome: true, apagadoEm: true } },
        evento: { select: { id: true, numero: true } },
      },
      orderBy: [{ data: "desc" }, { id: "desc" }],
    }),
    db.cliente.findMany({ where: { apagadoEm: null }, select: { id: true, codigo: true, nome: true }, orderBy: { nome: "asc" } }),
    novo || idEditar ? db.evento.findMany({
      select: { id: true, numero: true, cliente: { select: { nome: true } } },
      orderBy: { dataInicio: "desc" },
    }) : [],
    novo || idEditar ? opcoesDaLista("tipoOc") : [],
    novo || idEditar ? opcoesDaLista("gravidade") : [],
    idEditar ? db.ocorrencia.findUnique({ where: { id: idEditar } }) : null,
    idMensagem ? db.ocorrencia.findUnique({
      where: { id: idMensagem },
      select: { id: true, cliente: { select: { id: true, nome: true, telemovel: true, email: true, apagadoEm: true } } },
    }) : null,
    idMensagem ? db.modeloMensagem.findFirst({ where: { ordem: 6 }, orderBy: { id: "asc" }, select: { texto: true } }) : null,
  ]);
  const destinatario = mensagem?.cliente?.apagadoEm ? null : mensagem?.cliente;
  const pesquisa = normalizar(filtros.q);
  const lista = ocorrencias.filter((ocorrencia) => normalizar([
    ocorrencia.cliente?.nome, ocorrencia.tipo, ocorrencia.descricao, ocorrencia.acao, ocorrencia.licao,
  ].join(" ")).includes(pesquisa));

  if (lista.length || editar || destinatario) {
    await db.registoAuditoria.createMany({
      data: [
        ...Array.from(new Set([...lista.map((ocorrencia) => ocorrencia.id), ...(editar ? [editar.id] : [])]),
          (id) => ({ membroId: membro.id, acao: "VER", entidade: "Ocorrencia", entidadeId: id })),
        ...(destinatario ? [{ membroId: membro.id, acao: "VER", entidade: "Cliente", entidadeId: destinatario.id }] : []),
      ],
    });
  }

  return (
    <main className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1>Ocorrências</h1>
        <Link prefetch={false} href={`${hrefCom(CAMINHO, { ...filtros, novo: "1" })}#formulario`} className={primario}>Registar ocorrência</Link>
      </div>
      <p className="text-muted">Acompanhe reclamações e situações delicadas até à resolução.</p>
      {query.erro && (
        <p role="alert" className="rounded-md bg-red-bg p-3 text-red">
          {query.erro === "ligacao" ? "O cliente e o serviço selecionados não correspondem ou já não estão disponíveis."
            : query.erro === "resolver" ? "Não foi possível resolver a ocorrência. Verifique o estado e a data."
              : "Não foi possível guardar. Confira os campos, o estado e as datas."}
        </p>
      )}
      {(query.guardado || query.apagado || query.resolvida) && (
        <p role="status" className="rounded-md bg-sunk p-3">
          {query.apagado ? "Ocorrência apagada." : query.resolvida ? "Ocorrência resolvida." : "Ocorrência guardada."}
        </p>
      )}
      {(novo || editar) && (
        <PainelFormulario titulo={editar ? "Editar ocorrência" : "Registar ocorrência"}>
          <Formulario key={editar?.id ?? "novo"} ocorrencia={editar ?? undefined} clientes={clientes} eventos={eventos} tipos={tipos} gravidades={gravidades} hoje={hoje} filtros={filtros} eventoInicial={parametro(query, "evento")} />
        </PainelFormulario>
      )}
      {!editar && !novo && destinatario && (
        <PainelFormulario titulo={`Mensagem a ${destinatario.nome}`}>
          <Mensagem key={destinatario.id} texto={modelo?.texto.replaceAll("[Nome]", () => destinatario.nome) ?? ""} email={destinatario.email} telefone={destinatario.telemovel} />
          <Link prefetch={false} href={hrefCom(CAMINHO, filtros)} className="mt-3 inline-block underline">Fechar mensagem</Link>
        </PainelFormulario>
      )}
      <nav className="filtros" aria-label="Filtrar ocorrências por estado">
        {FILTROS_ESTADO.map((item) => <Link prefetch={false} key={item.valor} aria-pressed={estado === item.valor} href={hrefCom(CAMINHO, { ...filtros, estado: item.valor })}>{item.rotulo}</Link>)}
      </nav>
      <form className="flex flex-wrap items-end gap-2" action={CAMINHO}>
        <input type="hidden" name="estado" value={estado} />
        <label className="min-w-44">
          Cliente
          <select name="cliente" className={controlo} defaultValue={filtros.cliente}>
            <option value="">Todos</option>
            {clientes.map((cliente) => <option key={cliente.id} value={cliente.id}>{cliente.codigo} · {cliente.nome}</option>)}
          </select>
        </label>
        <label className="min-w-44 flex-1">
          Pesquisar ocorrências
          <input type="search" name="q" className={controlo} defaultValue={filtros.q} maxLength={200} placeholder="Descrição, cliente ou ação" />
        </label>
        <button className={secundario}>Filtrar</button>
      </form>
      <Tabela nome="Ocorrências" colunas={colunas}>
        {!lista.length && <LinhaVazia colunas={colunas.length}>Sem ocorrências neste filtro.</LinhaVazia>}
        {lista.map((ocorrencia) => {
          const resolvida = ocorrencia.estado === "Resolvida";
          const gravidade = normalizar(ocorrencia.gravidade ?? "");
          const dias = diasEntre(resolvida ? ocorrencia.dataResolucao ?? hoje : hoje, ocorrencia.data);
          return (
            <tr key={ocorrencia.id}>
              <td className="whitespace-nowrap p-4">{dataPt(ocorrencia.data)}</td>
              <td className="min-w-28 p-4">
                {ocorrencia.cliente && !ocorrencia.cliente.apagadoEm ? <Link className="underline" href={`/clientes/${ocorrencia.cliente.id}`}>{ocorrencia.cliente.nome}</Link> : "—"}
                {ocorrencia.evento && <Link href={`/dossies/${ocorrencia.evento.id}`} className="block text-muted underline">Serviço #{ocorrencia.evento.numero}</Link>}
              </td>
              <td className="p-4">{ocorrencia.tipo}</td>
              <td className="min-w-44 p-4">
                <Link prefetch={false} className="whitespace-pre-wrap underline" href={`${hrefCom(CAMINHO, { ...filtros, editar: ocorrencia.id })}#formulario`}>{ocorrencia.descricao}</Link>
                {ocorrencia.acao && <p className="mt-1 whitespace-pre-wrap text-muted">Ação tomada · {ocorrencia.acao}</p>}
              </td>
              <td className="p-4">{ocorrencia.gravidade ? <Etiqueta tom={gravidade === "alta" ? "vermelho" : gravidade === "media" ? "ambar" : "neutro"}>{ocorrencia.gravidade}</Etiqueta> : "—"}</td>
              <td className="p-4"><Etiqueta tom={resolvida ? "verde" : ocorrencia.estado === "Em curso" ? "ambar" : "vermelho"}>{ocorrencia.estado}</Etiqueta></td>
              <td className="p-4">{Math.max(0, dias)}</td>
              <td className="min-w-28 whitespace-pre-wrap p-4">{ocorrencia.licao || "—"}</td>
              <td className="whitespace-nowrap p-4">
                {!resolvida && ocorrencia.data <= hoje && (
                  <form action={resolverOcorrencia.bind(null, filtros)}>
                    <input type="hidden" name="id" value={ocorrencia.id} />
                    <button className="underline">Marcar resolvida</button>
                  </form>
                )}
                {ocorrencia.cliente && !ocorrencia.cliente.apagadoEm && (
                  <Link prefetch={false} className="underline" href={`${hrefCom(CAMINHO, { ...filtros, mensagem: ocorrencia.id })}#formulario`}>Mensagem</Link>
                )}
              </td>
            </tr>
          );
        })}
      </Tabela>
    </main>
  );
}
