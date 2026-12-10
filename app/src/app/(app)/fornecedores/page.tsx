import Link from "next/link";
import type { Fornecedor } from "@prisma/client";
import { db } from "~/server/db";
import { Apagar } from "../parceiros/comandos";
import { Etiqueta, LinhaVazia, PainelFormulario, Rodape, SelecaoLista, Tabela } from "../parceiros/elementos";
import { controlo, primario, secundario } from "../parceiros/estilos";
import { acessoOperacional, euros, hrefCom, normalizar, opcoesDaLista, parametro, type Query } from "../parceiros/lib";
import { apagarFornecedor, guardarFornecedor } from "./actions";

export const metadata = { title: "Fornecedores" };
const CAMINHO = "/fornecedores";

function Formulario({ fornecedor, categorias, filtros }: {
  fornecedor?: Fornecedor;
  categorias: string[];
  filtros: Filtros;
}) {
  return (
    <form className="form-seccoes" action={guardarFornecedor.bind(null, filtros)}>
      {fornecedor && <input type="hidden" name="id" value={fornecedor.id} />}
      <h3 className="grupo">Identificação</h3>
      <label className="campo">Fornecedor<input name="nome" required maxLength={200} defaultValue={fornecedor?.nome} /></label>
      <label className="campo">Categoria<SelecaoLista nome="categoria" opcoes={categorias} valor={fornecedor?.categoria} /></label>
      <h3 className="grupo">Contactos</h3>
      <label className="campo">Pessoa de contacto<input name="contacto" maxLength={200} defaultValue={fornecedor?.contacto ?? ""} /></label>
      <label className="campo">Telefone<input name="telefone" type="tel" maxLength={100} defaultValue={fornecedor?.telefone ?? ""} /></label>
      <label className="campo">Email<input name="email" type="email" maxLength={254} defaultValue={fornecedor?.email ?? ""} /></label>
      <label className="campo cheio">Notas<textarea name="notas" maxLength={5000} defaultValue={fornecedor?.notas ?? ""} /></label>
      <Rodape voltar={hrefCom(CAMINHO, filtros)}>
        {fornecedor && <Apagar acao={apagarFornecedor.bind(null, filtros)} mensagem="Apagar este fornecedor?" />}
      </Rodape>
    </form>
  );
}

type Filtros = { q: string; categoria: string };

export default async function Fornecedores({ searchParams }: { searchParams: Promise<Query> }) {
  const membro = await acessoOperacional();
  const direcao = membro.papel === "DIRECAO";
  const query = await searchParams;
  const filtros = { q: parametro(query, "q"), categoria: parametro(query, "categoria") };
  const [fornecedores, categorias, grupos] = await Promise.all([
    db.fornecedor.findMany({
      include: { _count: { select: { eventos: true } } },
      orderBy: { nome: "asc" },
    }),
    opcoesDaLista("catFornecedor"),
    direcao ? db.custo.groupBy({
      by: ["fornecedorId", "pago"],
      where: { fornecedorId: { not: null } },
      _sum: { valor: true },
    }) : [],
  ]);
  const totais = new Map<string, { total: number; aberto: number }>();
  for (const grupo of grupos) {
    if (!grupo.fornecedorId) continue;
    const valores = totais.get(grupo.fornecedorId) ?? { total: 0, aberto: 0 };
    const soma = Number(grupo._sum.valor ?? 0);
    valores.total += soma;
    if (!grupo.pago) valores.aberto += soma;
    totais.set(grupo.fornecedorId, valores);
  }

  const pesquisa = normalizar(filtros.q);
  const lista = fornecedores.filter((fornecedor) =>
    (!filtros.categoria || fornecedor.categoria === filtros.categoria)
    && normalizar([fornecedor.nome, fornecedor.categoria, fornecedor.contacto, fornecedor.telefone, fornecedor.email, fornecedor.notas].join(" ")).includes(pesquisa),
  ).sort((a, b) => a.nome.localeCompare(b.nome, "pt-PT"));
  const editar = fornecedores.find((fornecedor) => fornecedor.id === parametro(query, "editar"));
  const novo = parametro(query, "novo") === "1";
  const colunas = ["Fornecedor", "Categoria", "Contacto", "Eventos", ...(direcao ? ["Total gasto", "Em aberto", "Ações"] : [])];

  return (
    <main className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1>Fornecedores</h1>
        <Link href={`${hrefCom(CAMINHO, { ...filtros, novo: "1" })}#formulario`} className={primario}>Novo fornecedor</Link>
      </div>
      <p className="text-muted">Fornecedores ligados ao F&amp;B dos dossiês.</p>
      {query.erro && (
        <p role="alert" className="rounded-md bg-red-bg p-3 text-red">
          {query.erro === "vinculos" ? "Não foi possível apagar o fornecedor. Verifique se está associado a eventos ou custos." : "Confira os dados e tente novamente."}
        </p>
      )}
      {(query.guardado || query.apagado) && (
        <p role="status" className="rounded-md bg-sunk p-3">{query.apagado ? "Fornecedor apagado." : "Fornecedor guardado."}</p>
      )}
      {(editar || novo) && (
        <PainelFormulario titulo={editar ? "Editar fornecedor" : "Novo fornecedor"}>
          <Formulario key={editar?.id ?? "novo"} fornecedor={editar} categorias={categorias} filtros={filtros} />
        </PainelFormulario>
      )}
      <form action={CAMINHO} className="flex flex-wrap items-end gap-2">
        <label className="min-w-52 flex-1">
          Pesquisar fornecedores
          <input className={controlo} name="q" type="search" maxLength={200} defaultValue={filtros.q} placeholder="Nome, contacto ou categoria" />
        </label>
        <label className="min-w-40">
          Categoria
          <SelecaoLista className={controlo} nome="categoria" opcoes={categorias} valor={filtros.categoria} vazio="Todas" />
        </label>
        <button className={secundario}>Filtrar</button>
      </form>
      <Tabela nome="Fornecedores" colunas={colunas}>
        {!lista.length && <LinhaVazia colunas={colunas.length}>Sem fornecedores neste filtro.</LinhaVazia>}
        {lista.map((fornecedor) => {
          const valores = totais.get(fornecedor.id);
          return (
            <tr key={fornecedor.id}>
              <td className="min-w-40 p-4">
                <Link className="font-semibold underline" href={`${hrefCom(CAMINHO, { ...filtros, editar: fornecedor.id })}#formulario`}>{fornecedor.nome}</Link>
                {fornecedor.notas && <p className="mt-1 max-w-md whitespace-pre-wrap text-muted">{fornecedor.notas}</p>}
              </td>
              <td className="p-4">{fornecedor.categoria || "—"}</td>
              <td className="min-w-36 p-4">{[fornecedor.contacto, fornecedor.telefone, fornecedor.email].filter(Boolean).join(" · ") || "—"}</td>
              <td className="p-4">{fornecedor._count.eventos}</td>
              {direcao && <>
                <td className="whitespace-nowrap p-4">{euros(valores?.total ?? 0)}</td>
                <td className="p-4">{valores?.aberto ? <Etiqueta tom="ambar">{euros(valores.aberto)}</Etiqueta> : "—"}</td>
                <td className="whitespace-nowrap p-4"><Link className="underline" href={hrefCom("/custos", { fornecedor: fornecedor.id })}>Ver custos</Link></td>
              </>}
            </tr>
          );
        })}
      </Tabela>
    </main>
  );
}
