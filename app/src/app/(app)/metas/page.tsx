import Link from "next/link";
import { redirect } from "next/navigation";

import { auth } from "~/server/auth";
import { fracaoMeta, margemRealizada, resumoRealizado, satisfacaoMedia } from "~/server/calc/meta";
import { num } from "~/server/calc/numero";
import { resumoPipeline } from "~/server/calc/pipeline";
import { db } from "~/server/db";
import { hojeLisboa } from "../datas/lib";
import { CartaoMeta } from "../hoje/cartao-meta";
import { nota, pct } from "../hoje/formato";
import { CampoMeta } from "./campo-meta";

export const metadata = { title: "Metas e resultados" };

const moeda = new Intl.NumberFormat("pt-PT", { style: "currency", currency: "EUR" });
const meses = new Intl.DateTimeFormat("pt-PT", { month: "long", timeZone: "UTC" });
const cabecalhos = [
  "Mês", "Meta de faturação", "Faturação real", "% atingida", "Meta de serviços", "Serviços",
  "Margem", "Satisfação", "Leads", "Ganhos", "Perdidos", "Conversão",
];

const formataPercentagem = (fracao: number | null) => fracao === null ? "—" : pct(fracao);
const formataNota = (valor: number | null) => valor === null ? "—" : nota(valor);

async function MetaEquipa({ hoje }: { hoje: Date }) {
  const ano = hoje.getUTCFullYear();
  const mes = hoje.getUTCMonth() + 1;
  const inicio = new Date(Date.UTC(ano, mes - 1, 1));
  const [meta, eventos] = await Promise.all([
    db.meta.findUnique({ where: { ano_mes: { ano, mes } }, select: { faturacao: true } }),
    db.evento.findMany({
      where: { fase: "CONFIRMADO", dataInicio: { gte: inicio, lte: hoje } },
      select: { fase: true, dataInicio: true, valorVendido: true, comFatura: true, taxaIva: true },
    }),
  ]);
  const real = resumoRealizado(eventos, inicio, hoje);
  return (
    <main>
      <h1>Meta do mês</h1>
      <div className="mt-5 max-w-md">
        <CartaoMeta modo="equipa" mes={meses.format(hoje)} fracao={fracaoMeta(real.faturacao, meta?.faturacao)} />
      </div>
    </main>
  );
}

export default async function Metas({ searchParams }: { searchParams: Promise<{ ano?: string }> }) {
  const session = await auth();
  if (!session?.user.membroId) redirect("/entrar");
  const hoje = hojeLisboa();
  if (session.user.papel === "EQUIPA") return <MetaEquipa hoje={hoje} />;
  if (session.user.papel !== "DIRECAO") redirect("/tarefas");

  const atual = hoje.getUTCFullYear();
  const pedido = Number((await searchParams).ano);
  const ano = Number.isInteger(pedido) && pedido >= 1900 && pedido <= 2100 ? pedido : atual;
  const inicio = new Date(Date.UTC(ano, 0, 1));
  const fim = new Date(Date.UTC(ano + 1, 0, 1));
  const [metas, eventos, oportunidades] = await Promise.all([
    db.meta.findMany({ where: { ano } }),
    db.evento.findMany({
      where: { fase: "CONFIRMADO", dataInicio: { gte: inicio, lt: fim, lte: hoje } },
      select: {
        id: true,
        fase: true,
        dataInicio: true,
        valorVendido: true,
        comFatura: true,
        taxaIva: true,
        satisfacao: true,
        custos: { select: { valor: true } },
      },
    }),
    db.oportunidade.findMany({
      where: { entrada: { gte: inicio, lt: fim } },
      select: { entrada: true, etapa: true },
    }),
  ]);
  const custosPorEvento = new Map(
    eventos.filter(({ custos }) => custos.length > 0).map(({ id, custos }) =>
      [id, custos.reduce((total, { valor }) => total + num(valor), 0)] as const,
    ),
  );

  function resultados(desde: Date, eventosDoPeriodo: typeof eventos, oportunidadesDoPeriodo: typeof oportunidades) {
    return {
      ...resumoRealizado(eventosDoPeriodo, desde, hoje),
      margem: margemRealizada(eventosDoPeriodo, custosPorEvento, desde, hoje),
      satisfacao: satisfacaoMedia(eventosDoPeriodo, hoje),
      leads: oportunidadesDoPeriodo.length,
      ...resumoPipeline(oportunidadesDoPeriodo.map(({ etapa }) => ({ etapa, valor: null }))),
    };
  }

  const anual = resultados(inicio, eventos, oportunidades);
  const metaAnualFaturacao = metas.reduce((total, meta) => total + num(meta.faturacao), 0);
  const metaAnualServicos = metas.reduce((total, meta) => total + (meta.nServicos ?? 0), 0);
  const anos = [...new Set([atual - 1, atual, atual + 1, ano])].sort((a, b) => a - b);

  return (
    <main>
      <h1>Metas e resultados</h1>
      <p className="mt-2 text-muted">
        Edite as metas mensais diretamente na tabela. Cada valor é guardado ao sair do campo.
      </p>
      <nav className="filtros mt-4" aria-label="Ano dos resultados">
        {anos.map((a) => (
          <Link key={a} href={`/metas?ano=${a}`} aria-pressed={a === ano} aria-current={a === ano ? "page" : undefined}>{a}</Link>
        ))}
      </nav>
      {anual.margem.semCustos > 0 && (
        <p className="mt-4 rounded-md bg-amber-bg p-3 text-sm text-amber">
          Há serviços sem custos lançados. A margem apresentada pode estar sobrestimada.
        </p>
      )}
      <div className="mt-4 overflow-x-auto rounded-lg bg-surface shadow-elev" role="region" tabIndex={0} aria-label={`Metas e resultados de ${ano}`}>
        <table key={ano} className="w-full text-left text-sm whitespace-nowrap">
          <thead>
            <tr>{cabecalhos.map((titulo) => <th key={titulo} scope="col" className="p-4">{titulo}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-line">
            {Array.from({ length: 12 }, (_, indice) => {
              const mes = indice + 1;
              const primeiroDia = new Date(Date.UTC(ano, indice, 1));
              const nome = meses.format(primeiroDia);
              const meta = metas.find((m) => m.mes === mes);
              const linha = resultados(
                primeiroDia,
                eventos.filter((evento) => evento.dataInicio.getUTCMonth() === indice),
                oportunidades.filter((oportunidade) => oportunidade.entrada.getUTCMonth() === indice),
              );
              const fracao = fracaoMeta(linha.faturacao, meta?.faturacao);

              return (
                <tr key={mes}>
                  <th scope="row" className="p-4 capitalize">{nome}</th>
                  <td className="p-4 whitespace-normal">
                    <CampoMeta ano={ano} mes={mes} campo="faturacao" titulo={`Meta de faturação de ${nome}`} valor={meta?.faturacao?.toString().replace(".", ",") ?? ""} />
                  </td>
                  <td className="p-4">{moeda.format(linha.faturacao)}</td>
                  <td className="p-4">
                    <span className={fracao !== null && fracao >= 1 ? "rounded bg-ok-bg px-1.5 py-0.5 text-ok" : undefined}>
                      {formataPercentagem(fracao)}
                    </span>
                  </td>
                  <td className="p-4 whitespace-normal">
                    <CampoMeta ano={ano} mes={mes} campo="nServicos" titulo={`Meta de serviços de ${nome}`} valor={meta?.nServicos?.toString() ?? ""} />
                  </td>
                  <td className="p-4">{linha.servicos}</td>
                  <td className="p-4">{linha.servicos ? `${moeda.format(linha.margem.margem)} · ${formataPercentagem(linha.margem.percentagem)}` : "—"}</td>
                  <td className="p-4">{formataNota(linha.satisfacao)}</td>
                  <td className="p-4">{linha.leads}</td>
                  <td className="p-4">{linha.ganhos}</td>
                  <td className="p-4">{linha.perdidos}</td>
                  <td className="p-4">{formataPercentagem(linha.conversao)}</td>
                </tr>
              );
            })}
          </tbody>
          <tfoot className="border-t border-line bg-sunk font-semibold">
            <tr>
              <th scope="row" className="p-4">Total {ano}</th>
              <td className="p-4">{moeda.format(metaAnualFaturacao)}</td>
              <td className="p-4">{moeda.format(anual.faturacao)}</td>
              <td className="p-4">{formataPercentagem(fracaoMeta(anual.faturacao, metaAnualFaturacao))}</td>
              <td className="p-4">{metaAnualServicos}</td>
              <td className="p-4">{anual.servicos}</td>
              <td className="p-4">{anual.servicos ? `${moeda.format(anual.margem.margem)} · ${formataPercentagem(anual.margem.percentagem)}` : "—"}</td>
              <td className="p-4">{formataNota(anual.satisfacao)}</td>
              <td className="p-4">{anual.leads}</td>
              <td className="p-4">{anual.ganhos}</td>
              <td className="p-4">{anual.perdidos}</td>
              <td className="p-4">{formataPercentagem(anual.conversao)}</td>
            </tr>
          </tfoot>
        </table>
      </div>
    </main>
  );
}
