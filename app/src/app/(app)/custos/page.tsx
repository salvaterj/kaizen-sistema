import Link from "next/link";
import { Prisma, type Custo } from "@prisma/client";
import { margemEvento } from "~/server/calc/evento";
import { db } from "~/server/db";
import { hojeLisboa } from "../datas/lib";
import { Apagar, CampoRapido } from "../parceiros/comandos";
import { Etiqueta, Indicadores, LinhaVazia, PainelFormulario, Rodape, SelecaoLista, Tabela } from "../parceiros/elementos";
import { controlo, primario, secundario } from "../parceiros/estilos";
import { acessoDirecao, dataInput, dataPt, euros, hrefCom, normalizar, opcoesDaLista, parametro, type Query } from "../parceiros/lib";
import { apagarCusto, guardarCusto, marcarPagamento } from "./actions";
import { AVULSO, dadosLancamento, EMPRESA, type FiltrosCusto } from "./filtros";
import { EscolherFornecedor } from "./fornecedor";

export const metadata = { title: "Custos" };
const CAMINHO = "/custos";
const colunas = ["Data", "Evento", "Fornecedor", "Descrição", "Categoria", "Valor", "Pago"];

type Evento = { id: string; numero: number; cliente: { nome: string }; dataInicio: Date; ocasiao: string | null };
type Fornecedor = { id: string; nome: string };

function nomeEvento(evento: Evento) {
  return `#${evento.numero} · ${evento.cliente.nome}${evento.ocasiao ? ` · ${evento.ocasiao}` : ""}`;
}

function Formulario({ custo, eventos, fornecedores, categorias, filtros }: {
  custo?: Custo;
  eventos: Evento[];
  fornecedores: Fornecedor[];
  categorias: string[];
  filtros: FiltrosCusto;
}) {
  const detalhes = custo && dadosLancamento(custo);
  const eventoInicial = custo ? custo.eventoId : eventos.find((evento) => evento.id === filtros.evento)?.id;
  const fornecedorInicial = custo ? custo.fornecedorId : fornecedores.find((item) => item.id === filtros.fornecedor)?.id;
  const categoriaInicial = custo?.categoria ?? categorias.find((item) => item === filtros.categoria)
    ?? categorias.find((item) => item === "Compras / alimentos");
  return (
    <form action={guardarCusto.bind(null, filtros)} className="form-seccoes">
      {custo && <input type="hidden" name="id" value={custo.id} />}
      <h3 className="grupo">Lançamento</h3>
      <label className="campo">Data<input type="date" name="data" required defaultValue={dataInput(custo?.data ?? hojeLisboa())} /></label>
      <label className="campo">
        Evento
        <select name="eventoId" defaultValue={eventoInicial ?? ""}>
          <option value="">Gasto da empresa</option>
          {eventos.map((evento) => <option key={evento.id} value={evento.id}>{dataPt(evento.dataInicio)} · {nomeEvento(evento)}</option>)}
        </select>
      </label>
      <EscolherFornecedor inicial={detalhes?.avulso ? AVULSO : fornecedorInicial ?? ""} avulso={detalhes?.avulso ?? ""} lista={fornecedores} />
      <label className="campo">
        Categoria
        <SelecaoLista nome="categoria" opcoes={categorias} valor={categoriaInicial} obrigatorio />
      </label>
      <label className="campo cheio">Descrição<textarea name="descricao" required maxLength={2000} defaultValue={detalhes?.descricao ?? ""} /></label>
      <h3 className="grupo">Pagamento</h3>
      <label className="campo">Valor (€)<input name="valor" type="number" required min="0.01" max="99999999.99" step="0.01" defaultValue={custo?.valor.toString()} /></label>
      <label className="campo campo-check"><input type="checkbox" name="pago" defaultChecked={custo?.pago} /> Pago</label>
      <Rodape voltar={hrefCom(CAMINHO, filtros)}>
        {custo && <Apagar acao={apagarCusto.bind(null, filtros)} mensagem="Apagar este lançamento?" />}
      </Rodape>
    </form>
  );
}

function Filtros({ filtros, categorias, eventos, fornecedores }: {
  filtros: FiltrosCusto;
  categorias: string[];
  eventos: Evento[];
  fornecedores: Fornecedor[];
}) {
  return (
    <>
      <nav className="filtros" aria-label="Filtrar por pagamento">
        {([["", "Todos"], ["pago", "Pagos"], ["aberto", "Em aberto"]] as const).map(([estado, rotulo]) => (
          <Link href={hrefCom(CAMINHO, { ...filtros, estado })} aria-pressed={filtros.estado === estado} key={rotulo}>{rotulo}</Link>
        ))}
      </nav>
      <form className="flex flex-wrap items-end gap-2" action={CAMINHO}>
        <input type="hidden" name="estado" value={filtros.estado} />
        <label className="min-w-36">
          Fornecedor
          <select className={controlo} name="fornecedor" defaultValue={filtros.fornecedor}>
            <option value="">Todos</option>
            <option value={AVULSO}>Avulsos</option>
            {fornecedores.map((item) => <option key={item.id} value={item.id}>{item.nome}</option>)}
          </select>
        </label>
        <label className="min-w-36">
          Categoria
          <SelecaoLista className={controlo} nome="categoria" opcoes={categorias} valor={filtros.categoria} vazio="Todas" />
        </label>
        <label className="min-w-40 flex-1">
          Evento
          <select className={controlo} name="evento" defaultValue={filtros.evento}>
            <option value="">Todos</option>
            <option value={EMPRESA}>Gastos da empresa</option>
            {eventos.map((evento) => <option key={evento.id} value={evento.id}>{dataPt(evento.dataInicio)} · {nomeEvento(evento)}</option>)}
          </select>
        </label>
        <label className="min-w-40 flex-1">
          Pesquisar custos
          <input className={controlo} name="q" type="search" maxLength={200} defaultValue={filtros.q} placeholder="Descrição ou fornecedor" />
        </label>
        <button className={secundario}>Filtrar</button>
      </form>
    </>
  );
}

export default async function Custos({ searchParams }: { searchParams: Promise<Query> }) {
  await acessoDirecao();
  const query = await searchParams;
  const filtros = {
    q: parametro(query, "q"),
    fornecedor: parametro(query, "fornecedor"),
    categoria: parametro(query, "categoria"),
    evento: parametro(query, "evento"),
    estado: ["pago", "aberto"].includes(parametro(query, "estado")) ? parametro(query, "estado") : "",
  };
  const idEditar = parametro(query, "editar");
  const [eventos, fornecedores, categorias, custos, custosEvento, editar] = await Promise.all([
    db.evento.findMany({
      orderBy: { dataInicio: "desc" },
      select: {
        id: true, numero: true, dataInicio: true, ocasiao: true, cliente: { select: { nome: true } },
        valorVendido: true, comFatura: true, taxaIva: true,
      },
    }),
    db.fornecedor.findMany({ orderBy: { nome: "asc" }, select: { id: true, nome: true } }),
    opcoesDaLista("catCusto"),
    db.custo.findMany({
      where: {
        ...(filtros.evento && { eventoId: filtros.evento === EMPRESA ? null : filtros.evento }),
        ...(filtros.fornecedor && filtros.fornecedor !== AVULSO && { fornecedorId: filtros.fornecedor }),
        ...(filtros.categoria && { categoria: filtros.categoria }),
        ...(filtros.estado && { pago: filtros.estado === "pago" }),
      },
      orderBy: [{ data: "desc" }, { id: "desc" }],
      include: {
        evento: { select: { id: true, numero: true, dataInicio: true, ocasiao: true, cliente: { select: { nome: true } } } },
        fornecedor: { select: { nome: true } },
      },
    }),
    filtros.evento && filtros.evento !== EMPRESA ? db.custo.aggregate({
      where: { eventoId: filtros.evento },
      _sum: { valor: true },
      _count: true,
    }) : null,
    idEditar ? db.custo.findUnique({ where: { id: idEditar } }) : null,
  ]);
  const pesquisa = normalizar(filtros.q);
  const lista = custos.map((custo) => ({ custo, ...dadosLancamento(custo) })).filter(({ custo, descricao, avulso }) => (
    (filtros.fornecedor !== AVULSO || !!avulso)
    && normalizar([descricao, avulso || custo.fornecedor?.nome].join(" ")).includes(pesquisa)
  ));
  const totais = lista.reduce((total, { custo }) => {
    const estado = custo.pago ? "pago" : "aberto";
    total[estado] = total[estado].add(custo.valor);
    return total;
  }, { pago: new Prisma.Decimal(0), aberto: new Prisma.Decimal(0) });

  const evento = eventos.find((item) => item.id === filtros.evento);
  const resumo = evento && margemEvento(evento, custosEvento?._sum.valor);
  const percentagem = new Intl.NumberFormat("pt-PT", { style: "percent", maximumFractionDigits: 1 });
  const categoriasFiltro = [...new Set([...categorias, ...custos.map((custo) => custo.categoria)])];

  return (
    <main className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1>Custos</h1>
        <Link href={`${hrefCom(CAMINHO, { ...filtros, novo: "1" })}#formulario`} className={primario}>Lançar custo</Link>
      </div>
      <p className="text-muted">Lançamentos por evento e gastos da empresa. A margem de cada dossiê usa o valor sem IVA.</p>
      {query.erro && (
        <p role="alert" className="rounded-md bg-red-bg p-3 text-red">
          {query.erro === "ausente" ? "O lançamento já não está disponível." : "Não foi possível guardar. Confira a data, o valor e o fornecedor."}
        </p>
      )}
      {(query.guardado || query.apagado) && (
        <p role="status" className="rounded-md bg-sunk p-3">{query.apagado ? "Lançamento apagado." : "Lançamento guardado."}</p>
      )}
      {(editar || query.novo === "1") && (
        <PainelFormulario titulo={editar ? "Editar lançamento" : "Lançar custo"}>
          <Formulario key={editar?.id ?? "novo"} custo={editar ?? undefined} eventos={eventos} fornecedores={fornecedores} categorias={categorias} filtros={filtros} />
        </PainelFormulario>
      )}
      <Filtros filtros={filtros} categorias={categoriasFiltro} eventos={eventos} fornecedores={fornecedores} />
      {evento && resumo && (
        <section className="space-y-2">
          <h2 className="secao-rotulo"><Link className="underline" href={`/dossies/${evento.id}`}>{nomeEvento(evento)}</Link></h2>
          <Indicadores dados={[
            ["Valor sem IVA", evento.valorVendido === null ? "—" : euros(resumo.semIva)],
            ["Custos do evento", euros(resumo.custos)],
            ["Margem real", resumo.semIva ? `${euros(resumo.margem)} · ${percentagem.format(resumo.margem / resumo.semIva)}` : "—"],
          ]} />
          {custosEvento?._count === 0 && <p className="text-sm text-muted">Ainda não há custos lançados para este evento. A margem é provisória.</p>}
        </section>
      )}
      <Indicadores dados={[
        [`Total filtrado (${lista.length})`, euros(totais.pago.add(totais.aberto).toNumber())],
        ["Pago", euros(totais.pago.toNumber())],
        ["Em aberto", euros(totais.aberto.toNumber())],
      ]} />
      <Tabela nome="Lançamentos de custos" colunas={colunas}>
        {!lista.length && <LinhaVazia colunas={colunas.length}>Sem lançamentos neste filtro.</LinhaVazia>}
        {lista.map(({ custo, descricao, avulso }) => (
          <tr key={custo.id}>
            <td className="whitespace-nowrap p-4">{dataPt(custo.data)}</td>
            <td className="min-w-32 p-4">
              {custo.evento ? <Link className="underline" href={`/dossies/${custo.evento.id}`}>{nomeEvento(custo.evento)}</Link> : <span className="text-muted">Empresa</span>}
            </td>
            <td className="p-4">{avulso || custo.fornecedor?.nome || "—"}</td>
            <td className="min-w-36 p-4">
              <Link className="whitespace-pre-wrap underline" href={`${hrefCom(CAMINHO, { ...filtros, editar: custo.id })}#formulario`}>{descricao}</Link>
            </td>
            <td className="p-4">{custo.categoria}</td>
            <td className="whitespace-nowrap p-4">{euros(Number(custo.valor))}</td>
            <td className="p-4">
              <div className="flex items-start gap-2">
                <CampoRapido tipo="check" inicial={custo.pago} acao={marcarPagamento.bind(null, custo.id)} rotulo={`Pago: ${descricao}`} />
                <Etiqueta tom={custo.pago ? "verde" : "ambar"}>{custo.pago ? "Pago" : "Em aberto"}</Etiqueta>
              </div>
            </td>
          </tr>
        ))}
      </Tabela>
    </main>
  );
}
