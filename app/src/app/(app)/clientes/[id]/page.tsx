import Link from "next/link";
import { notFound } from "next/navigation";
import { etapaAberta, type EtapaPipeline } from "~/server/calc/pipeline";
import { diasEntre } from "~/server/calc/numero";
import { AcoesData, AlertaData } from "../../datas/controlos";
import { dataCurta, hojeLisboa } from "../../datas/lib";
import { data, dataPt } from "../../dossies/lib";
import { acesso, auditarClientes, botao, botaoSecundario, euros } from "../dados";
import { Dados, Estado, Nivel, Secao, Vazio } from "../elementos";
import { obterFicha } from "../ficha";
import { Eventos } from "../historico";
import "../clientes.css";

export const metadata = { title: "Ficha do cliente" };

const etapas: Record<EtapaPipeline, string> = {
  LEAD: "Lead",
  PROPOSTA_ENVIADA: "Proposta enviada",
  NEGOCIACAO: "Negociação",
  GANHO: "Ganho",
  PERDIDO: "Perdido",
};

const confirmar: Record<string, string> = {
  perfil: "Perfil guardado.",
  data: "Data atualizada.",
  mimo: "Mimo registado.",
  associado: "Cliente criado e associado à oportunidade.",
};

export default async function Ficha({ params, searchParams }: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ guardado?: string; erro?: string }>;
}) {
  const membro = await acesso();
  const { id } = await params;
  const { guardado, erro } = await searchParams;
  const hoje = hojeLisboa();
  const ficha = await obterFicha(id, membro, hoje);
  if (!ficha) notFound();
  await auditarClientes(membro.id, [id], "VER", "ficha");

  const { cliente: c, resumo, responsavel, datas, ocorrencias } = ficha;
  const operacao = membro.papel !== "LEITURA";
  const direcao = membro.papel === "DIRECAO";
  const telefone = c.telemovel?.replace(/[^\d+]/g, "");
  const whatsapp = telefone?.replace(/\D/g, "") ?? "";
  const paEmail = c.contactoPA?.match(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/)?.[0];
  const paTel = c.contactoPA?.match(/\+?\d[\d\s().-]{7,}\d/)?.[0]?.replace(/[^\d+]/g, "");
  const proximoContacto = c.proximoContacto;
  const vencido = proximoContacto && proximoContacto <= hoje;
  const feitos = c.eventos.filter((evento) => evento.fase === "CONFIRMADO" && evento.dataInicio <= hoje);
  const proximos = c.eventos.filter((evento) => evento.fase === "CONFIRMADO" && evento.dataInicio > hoje).reverse();
  const outros = c.eventos.filter((evento) => evento.fase !== "CONFIRMADO");
  const ultimoComNota = feitos.find((evento) => evento.notasProximo?.trim());
  const mimo = c.mimos[0];

  return (
    <main className="cliente-ficha">
      <Link href="/clientes" prefetch={false} className="text-sm text-muted">‹ Clientes</Link>
      {guardado && confirmar[guardado] && <p role="status" className="mt-3 text-sm text-ok">{confirmar[guardado]}</p>}
      {erro && <p role="alert" className="mt-3 rounded-md bg-red-bg p-3 text-red">Não foi possível atualizar a data.</p>}
      <header className="mt-3 rounded-lg bg-surface p-4 shadow-elev">
        <div className="flex flex-wrap items-center gap-2">
          {c.nivel && <Nivel nivel={c.nivel} />} <Estado estado={resumo.estado} />
          <span className="cliente-tag">{c.codigo}</span>
        </div>
        <h1 className="mt-2">{c.nome}</h1>
        {(c.empresaFamilia || c.cidadePais) && <p className="mt-1 text-muted">
          {[c.empresaFamilia, c.cidadePais].filter(Boolean).join(" · ")}
        </p>}
        {c.alergias && <div role="note" className="cliente-alergias mt-3 rounded-md px-3 py-2">
          <strong>Alergias e restrições</strong>
          <p className="whitespace-pre-wrap">{c.alergias}</p>
        </div>}

        <div className="mt-4 flex flex-wrap items-center gap-2">
          {telefone && <a className={botaoSecundario} href={`tel:${telefone}`}>Ligar</a>}
          {c.email && <a className={botaoSecundario} href={`mailto:${encodeURIComponent(c.email)}`}>Email</a>}
          {whatsapp && <a className={botaoSecundario} href={`https://wa.me/${whatsapp}`} target="_blank" rel="noopener noreferrer">WhatsApp</a>}
          {paEmail && <a className={botaoSecundario} href={`mailto:${encodeURIComponent(paEmail)}`}>Email PA</a>}
          {paTel && <a className={botaoSecundario} href={`tel:${paTel}`}>Ligar PA</a>}
          {operacao && <Link className={botaoSecundario} href={`/modelos/escrever?cliente=${id}`} prefetch={false}>Escrever mensagem</Link>}
          <Link className={botaoSecundario} href={`/tarefas?cliente=${id}${operacao ? "&tab=equipa" : ""}`}>Ver tarefas</Link>
        </div>

        {operacao && <div className="mt-2 flex flex-wrap items-center gap-2">
          <Link className={botao} href={`/dossies/novo?cliente=${id}`}>Novo dossiê</Link>
          <Link className={botaoSecundario} href={`/pipeline?novo=1&cliente=${id}`}>Novo lead</Link>
          <Link className={botaoSecundario} href={`/datas?novo=1&cliente=${id}`} prefetch={false}>Nova data</Link>
          <Link className={botaoSecundario} href={`/clientes/${id}/mimos/novo`} prefetch={false}>Registar mimo</Link>
          <Link className={botaoSecundario} href={`/ocorrencias?cliente=${id}&estado=todas`}>Ocorrências do cliente</Link>
          <Link className={botaoSecundario} href={`/clientes/${id}/editar`} prefetch={false}>Editar perfil</Link>
          <form action="/clientes/exportar" method="post">
            <input type="hidden" name="ambito" value="ficha" />
            <input type="hidden" name="cliente" value={id} />
            <button className={botaoSecundario}>Exportar ficha</button>
          </form>
        </div>}
      </header>

      {ultimoComNota && <aside className="mt-3 rounded-lg bg-sunk p-4">
        <p className="secao-rotulo">Nota do último serviço · {dataPt(ultimoComNota.dataInicio)}</p>
        <p className="whitespace-pre-wrap">{ultimoComNota.notasProximo}</p>
      </aside>}

      <nav className="work-tabs" aria-label="Secções da ficha">
        {proximos.length > 0 && <a href="#proximos">Próximos eventos</a>}
        <a href="#preferencias">Preferências</a>
        <a href="#datas">Datas</a>
        <a href="#contactos">Contactos</a>
        <a href="#historico">Histórico</a>
      </nav>

      {proximos.length > 0 && <Eventos id="proximos" titulo="Próximos eventos" eventos={proximos} hoje={hoje} direcao={direcao} />}

      <div className="mt-5 grid items-start gap-3 md:grid-cols-2">
        <Secao titulo="Informações pessoais">
          <Dados linhas={[["Trabalho", c.trabalho], ["Hobbies", c.hobbies], ["Família / acompanhantes", c.familia], ["Outras informações", c.infoPessoal]]} />
        </Secao>
        <Secao titulo="Preferências" id="preferencias">
          <Dados linhas={[["Gastronomia", c.prefGastronomia], ["Vinhos / bebidas", c.prefVinhos], ["Serviço / ambiente", c.prefAmbiente]]} />
        </Secao>
        <Secao titulo={direcao ? "Valor" : "Serviços"}>
          <Dados linhas={[
            ["Serviços realizados", resumo.servicos],
            ...(direcao ? [
              ["Receita total", euros.format(resumo.receita)],
              ["Ticket médio", resumo.ticket == null ? null : euros.format(resumo.ticket)],
            ] as [string, string | null][] : []),
            ["Último serviço", resumo.ultimo && `${dataPt(resumo.ultimo)} · ${resumo.diasDesde === 0 ? "hoje" : `há ${resumo.diasDesde} dias`}`],
          ]} />
        </Secao>
        <Secao titulo="Próximos passos">
          <Dados linhas={[
            ["Próximo contacto", proximoContacto && <>
              {dataPt(proximoContacto)} {vencido && <span className="cliente-tag perigo">Vencido</span>}
            </>],
            ["Ação prevista", c.acaoPrevista],
            ["Notas", c.notas],
          ]} />
        </Secao>
        <Secao titulo="Datas" id="datas">
          {datas.length ? <ul className="divide-y divide-line">
            {datas.map((linha) => <li key={`${linha.tipo}-${linha.id}`} className="py-3 first:pt-0 last:pb-0">
              <div className="flex flex-wrap items-start justify-between gap-2 text-sm">
                <div>
                  <time dateTime={data(linha.proxima)} className="font-semibold">{dataCurta.format(linha.proxima)}</time>
                  {" · "}{linha.nome}
                  <div className="text-muted">{linha.deQuem}</div>
                  {linha.ideia && <p className="whitespace-pre-wrap">{linha.ideia}</p>}
                </div>
                <div className="text-right">
                  <span className="mr-2 text-muted">{linha.dias === 0 ? "Hoje" : linha.dias === 1 ? "1 dia" : `${linha.dias} dias`}</span>
                  <AlertaData alerta={linha.alerta} />
                </div>
              </div>
              {operacao && <div className="mt-2"><AcoesData linha={linha} cliente={id} /></div>}
            </li>)}
          </ul> : <Vazio>Sem datas registadas.</Vazio>}
        </Secao>

        {operacao && <Secao titulo="Pipeline">
          {c.oportunidades?.length ? <ul className="divide-y divide-line">
            {c.oportunidades.map((o) => {
              const dias = o.followUp && etapaAberta(o.etapa) ? diasEntre(o.followUp, hoje) : null;
              return <li key={o.id} className="flex flex-wrap justify-between gap-2 py-2 text-sm first:pt-0 last:pb-0">
                <div>
                  <strong>{o.tipoEvento || "Oportunidade"}</strong>
                  <p className="text-muted">{etapas[o.etapa]}{o.dataEvento && ` · ${dataPt(o.dataEvento)}`}</p>
                  {dias !== null && <p>Follow-up · {dataPt(o.followUp)} {dias <= 7 && (
                    <span className={`cliente-tag ${dias <= 0 ? "perigo" : "aviso"}`}>
                      {dias < 0 ? "Atrasado" : dias === 0 ? "Hoje" : "Esta semana"}
                    </span>
                  )}</p>}
                </div>
                {direcao && o.valor != null && <span>{euros.format(Number(o.valor))}</span>}
              </li>;
            })}
          </ul> : <Vazio>Sem oportunidades registadas.</Vazio>}
        </Secao>}

        {operacao && <Secao titulo="Ocorrências">
          {ocorrencias.length ? <ul className="divide-y divide-line">
            {ocorrencias.map((o) => <li key={o.id} className="flex flex-wrap justify-between gap-2 py-2 text-sm first:pt-0 last:pb-0">
              <div>
                <p className="whitespace-pre-wrap">{o.descricao}</p>
                <p className="text-muted">{dataPt(o.data)} · {o.tipo}{o.gravidade && ` · ${o.gravidade}`}</p>
              </div>
              <span className={`cliente-tag self-start ${o.estado === "Resolvida" ? "ok" : "aviso"}`}>{o.estado}</span>
            </li>)}
          </ul> : <Vazio>Sem ocorrências registadas.</Vazio>}
        </Secao>}

        <Secao titulo="Identificação e contactos" id="contactos">
          <Dados linhas={[
            ["Telemóvel", c.telemovel], ["Email", c.email], ["Assistente / PA", c.contactoPA], ["Morada", c.morada], ["Idioma", c.idioma],
            ["Consentimento RGPD", c.rgpd ? (c.rgpdData ? `Sim · desde ${dataPt(c.rgpdData)}` : "Sim") : (
              <span className="cliente-tag perigo">Sem consentimento</span>
            )],
            ["NDA", c.nda ? "Assinado" : "Não assinado"],
          ]} />
        </Secao>
        <Secao titulo="Relação e mimos">
          <Dados linhas={[
            ["Origem", c.origem],
            ["Recomendado por", c.recomendadoPor],
            ["Parceiro de origem", c.parceiroOrigem?.nome],
            ["Responsável", responsavel?.nome],
            ["Último mimo", mimo && `${mimo.oque} · ${dataPt(mimo.data)}`],
          ]} />
          {c.mimos.length > 0 && <details className="mt-3 border-t border-line pt-2">
            <summary className="cursor-pointer text-sm">Histórico de mimos ({c.mimos.length})</summary>
            <ul className="mt-2 divide-y divide-line">
              {c.mimos.map((item) => <li key={item.id} className="py-2 text-sm">
                <strong>{dataPt(item.data)}</strong> · {item.oque}
                {item.ocasiao && ` · ${item.ocasiao}`}
                {direcao && item.custo != null && ` · ${euros.format(Number(item.custo))}`}
              </li>)}
            </ul>
          </details>}
        </Secao>
      </div>

      <Eventos titulo="Histórico de eventos" id="historico" eventos={feitos} hoje={hoje} direcao={direcao} />
      {outros.length > 0 && <Eventos titulo="Outros dossiês" id="outros" eventos={outros} hoje={hoje} direcao={direcao} />}
    </main>
  );
}
