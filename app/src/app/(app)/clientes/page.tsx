import Link from "next/link";
import { hojeLisboa } from "../datas/lib";
import { acesso, auditarClientes, botao, botaoSecundario, carteira, estados, euros, filtrosClientes, input, listas } from "./dados";
import { Estado, Nivel } from "./elementos";
import "./clientes.css";

export const metadata = { title: "Clientes" };

type Parametros = { q?: string; nivel?: string; estado?: string; apagado?: string };

export default async function Clientes({ searchParams }: { searchParams: Promise<Parametros> }) {
  const membro = await acesso();
  const params = await searchParams;
  const filtros = filtrosClientes(params);
  const [{ linhas, visiveis }, niveis] = await Promise.all([
    carteira(membro, hojeLisboa(), filtros),
    listas("nivel"),
  ]);
  await auditarClientes(membro.id, visiveis.map(({ id }) => id), "VER", "carteira");

  const { q, nivel, estado } = filtros;
  const niveisDisponiveis = new Set(niveis.nivel);
  for (const cliente of linhas) if (cliente.nivel) niveisDisponiveis.add(cliente.nivel);
  if (nivel) niveisDisponiveis.add(nivel);
  const totais = [
    { rotulo: "Clientes", total: linhas.length },
    ...estados.map((e) => ({
      rotulo: e === "Ativo" ? "Ativos" : e === "Novo" ? "Novos" : e === "Inativo" ? "Inativos" : e,
      total: linhas.filter(({ resumo }) => resumo.estado === e).length,
    })),
  ];

  function linkEstado(selecao?: string) {
    const query = new URLSearchParams({
      ...(q ? { q } : {}),
      ...(nivel ? { nivel } : {}),
      ...(selecao ? { estado: selecao } : {}),
    });
    return query.size ? `/clientes?${query}` : "/clientes";
  }

  return (
    <main>
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1>Clientes</h1>
        {membro.papel !== "LEITURA" && <div className="flex flex-wrap gap-2">
          <form method="post" action="/clientes/exportar">
            <input type="hidden" name="ambito" value="carteira" />
            <input type="hidden" name="q" value={q} />
            <input type="hidden" name="nivel" value={nivel} />
            <input type="hidden" name="estado" value={estado ?? ""} />
            <button className={botaoSecundario}>Exportar para Excel</button>
          </form>
          <Link className={botao} href="/clientes/novo" prefetch={false}>Novo cliente</Link>
        </div>}
      </header>
      {params.apagado && <p role="status" className="mt-3 text-sm text-ok">
        {params.apagado === "perfil" ? "Perfil anonimizado." : "Cliente arquivado."}
      </p>}

      <section className="mt-5" aria-label="Resumo da carteira">
        <h2 className="secao-rotulo">Carteira</h2>
        <div className="kpis-blocos">
          {totais.map(({ rotulo, total }) => <div key={rotulo}>
            <strong className="block text-lg tabular-nums">{total}</strong>
            <span className="text-sm text-muted">{rotulo}</span>
          </div>)}
        </div>
      </section>

      <form action="/clientes" className="mt-5 flex flex-wrap items-end gap-2">
        {estado && <input type="hidden" name="estado" value={estado} />}
        <label className="min-w-60 flex-1 text-sm">
          <span className="sr-only">Pesquisar por nome, empresa ou código</span>
          <input className={input} type="search" name="q" key={q} defaultValue={q}
            maxLength={200} placeholder="Pesquisar por nome, empresa ou código" />
        </label>
        <label className="text-sm">
          <span className="sr-only">Nível</span>
          <select className={input} name="nivel" key={nivel} defaultValue={nivel}>
            <option value="">Todos os níveis</option>
            {[...niveisDisponiveis].map((opcao) => <option key={opcao}>{opcao}</option>)}
          </select>
        </label>
        <button className={botaoSecundario}>Pesquisar</button>
        {(q || nivel || estado) && <Link className={botaoSecundario} href="/clientes" prefetch={false}>Limpar filtros</Link>}
      </form>

      <nav className="filtros mt-2" aria-label="Filtrar por estado">
        <Link href={linkEstado()} prefetch={false} aria-pressed={!estado}>Todos</Link>
        {estados.map((opcao) => <Link href={linkEstado(opcao)} prefetch={false}
          key={opcao} aria-pressed={estado === opcao}>{opcao}</Link>)}
      </nav>

      {visiveis.length ? (
        <ul className="mt-3 divide-y divide-line overflow-hidden rounded-lg bg-surface shadow-elev">
          {visiveis.map((c) => <li key={c.id}>
            <Link href={`/clientes/${c.id}`} prefetch={false}
              className="cliente-linha flex min-h-11 items-center justify-between gap-3 px-4 py-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <strong className="wrap-anywhere">{c.nome}</strong>{c.nivel && <Nivel nivel={c.nivel} />}
                </div>
                <p className="mt-1 text-sm text-muted">
                  {[c.codigo, c.empresaFamilia, c.cidadePais].filter(Boolean).join(" · ")}
                  {c.alergias && <> · <span className="text-red">Alergias</span></>}
                </p>
              </div>
              <div className="shrink-0 text-right">
                <Estado estado={c.resumo.estado} />
                <p className="mt-1 text-sm text-muted">
                  {c.resumo.servicos} {c.resumo.servicos === 1 ? "serviço" : "serviços"}
                  {membro.papel === "DIRECAO" && <span className="block sm:inline"> · {euros.format(c.resumo.receita)}</span>}
                </p>
              </div>
            </Link>
          </li>)}
        </ul>
      ) : <p className="mt-3 rounded-lg bg-surface p-5 text-sm text-muted shadow-elev">
        {linhas.length ? "Nenhum cliente corresponde aos filtros." : "Ainda não há clientes na carteira."}
      </p>}
    </main>
  );
}
