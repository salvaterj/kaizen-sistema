import Link from "next/link";
import { notFound } from "next/navigation";
import { auditarClientes, botao, botaoSecundario, listas } from "../clientes/dados";
import "../clientes/clientes.css";
import { data } from "../dossies/lib";
import { apagarData, guardarData } from "./actions";
import { AcoesData, AlertaData } from "./controlos";
import { acessoDatas, dataCurta, dadosDatas, filtroData, filtrosData, hojeLisboa } from "./lib";
import type { LinhaData } from "./recorrencia";

export const metadata = { title: "Datas especiais" };

type Parametros = { filtro?: string; cliente?: string; novo?: string; editar?: string; erro?: string; guardado?: string };
type ClienteOpcao = { id: string; nome: string; codigo: string };

async function Formulario({ clientes, contexto, item, erro }: {
  clientes: ClienteOpcao[];
  contexto: { cliente?: string; filtro: string };
  item?: LinhaData;
  erro?: string;
}) {
  const { deQuem } = await listas("deQuem");
  const selecao = item?.deQuem ?? (deQuem.includes("Pessoal") ? "Pessoal" : deQuem[0] ?? "Pessoal");
  const voltar = contexto.cliente
    ? `/clientes/${contexto.cliente}#datas`
    : `/datas?filtro=${contexto.filtro}`;

  return (
    <main className="max-w-2xl">
      <Link href={voltar} prefetch={false} className="text-sm text-muted">‹ {contexto.cliente ? "Ficha do cliente" : "Datas especiais"}</Link>
      <h1 className="mb-4 mt-2">{item ? "Editar data especial" : "Nova data especial"}</h1>
      {erro && <p role="alert" className="mb-4 rounded-md bg-red-bg p-3 text-red">
        {erro === "dados" ? "Verifique o cliente, o nome e a data original." : "Não foi possível guardar a data."}
      </p>}
      {clientes.length ? (
        <form action={guardarData.bind(null, item?.id ?? null, contexto)} className="form-seccoes rounded-lg bg-surface p-4 shadow-elev">
          <label className="campo">Cliente *
            <select name="clienteId" required defaultValue={item?.cliente.id ?? contexto.cliente ?? ""}>
              <option value="">Escolha um cliente</option>
              {clientes.map((cliente) => <option key={cliente.id} value={cliente.id}>{cliente.codigo} · {cliente.nome}</option>)}
            </select>
          </label>
          <label className="campo">De quem *
            {deQuem.length ? (
              <select name="deQuem" required defaultValue={selecao}>
                <option value="">Escolha uma opção</option>
                {selecao && !deQuem.includes(selecao) && <option>{selecao}</option>}
                {deQuem.map((opcao) => <option key={opcao}>{opcao}</option>)}
              </select>
            ) : <input name="deQuem" required maxLength={200} defaultValue={selecao} />}
          </label>
          <label className="campo">Nome * <input name="nome" required maxLength={200} defaultValue={item?.nome} /></label>
          <label className="campo">Data original * <input name="data" type="date" required defaultValue={item && data(item.data)} /></label>
          <label className="campo cheio">Ideia <textarea name="ideia" maxLength={5000} defaultValue={item?.ideia ?? ""} /></label>
          <div className="rodape-form">
            <Link href={voltar} prefetch={false}>Cancelar</Link>
            <button>Guardar data</button>
          </div>
        </form>
      ) : <p className="text-muted">Crie um cliente antes de adicionar uma data.</p>}

      {item && <details className="mt-4 rounded-lg bg-surface p-4 shadow-elev">
        <summary className="cursor-pointer font-semibold text-red">Apagar data</summary>
        <form action={apagarData.bind(null, item.id, contexto)} className="mt-3 flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-sm">
            <input name="confirmar" type="checkbox" required /> Confirmo o apagamento desta data
          </label>
          <button className={`${botaoSecundario} !text-red`}>Apagar data</button>
        </form>
      </details>}
    </main>
  );
}

export default async function Datas({ searchParams }: { searchParams: Promise<Parametros> }) {
  const membro = await acessoDatas();
  const params = await searchParams;
  const filtro = filtroData(params.filtro);
  const { linhas, clientes } = await dadosDatas(hojeLisboa());

  if (params.editar || params.novo) {
    const item = linhas.find((linha) => linha.tipo === "data" && linha.id === params.editar);
    if (params.editar && !item) notFound();
    if (params.cliente && !clientes.some((cliente) => cliente.id === params.cliente)) notFound();
    await auditarClientes(membro.id, clientes.map(({ id }) => id), "VER", "datas");
    return <Formulario clientes={clientes} item={item} erro={params.erro} contexto={{ cliente: params.cliente, filtro: filtro.chave }} />;
  }

  const visiveis = linhas.filter((linha) => !filtro.alerta || linha.alerta === filtro.alerta);
  await auditarClientes(membro.id, visiveis.map((linha) => linha.cliente.id), "VER", "datas");
  return (
    <main className="cliente-ficha">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1>Datas especiais</h1>
        <div className="flex flex-wrap gap-2">
          <form method="post" action="/clientes/exportar">
            <input type="hidden" name="ambito" value="datas" />
            <input type="hidden" name="filtro" value={filtro.chave} />
            <button className={botaoSecundario}>Exportar para Excel</button>
          </form>
          <Link href={`/datas?novo=1&filtro=${filtro.chave}`} className={botao} prefetch={false}>Nova data</Link>
        </div>
      </header>
      <p className="mt-2 text-sm text-muted">Inclui aniversários. A marcação de feito repõe-se na próxima ocorrência anual.</p>
      {params.erro && <p role="alert" className="mt-4 rounded-md bg-red-bg p-3 text-red">Não foi possível alterar a data.</p>}
      {params.guardado && <p role="status" className="mt-4 text-sm text-ok">Data atualizada.</p>}

      <nav className="filtros mt-4" aria-label="Filtrar datas">
        {filtrosData.map(({ chave, nome }) => <Link key={chave} href={`/datas?filtro=${chave}`}
          prefetch={false} aria-pressed={filtro.chave === chave}>{nome}</Link>)}
      </nav>

      <div className="mt-3 overflow-x-auto rounded-lg bg-surface shadow-elev">
        {visiveis.length ? (
          <table className="cliente-tabela-datas w-full border-collapse text-left text-sm" role="table">
            <thead role="rowgroup"><tr role="row">
              <th className="p-4" scope="col" role="columnheader">Data</th>
              <th className="p-4" scope="col" role="columnheader">Quem</th>
              <th className="p-4" scope="col" role="columnheader">Cliente</th>
              <th className="p-4" scope="col" role="columnheader">Ideia</th>
              <th className="p-4" scope="col" role="columnheader">Alerta</th>
              <th className="p-4" scope="col" role="columnheader"><span className="sr-only">Ações</span></th>
            </tr></thead>
            <tbody className="divide-y divide-line" role="rowgroup">
              {visiveis.map((linha) => <tr key={`${linha.tipo}-${linha.id}`} className="align-top" role="row">
                <td className="whitespace-nowrap p-4" role="cell">
                  <time dateTime={data(linha.proxima)} className="font-semibold">{dataCurta.format(linha.proxima)}</time>
                  <div className="text-muted">{linha.dias === 0 ? "Hoje" : linha.dias === 1 ? "1 dia" : `${linha.dias} dias`}</div>
                </td>
                <td className="p-4" role="cell">{linha.nome}<div className="text-muted">{linha.deQuem}</div></td>
                <td className="p-4" role="cell">
                  <Link href={`/clientes/${linha.cliente.id}`} prefetch={false} className="underline">{linha.cliente.nome}</Link>
                </td>
                <td className="whitespace-pre-wrap p-4" role="cell">{linha.ideia || "—"}</td>
                <td className="p-4" role="cell"><AlertaData alerta={linha.alerta} /></td>
                <td className="p-4" role="cell"><AcoesData linha={linha} filtro={filtro.chave} /></td>
              </tr>)}
            </tbody>
          </table>
        ) : <p className="p-6 text-sm text-muted">Sem datas para mostrar.</p>}
      </div>
    </main>
  );
}
