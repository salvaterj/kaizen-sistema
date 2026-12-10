import Link from "next/link";
import { estadoDossie, portoesFeitos, saldoEvento, TOTAL_PORTOES } from "~/server/calc/evento";
import { num } from "~/server/calc/numero";
import { db } from "~/server/db";
import { AnelProntidao } from "../hoje/anel-prontidao";
import { Etiqueta, Ligacao } from "./blocos";
import { acessoEvento, eur, fase, hojeLisboa, intervaloEvento, membroAtual, participacaoEvento, urlDossie } from "./lib";
import "./dossies.css";

export const metadata = { title: "Dossiês" };

const FILTROS = ["Próximos", "Pré-dossiê", "Pagamento pendente", "Sem pós-serviço", "Executados", "Cancelados", "Todos"] as const;
type Filtro = (typeof FILTROS)[number];

function urlLista(filtro: Filtro, meus: boolean) {
  const query = new URLSearchParams();
  if (filtro !== "Próximos") query.set("f", filtro);
  if (meus) query.set("meus", "1");
  return `/dossies${query.size ? `?${query}` : ""}`;
}

export default async function Dossies({ searchParams }: { searchParams: Promise<{ f?: string; meus?: string; apagado?: string }> }) {
  const [membro, query] = await Promise.all([membroAtual(), searchParams]);
  const completo = membro.papel !== "LEITURA";
  const filtro: Filtro = completo ? (FILTROS.find(x => x === query.f) ?? "Próximos") : "Todos";
  const meus = completo && query.meus === "1";
  const ordem = filtro === "Próximos" ? "asc" : "desc";
  const eventos = await db.evento.findMany({
    where: { AND: [acessoEvento(membro), ...(meus ? [participacaoEvento(membro.id)] : [])] },
    select: {
      id: true, numero: true, fase: true, dataInicio: true, dataFim: true, horario: true, ocasiao: true, cidade: true, pessoas: true,
      cliente: { select: { nome: true } }, chef: { select: { nome: true } },
      menuAprovado: true, grupoFeito: true, horarioAvisado: true, briefingDado: true,
      ...(completo ? { sinalRecebido: true, pagoFinal: true, posServicoFeito: true, valorVendido: true, travelFee: true, valorSinal: true } : {}),
    },
    orderBy: [{ dataInicio: ordem }, { numero: ordem }],
  });
  const hoje = hojeLisboa();
  const lista = eventos.map(evento => {
    const e = { ...evento, sinalRecebido: evento.sinalRecebido ?? false, pagoFinal: evento.pagoFinal ?? false };
    return { evento: e, estado: completo ? estadoDossie(e, hoje) : undefined, feitos: portoesFeitos(e) };
  }).filter(({ evento: e, estado }) => {
    const passou = (e.dataFim ?? e.dataInicio) < hoje;
    if (filtro === "Todos") return true;
    if (filtro === "Próximos") return e.fase !== "CANCELADO" && !passou;
    if (filtro === "Pré-dossiê") return estado === "Pré-dossiê";
    if (filtro === "Pagamento pendente") return estado === "Pagamento pendente";
    if (filtro === "Sem pós-serviço") return e.fase === "CONFIRMADO" && passou && !e.posServicoFeito;
    if (filtro === "Executados") return estado === "Executado";
    return estado === "Cancelado";
  });

  return (
    <main>
      <div className="dossie-linha mb-4 justify-between">
        <h1>Dossiês de eventos</h1>
        {completo && <Ligacao href="/dossies/novo" primaria>Novo dossiê</Ligacao>}
      </div>
      {query.apagado && <p role="status" className="mb-3 text-sm text-ok">Dossiê apagado.</p>}
      {completo && (
        <nav className="filtros" aria-label="Filtrar dossiês">
          {FILTROS.map(x => (
            <Link key={x} href={urlLista(x, meus)} aria-pressed={filtro === x} prefetch={false} replace>{x}</Link>
          ))}
          <Link href={urlLista(filtro, !meus)} aria-pressed={meus} prefetch={false} replace>Só onde estou</Link>
        </nav>
      )}
      <div className="mt-3 overflow-x-auto rounded-lg bg-surface shadow-elev">
        <table className="w-full text-left text-sm">
          <thead>
            <tr>
              {["Data", "Cliente · ocasião", "Pessoas", "Chef", "Prontidão", "Estado", ...(completo ? ["Valor", "Saldo"] : [])].map(titulo =>
                <th className="px-3 py-2.5" scope="col" key={titulo}>{titulo}</th>
              )}
            </tr>
          </thead>
          <tbody>
            {lista.map(({ evento: e, estado, feitos }) => {
              const saldo = completo ? saldoEvento(e) : 0;
              return (
                <tr key={e.id} className="dossie-fila border-t border-line focus-within:bg-sunk hover:bg-sunk">
                  <td className="whitespace-nowrap px-3 py-3">
                    {intervaloEvento(e.dataInicio, e.dataFim)}
                    {e.horario && <div className="text-xs text-muted">{e.horario}</div>}
                  </td>
                  <td className="min-w-36 px-3 py-3">
                    <Link className="dossie-fila-link block font-semibold hover:underline" href={urlDossie(e.id)} prefetch={false}>{e.cliente.nome} · Nº {e.numero}</Link>
                    <div className="text-xs text-muted">{[e.ocasiao, e.cidade].filter(Boolean).join(" · ")}</div>
                  </td>
                  <td className="px-3 py-3">{e.pessoas ?? "—"}</td>
                  <td className="px-3 py-3">{e.chef?.nome ?? "—"}</td>
                  <td className="whitespace-nowrap px-3 py-3"><AnelProntidao feitos={feitos} total={completo ? TOTAL_PORTOES : TOTAL_PORTOES - 1} /></td>
                  <td className="px-3 py-3"><Etiqueta estado={estado}>{fase(e.fase)}</Etiqueta></td>
                  {completo && (
                    <>
                      <td className="whitespace-nowrap px-3 py-3">{e.valorVendido == null ? "—" : eur(num(e.valorVendido))}</td>
                      <td className="whitespace-nowrap px-3 py-3">{saldo ? eur(saldo) : "—"}</td>
                    </>
                  )}
                </tr>
              );
            })}
            {!lista.length && <tr><td colSpan={completo ? 8 : 6} className="border-t border-line p-5 text-muted">Sem dossiês neste filtro.</td></tr>}
          </tbody>
        </table>
      </div>
    </main>
  );
}
