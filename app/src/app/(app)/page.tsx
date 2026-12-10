import Link from "next/link";
import { redirect } from "next/navigation";

import { auth } from "~/server/auth";
import { contarCarteira } from "~/server/calc/cliente";
import { estadoDossie, portoesFeitos } from "~/server/calc/evento";
import { fracaoMeta, margemRealizada, resumoRealizado, satisfacaoMedia } from "~/server/calc/meta";
import { parametroNumerico } from "~/server/calc/numero";
import { ETAPAS_ABERTAS, probabilidadesEtapa, resumoPipeline } from "~/server/calc/pipeline";
import { db } from "~/server/db";
import { ROTINA, periodo } from "./rotina/dados";
import { CartaoIndicadores } from "./hoje/cartao-indicadores";
import { CartaoMeta, type DadosMeta } from "./hoje/cartao-meta";
import { CartaoProximos } from "./hoje/cartao-proximos";
import { CartaoRotina } from "./hoje/cartao-rotina";
import { dataDiaMes, eur, linhaSecundaria, nota, pct } from "./hoje/formato";

export const metadata = { title: "Hoje" };
export const dynamic = "force-dynamic";

type Item = { titulo: string; detalhe?: string; href?: string };
type Linha = { titulo: string; itens: Item[]; discreta?: boolean };

function diaLisboa() {
  return new Date(`${new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Lisbon" }).format(new Date())}T00:00:00Z`);
}

function somarDias(data: Date, dias: number) {
  return new Date(data.getTime() + dias * 86400000);
}

function dataCurta(data: Date) {
  return new Intl.DateTimeFormat("pt-PT", { day: "2-digit", month: "short", timeZone: "UTC" }).format(data);
}

function proximaData(data: Date, hoje: Date) {
  const ano = hoje.getUTCFullYear();
  let proxima = new Date(Date.UTC(ano, data.getUTCMonth(), data.getUTCDate()));
  if (proxima < hoje) proxima = new Date(Date.UTC(ano + 1, data.getUTCMonth(), data.getUTCDate()));
  return proxima;
}

export default async function Hoje() {
  const sessao = await auth();
  if (!sessao?.user.membroId) redirect("/entrar");
  if (sessao.user.papel === "LEITURA") redirect("/tarefas");

  const hoje = diaLisboa();
  const fim3 = somarDias(hoje, 3);
  const fim7 = somarDias(hoje, 7);
  const direcao = sessao.user.papel === "DIRECAO";
  const ano = hoje.getUTCFullYear(), mes = hoje.getUTCMonth();
  const inicioMes = new Date(Date.UTC(ano, mes, 1)), inicioAno = new Date(Date.UTC(ano, 0, 1));
  const idsRotinaDiaria = ROTINA.filter((r) => r[1] === "Diário").map((r) => r[0] as string);
  const [tarefas, mencoes, eventos, todasOportunidades, clientes, datas, ocorrencias, parceiros, convidados, parametros, tarefasAbertas, meta, rotinaFeitas, custosAno] = await Promise.all([
    db.tarefa.findMany({
      where: { responsavelId: sessao.user.membroId, feito: false, vencimento: { lte: fim3 } },
      select: { id: true, titulo: true, vencimento: true },
      orderBy: { vencimento: "asc" },
    }),
    db.mencao.findMany({
      where: { membroId: sessao.user.membroId, lidaEm: null },
      select: { comentario: { select: { texto: true, autor: { select: { nome: true } }, evento: { select: { id: true, numero: true } } } } },
    }),
    db.evento.findMany({
      where: { fase: "CONFIRMADO" },
      select: { id: true, numero: true, fase: true, clienteId: true, dataInicio: true, dataFim: true, ocasiao: true, horario: true, hora: true, pessoas: true, valorVendido: true, comFatura: true, taxaIva: true, satisfacao: true, pagoFinal: true, posServicoFeito: true, sinalRecebido: true, menuAprovado: true, grupoFeito: true, horarioAvisado: true, briefingDado: true, cliente: { select: { nome: true } } },
    }),
    db.oportunidade.findMany({
      select: { etapa: true, valor: true, nomeLead: true, cliente: { select: { nome: true } }, followUp: true },
    }),
    db.cliente.findMany({
      where: { apagadoEm: null },
      select: { id: true, nome: true, rgpd: true, proximoContacto: true, aniversario: true, anivFeitoAno: true },
    }),
    db.dataEspecial.findMany({
      where: { cliente: { apagadoEm: null } },
      select: { nome: true, deQuem: true, data: true, feitoAno: true, cliente: { select: { id: true, nome: true } } },
    }),
    db.ocorrencia.findMany({ where: { estado: { not: "Resolvida" } }, select: { descricao: true, cliente: { select: { nome: true } } } }),
    db.parceiro.findMany({ select: { nome: true, ultimoContacto: true } }),
    db.convidado.findMany({
      where: { confirmado: "Sim", followUpFeito: false, evento: { data: { lt: hoje } } },
      select: { nome: true, cliente: { select: { nome: true } }, parceiro: { select: { nome: true } }, evento: { select: { nome: true } } },
    }),
    db.parametro.findMany({ where: { chave: { in: ["alertaDias", "cadenciaParceiroDias", "ativoDias", "riscoDias", ...ETAPAS_ABERTAS.map((e) => `prob_${e}`), "prob_GANHO", "prob_PERDIDO"] } }, select: { chave: true, valor: true } }),
    db.tarefa.count({ where: { responsavelId: sessao.user.membroId, feito: false } }),
    db.meta.findUnique({ where: { ano_mes: { ano, mes: mes + 1 } }, select: { faturacao: true, nServicos: true } }),
    db.rotinaCheck.count({ where: { membroId: sessao.user.membroId, tarefaId: { in: idsRotinaDiaria }, periodo: periodo("Diário") ?? "" } }),
    // Custos: só para a DIREÇÃO. Para os restantes papéis a consulta nem sequer é feita.
    direcao
      ? db.custo.groupBy({ by: ["eventoId"], where: { eventoId: { not: null }, evento: { fase: "CONFIRMADO", dataInicio: { gte: inicioAno, lte: hoje } } }, _sum: { valor: true } })
      : Promise.resolve(null),
  ]);
  const oportunidades = todasOportunidades.filter((o) => ETAPAS_ABERTAS.includes(o.etapa) && o.followUp && o.followUp <= hoje);

  const parametro = (chave: string, padrao: number) => {
    const valor = Number(parametros.find((p) => p.chave === chave)?.valor);
    return Number.isFinite(valor) && valor > 0 ? valor : padrao;
  };
  const prazo = parametro("alertaDias", 42);
  const cadencia = parametro("cadenciaParceiroDias", 30);
  const eventoItem = (e: (typeof eventos)[number]): Item => ({
    titulo: e.cliente.nome,
    detalhe: [e.ocasiao, dataCurta(e.dataInicio)].filter(Boolean).join(" · "),
    href: `/dossies/${e.id}`,
  });
  const tarefaItem = (t: (typeof tarefas)[number]): Item => ({
    titulo: t.titulo,
    detalhe: t.vencimento ? dataCurta(t.vencimento) : undefined,
    href: `/tarefas?abrir=${encodeURIComponent(t.id)}#tarefa-${encodeURIComponent(t.id)}`,
  });
  const datasPendentes = datas.map((d) => ({ ...d, proxima: proximaData(d.data, hoje) })).filter((d) => d.feitoAno !== d.proxima.getUTCFullYear());
  const aniversarios = clientes.filter((c) => c.aniversario).map((c) => ({ ...c, proxima: proximaData(c.aniversario!, hoje) })).filter((c) => c.anivFeitoAno !== c.proxima.getUTCFullYear());
  const dataItem = (d: (typeof datasPendentes)[number]): Item => ({ titulo: `${d.nome} · ${d.deQuem} de ${d.cliente.nome}`, detalhe: dataCurta(d.proxima), href: `/clientes/${d.cliente.id}` });
  const aniversarioItem = (c: (typeof aniversarios)[number]): Item => ({ titulo: c.nome, detalhe: dataCurta(c.proxima), href: `/clientes/${c.id}` });
  const followItem = (o: (typeof oportunidades)[number]): Item => ({ titulo: o.cliente?.nome ?? o.nomeLead ?? "Lead", detalhe: o.followUp ? dataCurta(o.followUp) : undefined, href: "/pipeline" });
  const linhas: Linha[] = [
    { titulo: "As minhas tarefas atrasadas", itens: tarefas.filter((t) => t.vencimento! < hoje).map(tarefaItem) },
    { titulo: "As minhas tarefas para hoje", itens: tarefas.filter((t) => t.vencimento?.getTime() === hoje.getTime()).map(tarefaItem) },
    { titulo: "Menções para mim nos dossiês", itens: mencoes.map(({ comentario }) => ({ titulo: `${comentario.autor.nome}: ${comentario.texto}`, detalhe: `Dossiê #${comentario.evento.numero}`, href: `/dossies/${comentario.evento.id}` })) },
    { titulo: "Eventos nos próximos 7 dias com portões em falta", itens: eventos.filter((e) => e.dataInicio >= hoje && e.dataInicio <= fim7 && ![e.sinalRecebido, e.menuAprovado, e.grupoFeito, e.horarioAvisado, e.briefingDado].every(Boolean)).map(eventoItem) },
    { titulo: "Eventos com pagamento pendente", itens: eventos.filter((e) => (e.dataFim ?? e.dataInicio) < hoje && !e.pagoFinal).map(eventoItem) },
    { titulo: "Follow-ups atrasados", itens: oportunidades.filter((o) => o.followUp! < hoje).map(followItem) },
    { titulo: "Follow-ups para hoje", itens: oportunidades.filter((o) => o.followUp?.getTime() === hoje.getTime()).map(followItem) },
    { titulo: "Datas especiais nos próximos 7 dias", itens: datasPendentes.filter((d) => d.proxima <= fim7).map(dataItem) },
    { titulo: "Aniversários de clientes nos próximos 7 dias", itens: aniversarios.filter((c) => c.proxima <= fim7).map(aniversarioItem) },
    { titulo: "Eventos sem pós-serviço", itens: eventos.filter((e) => (e.dataFim ?? e.dataInicio) < hoje && !e.posServicoFeito).map(eventoItem) },
    { titulo: "Ocorrências por resolver", itens: ocorrencias.map((o) => ({ titulo: o.cliente?.nome ?? "Sem cliente", detalhe: o.descricao, href: "/ocorrencias" })) },
    { titulo: "Parceiros por contactar", itens: parceiros.filter((p) => !p.ultimoContacto || somarDias(p.ultimoContacto, cadencia) < hoje).map((p) => ({ titulo: p.nome, href: "/parceiros" })) },
    { titulo: "Contactos de clientes vencidos", itens: clientes.filter((c) => c.proximoContacto && c.proximoContacto <= hoje).map((c) => ({ titulo: c.nome, detalhe: dataCurta(c.proximoContacto!), href: `/clientes/${c.id}` })) },
    { titulo: "Follow-up de convidados após evento", itens: convidados.map((c) => ({ titulo: c.cliente?.nome ?? c.parceiro?.nome ?? c.nome ?? "Convidado", detalhe: c.evento.nome, href: "/relacionamento" })) },
    { titulo: "Clientes sem consentimento RGPD", itens: clientes.filter((c) => !c.rgpd).map((c) => ({ titulo: c.nome, href: `/clientes/${c.id}` })) },
    { titulo: "As minhas tarefas nos próximos 3 dias", itens: tarefas.filter((t) => t.vencimento! > hoje).map(tarefaItem), discreta: true },
    { titulo: `Datas a preparar (próximos ${prazo} dias)`, itens: [...datasPendentes.filter((d) => d.proxima > fim7 && d.proxima <= somarDias(hoje, prazo)).map(dataItem), ...aniversarios.filter((c) => c.proxima > fim7 && c.proxima <= somarDias(hoje, prazo)).map(aniversarioItem)], discreta: true },
  ];
  const proximos = eventos.filter((e) => (e.dataFim ?? e.dataInicio) >= hoje).sort((a, b) => a.dataInicio.getTime() - b.dataInicio.getTime()).slice(0, 5);

  // Coluna direita: tudo calculado por funções puras (src/server/calc).
  const carteira = contarCarteira(clientes.map((c) => c.id), eventos, hoje, { ativoDias: parametroNumerico(parametros, "ativoDias", 180, { min: 1, max: 3650 }), riscoDias: parametroNumerico(parametros, "riscoDias", 365, { min: 1, max: 3650 }) });
  const comercial = resumoPipeline(todasOportunidades, probabilidadesEtapa(parametros));
  const realMes = resumoRealizado(eventos, inicioMes, hoje);
  const fracao = fracaoMeta(realMes.faturacao, meta?.faturacao);
  const nomeMes = new Intl.DateTimeFormat("pt-PT", { month: "long", timeZone: "UTC" }).format(hoje);
  // A EQUIPA só recebe a percentagem; valores em euros e serviços só entram no objeto da DIREÇÃO.
  const dadosMeta: DadosMeta = direcao
    ? { modo: "direcao", mes: nomeMes, fracao, faturacao: realMes.faturacao, metaFaturacao: meta?.faturacao && Number(meta.faturacao) > 0 ? Number(meta.faturacao) : null, servicos: realMes.servicos, metaServicos: meta?.nServicos && meta.nServicos > 0 ? meta.nServicos : null }
    : { modo: "equipa", mes: nomeMes, fracao };
  // Resultados (euros, margem): só existem para a DIREÇÃO, `custosAno` é null para os restantes.
  const resultados = direcao && custosAno ? (() => {
    const realAno = resumoRealizado(eventos, inicioAno, hoje);
    const margem = margemRealizada(eventos, new Map(custosAno.map((c) => [c.eventoId!, c._sum.valor])), inicioAno, hoje);
    const satisfacao = satisfacaoMedia(eventos, hoje);
    return { faturacaoMes: realMes.faturacao, faturacaoAno: realAno.faturacao, margem, satisfacao };
  })() : null;

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-8">
      <h1>O meu trabalho</h1>
      <p className="mt-2 text-sm text-muted">{linhas.filter((linha) => !linha.discreta).reduce((total, linha) => total + linha.itens.length, 0)} assuntos a acompanhar · {sessao.user.nome} · {new Intl.DateTimeFormat("pt-PT", { weekday: "long", day: "numeric", month: "long", timeZone: "Europe/Lisbon" }).format(new Date())}</p>
      <nav aria-label="Vista" className="work-tabs">
        <span aria-current="page">Hoje</span>
        <Link href="/tarefas">As minhas tarefas ({tarefasAbertas})</Link>
      </nav>
      <div className="grid items-start gap-3 lg:grid-cols-[minmax(0,2fr)_minmax(260px,1fr)]">
        <section className="rounded-lg bg-surface p-4 shadow-elev">
          <h2 className="mb-2">O que precisa de atenção</h2>
          <div className="divide-y divide-line">
            {linhas.map((linha) => (
              <details key={linha.titulo} open={linha.itens.length > 0 && (linha.titulo === "As minhas tarefas atrasadas" || linha.titulo === "As minhas tarefas para hoje") || undefined} className="group py-1">
                <summary className={`flex cursor-pointer items-center gap-3 text-sm ${linha.itens.length ? "font-semibold" : "text-muted"}`}>
                  <span className={`inline-flex h-7 min-w-7 items-center justify-center rounded-md px-1 text-xs ${linha.itens.length && !linha.discreta ? "bg-red-bg text-red" : "bg-sunk text-muted"}`}>{linha.itens.length}</span>
                  <span className="flex-1">{linha.titulo}</span><span aria-hidden>›</span>
                </summary>
                <ul className="ml-10 mt-2 space-y-1">
                  {linha.itens.length ? linha.itens.map((item, i) => (
                    <li key={i} className="rounded-md px-2 py-1.5 text-sm">
                      {item.href ? <Link className="block rounded py-1 underline-offset-2 hover:underline focus-visible:outline-2" href={item.href}>{item.titulo}</Link> : <span>{item.titulo}</span>}
                      {item.detalhe && <span className="block text-xs text-muted">{item.detalhe}</span>}
                    </li>
                  )) : <li className="text-sm text-muted">Nada pendente.</li>}
                </ul>
              </details>
            ))}
          </div>
        </section>
        <div className="grid gap-3">
          <CartaoProximos eventos={proximos.map((e) => ({ id: e.id, data: dataDiaMes(e.dataInicio), titulo: [e.cliente.nome, e.ocasiao].filter(Boolean).join(" · "), secundaria: linhaSecundaria(e.horario, e.hora, e.pessoas), estado: estadoDossie(e, hoje), portoes: portoesFeitos(e) }))} />
          <CartaoRotina feitas={rotinaFeitas} total={idsRotinaDiaria.length} />
          <CartaoMeta {...dadosMeta} />
          <CartaoIndicadores titulo="Carteira" subtitulo={`${carteira.total} clientes`} itens={[{ valor: String(carteira.novos), rotulo: "Novos" }, { valor: String(carteira.ativos), rotulo: "Ativos" }, { valor: String(carteira.emRisco), rotulo: "Em risco", tom: carteira.emRisco ? "amber" : undefined }, { valor: String(carteira.inativos), rotulo: "Inativos" }]} />
          <CartaoIndicadores titulo="Comercial" itens={[{ valor: eur(comercial.valorAberto), rotulo: `Pipeline em aberto (${comercial.abertas})` }, { valor: eur(comercial.ponderado), rotulo: "Pipeline ponderado" }, { valor: comercial.conversao === null ? "—" : pct(comercial.conversao), rotulo: "Taxa de conversão" }]} />
          {resultados && (
            <CartaoIndicadores
              titulo="Resultados · só direção"
              itens={[
                { valor: eur(resultados.faturacaoMes), rotulo: "Faturação do mês" },
                { valor: eur(resultados.faturacaoAno), rotulo: `Faturação ${ano}` },
                { valor: resultados.margem.servicos ? eur(resultados.margem.margem) : "—", rotulo: `Margem ${ano} (sem IVA)${resultados.margem.percentagem === null ? "" : ` · ${pct(resultados.margem.percentagem)}`}` },
                { valor: resultados.satisfacao === null ? "—" : nota(resultados.satisfacao), rotulo: "Satisfação média" },
              ]}
              aviso={resultados.margem.semCustos ? `${resultados.margem.semCustos} ${resultados.margem.semCustos === 1 ? "serviço sem custos lançados" : "serviços sem custos lançados"}: a margem pode estar sobrestimada.` : undefined}
            />
          )}
          <div className="flex flex-wrap gap-2">
            <Link href="/dossies/novo" className="rounded-md bg-primary px-3 text-sm font-medium text-on-primary">Novo dossiê</Link>
            <Link href="/tarefas?nova=1" className="inline-flex min-h-8 items-center rounded-md bg-surface px-3 text-sm font-medium shadow-elev">Nova tarefa</Link>
            <Link href="/pipeline?novo=1" className="inline-flex min-h-8 items-center rounded-md bg-surface px-3 text-sm font-medium shadow-elev">Novo lead</Link>
            <Link href="/clientes/novo" className="inline-flex min-h-8 items-center rounded-md bg-surface px-3 text-sm font-medium shadow-elev">Novo cliente</Link>
          </div>
        </div>
      </div>
    </main>
  );
}
