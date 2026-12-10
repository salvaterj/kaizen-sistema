import Link from "next/link";
import { saldoEvento, resultadosEvento, valorSemIva } from "~/server/calc/evento";
import { diasEntre, num } from "~/server/calc/numero";
import { db } from "~/server/db";
import { tipos, urlSegura } from "../anexos/lib";
import { retirarAnexo } from "../anexos/actions";
import { apagarComentario, apagarDossie, criarTarefa, guardarComentario, guardarCozinha, guardarOperacao, guardarPosEvento, marcarEquipamento, marcarPosServico, marcarTarefa } from "./actions";
import { Ligacao, Linhas, Painel, Verificacao } from "./blocos";
import { Area, Caixa, Campo, Escolha, Formulario, Opcoes, Rodape } from "./formulario";
import { data, dataHoraPt, dataPt, eur, fase, intervaloEvento, itensEquipamento, linhasTexto, listasDossie, urlDossie, type AbaDossie } from "./lib";
import { padraoMencao } from "./mencoes";

type Contexto = {
  id: string;
  edita: boolean;
  editar?: string;
  hoje: Date;
};

function editarSecao(id: string, aba: AbaDossie, edita: boolean) {
  return edita ? <Ligacao href={urlDossie(id, aba, { editar: aba })}>Editar</Ligacao> : undefined;
}

function membros(ids: (string | null)[] = []) {
  return db.membro.findMany({
    where: { OR: [{ ativo: true }, { id: { in: ids.filter(id => id !== null) } }] },
    orderBy: { nome: "asc" }, select: { id: true, nome: true },
  });
}

function nomes(registos: { nome: string }[]) {
  return registos.map(r => r.nome).join(", ");
}

function ligacaoAnexo(anexo: { id: string; storageKey: string | null; url: string | null; removendo: boolean }) {
  if (anexo.removendo) return null;
  return anexo.storageKey ? `/anexos/ficheiro/${anexo.id}` : urlSegura(anexo.url);
}

const percentagem = new Intl.NumberFormat("pt-PT", { style: "percent", minimumFractionDigits: 1, maximumFractionDigits: 1 });

export async function Comercial({ id, edita, editar, hoje, direcao, membroId }: Contexto & { direcao: boolean; membroId: string }) {
  const evento = await db.evento.findUnique({
    where: { id },
    select: {
      id: true, clienteId: true, prospectouId: true, meioContato: true, dataInicio: true, dataFim: true,
      horario: true, hora: true, endereco: true, cidade: true, codigoPostal: true, ocasiao: true,
      pessoas: true, lingua: true, menuVendido: true, restricoes: true, fase: true,
      cliente: { select: { nome: true } }, prospectou: { select: { nome: true } },
      valorVendido: true, comFatura: true, taxaIva: true, travelFee: true, sinalRecebido: true,
      valorSinal: true, dataSinal: true, pagoFinal: true, dataPagoFinal: true,
    },
  });
  if (!evento) return null;
  if (edita && editar === "comercial") {
    const [clientes, equipa, listas] = await Promise.all([
      db.cliente.findMany({
        where: { OR: [{ apagadoEm: null }, { id: evento.clienteId }] },
        select: { id: true, nome: true }, orderBy: { nome: "asc" },
      }),
      membros([evento.prospectouId]),
      listasDossie(),
    ]);
    return (
      <Painel titulo="Editar comercial">
        <Formulario evento={evento} clientes={clientes} membros={equipa} listas={listas} hoje={hoje} membroInicial={membroId} />
      </Painel>
    );
  }

  const acao = editarSecao(id, "comercial", edita);
  const saldo = saldoEvento(evento);
  const sinal = [evento.valorSinal != null ? eur(num(evento.valorSinal)) : "", evento.dataSinal ? dataPt(evento.dataSinal) : ""].filter(Boolean);
  const custos = direcao ? await db.custo.findMany({
    where: { eventoId: id },
    select: { id: true, descricao: true, valor: true, pago: true, data: true, fornecedorAvulso: true, fornecedor: { select: { nome: true } } },
    orderBy: [{ data: "desc" }, { id: "desc" }],
  }) : null;
  const resultados = custos ? resultadosEvento(evento, custos) : null;
  const semIva = evento.valorVendido != null ? eur(valorSemIva(evento)) : null;

  return (
    <div className="space-y-4">
      <div className="dossie-paineis">
        <Painel titulo="Comercial" acao={acao}>
          <Linhas linhas={[
            ["Cliente", <Link key="cliente" className="underline" href={`/clientes/${evento.clienteId}`}>{evento.cliente.nome}</Link>],
            ["Quem fez a prospeção", evento.prospectou?.nome],
            ["Meio de contacto", evento.meioContato],
            ["Data", intervaloEvento(evento.dataInicio, evento.dataFim)],
            ["Horário", [evento.horario, evento.hora].filter(Boolean).join(" · ")],
            ["Morada", [evento.endereco, evento.codigoPostal, evento.cidade].filter(Boolean).join(", ")],
            ["Ocasião", evento.ocasiao],
            ["Pessoas", evento.pessoas],
            ["Língua", evento.lingua],
            ["Fase", fase(evento.fase)],
            ["Menu vendido", evento.menuVendido],
          ]} />
        </Painel>
        <Painel titulo="Valores e pagamento" acao={acao}>
          <div className="kpis-blocos mb-4">
            <div><p className="secao-rotulo">Valor vendido</p><strong>{evento.valorVendido == null ? "—" : eur(num(evento.valorVendido))}</strong></div>
            <div><p className="secao-rotulo">Valor sem IVA</p><strong>{semIva ?? "—"}</strong></div>
            <div><p className="secao-rotulo">Saldo a receber</p><strong className={saldo > 0 && (evento.dataFim ?? evento.dataInicio) < hoje ? "text-red" : ""}>{eur(saldo)}</strong></div>
          </div>
          <Linhas linhas={[
            ["Fatura", evento.comFatura ? `Sim · IVA ${evento.taxaIva.toString().replace(".", ",")}%` : "Sem fatura"],
            ["Deslocação", evento.travelFee != null ? eur(num(evento.travelFee)) : null],
            ["Sinal", [evento.sinalRecebido ? "Recebido" : "Por receber", ...sinal].join(" · ")],
            ["Pagamento final", !evento.pagoFinal ? "Por receber" : evento.dataPagoFinal ? `Recebido · ${dataPt(evento.dataPagoFinal)}` : "Recebido"],
          ]} />
        </Painel>
      </div>
      {custos && resultados && (
        <Painel titulo="Custos do evento" acao={<Ligacao href={`/custos?evento=${encodeURIComponent(id)}`}>Lançar custo</Ligacao>}>
          <div className="kpis-blocos mb-3">
            <div><p className="secao-rotulo">Custos</p><strong>{eur(resultados.custos)}</strong></div>
            <div><p className="secao-rotulo">Custos em aberto</p><strong>{eur(resultados.emAberto)}</strong></div>
            <div><p className="secao-rotulo">Margem real</p><strong>{semIva ? eur(resultados.margem) : "—"}</strong></div>
            <div><p className="secao-rotulo">Margem %</p><strong>{resultados.margemPercentual === null ? "—" : percentagem.format(resultados.margemPercentual)}</strong></div>
          </div>
          {custos.length ? (
            <ul className="dossie-registos text-sm">
              {custos.map(custo => (
                <li className="dossie-linha justify-between" key={custo.id}>
                  <div>
                    <p>{custo.descricao}</p>
                    <p className="text-muted">{[dataPt(custo.data), custo.fornecedor?.nome ?? custo.fornecedorAvulso, custo.pago ? "Pago" : "Por pagar"].filter(Boolean).join(" · ")}</p>
                  </div>
                  <strong>{eur(num(custo.valor))}</strong>
                </li>
              ))}
            </ul>
          ) : <p className="text-sm text-muted">{semIva ? "Ainda não há custos lançados. A margem é provisória." : "Ainda não há custos lançados."}</p>}
        </Painel>
      )}
      {direcao && (
        <div className="text-right">
          {editar === "apagar" ? (
            <Painel titulo="Apagar dossiê" id="apagar">
              <p className="mb-3 text-left text-sm">Confirma que quer apagar este dossiê e os seus comentários, escalas e registos de prontidão?</p>
              <form action={apagarDossie.bind(null, id)} className="dossie-linha justify-end">
                <Ligacao href={urlDossie(id, "comercial")}>Cancelar</Ligacao>
                <button className="dossie-botao bg-red-bg text-red">Apagar dossiê</button>
              </form>
            </Painel>
          ) : <Link className="text-sm text-red underline" prefetch={false} href={`${urlDossie(id, "comercial", { editar: "apagar" })}#apagar`}>Apagar dossiê</Link>}
        </div>
      )}
    </div>
  );
}

export async function Cozinha({ id, edita, editar }: Contexto) {
  const evento = await db.evento.findUnique({
    where: { id },
    select: {
      chefId: true, chef: { select: { nome: true } }, menuAprovado: true, equipamentos: true, obsFnb: true,
      staffCozinha: { select: { membroId: true, membro: { select: { nome: true } } }, orderBy: { membro: { nome: "asc" } } },
      fornecedores: { select: { fornecedorId: true, fornecedor: { select: { nome: true } } }, orderBy: { fornecedor: { nome: "asc" } } },
      equipChecks: { select: { item: true, feito: true } },
      anexos: {
        where: { tipo: "MENU", removendo: false },
        select: { id: true, nome: true, url: true, storageKey: true, removendo: true },
        orderBy: [{ criadoEm: "desc" }, { id: "desc" }],
      },
    },
  });
  if (!evento) return null;
  if (edita && editar === "cozinha") {
    const [equipa, fornecedores] = await Promise.all([
      membros([evento.chefId, ...evento.staffCozinha.map(e => e.membroId)]),
      db.fornecedor.findMany({ select: { id: true, nome: true }, orderBy: { nome: "asc" } }),
    ]);
    return (
      <Painel titulo="Editar cozinha F&B">
        <form className="form-seccoes" action={guardarCozinha.bind(null, id)}>
          <Escolha nome="chefId" label="Chef responsável" atual={evento.chefId} opcoes={equipa} vazio="—" />
          <Caixa nome="menuAprovado" label="Menu aprovado anexado" marcado={evento.menuAprovado} />
          <Opcoes nome="staffCozinha" label="Staff de cozinha" opcoes={equipa} selecionados={evento.staffCozinha.map(e => e.membroId)} />
          <Opcoes nome="fornecedores" label="Fornecedores externos" opcoes={fornecedores} selecionados={evento.fornecedores.map(f => f.fornecedorId)} />
          <Area nome="equipamentos" label="Equipamentos a levar (um por linha)" valor={evento.equipamentos} />
          <Area nome="obsFnb" label="Observações de F&B" valor={evento.obsFnb} />
          <Rodape cancelar={urlDossie(id, "cozinha")} />
        </form>
      </Painel>
    );
  }
  const equipamentos = itensEquipamento(evento.equipamentos);
  const estados = new Map(evento.equipChecks.map(item => [item.item, item.feito]));
  const menu = evento.anexos.map(anexo => ({ nome: anexo.nome, link: ligacaoAnexo(anexo) })).find(anexo => anexo.link);
  return (
    <div className="dossie-paineis">
      <Painel titulo="Cozinha F&B" acao={editarSecao(id, "cozinha", edita)}>
        <Linhas linhas={[
          ["Chef responsável", evento.chef?.nome],
          ["Staff de cozinha", nomes(evento.staffCozinha.map(e => e.membro))],
          ["Fornecedores", nomes(evento.fornecedores.map(f => f.fornecedor))],
          ["Menu aprovado anexado", evento.menuAprovado ? "Sim" : "Por aprovar"],
          ["Observações", evento.obsFnb],
        ]} />
        {menu?.link ? (
          <a className="mt-3 inline-block text-sm underline" href={menu.link} target="_blank" rel="noopener noreferrer">Abrir menu · {menu.nome}</a>
        ) : (
          <Link className="mt-3 inline-block text-sm underline" href={urlDossie(id, "anexos")} prefetch={false}>Consultar anexos</Link>
        )}
      </Painel>
      <Painel titulo="Equipamentos a levar">
        {equipamentos.length ? (
          <ul className="dossie-registos">
            {equipamentos.map(item => {
              const feito = estados.get(item) ?? false;
              return <li key={item}><Verificacao label={item} marcado={feito} action={edita ? marcarEquipamento.bind(null, id, item, !feito) : undefined} /></li>;
            })}
          </ul>
        ) : <p className="text-sm text-muted">Sem equipamentos registados.</p>}
      </Painel>
    </div>
  );
}

export async function Operacao({ id, edita, editar }: Contexto) {
  const evento = await db.evento.findUnique({
    where: { id },
    select: {
      grupoFeito: true, horarioAvisado: true, briefingDado: true, itinerario: true, obsOperacao: true,
      staffSala: { select: { membroId: true, membro: { select: { nome: true } } }, orderBy: { membro: { nome: "asc" } } },
    },
  });
  if (!evento) return null;
  if (edita && editar === "operacao") {
    return (
      <Painel titulo="Editar operação">
        <form className="form-seccoes" action={guardarOperacao.bind(null, id)}>
          <Opcoes nome="staffSala" label="Staff de sala" opcoes={await membros(evento.staffSala.map(e => e.membroId))} selecionados={evento.staffSala.map(e => e.membroId)} />
          <Area nome="itinerario" label="Itinerário (uma linha por momento, ex. 12:30 Canapés)" valor={evento.itinerario} />
          <Caixa nome="grupoFeito" label="Grupo de WhatsApp da equipa criado" marcado={evento.grupoFeito} />
          <Caixa nome="horarioAvisado" label="Horário de chegada avisado ao cliente" marcado={evento.horarioAvisado} />
          <Caixa nome="briefingDado" label="Briefing dado à equipa" marcado={evento.briefingDado} />
          <Area nome="obsOperacao" label="Observações da operação" valor={evento.obsOperacao} />
          <Rodape cancelar={urlDossie(id, "operacao")} />
        </form>
      </Painel>
    );
  }
  const itinerario = linhasTexto(evento.itinerario);
  return (
    <div className="dossie-paineis">
      <Painel titulo="Operação no local" acao={editarSecao(id, "operacao", edita)}>
        <Linhas linhas={[
          ["Staff de sala", nomes(evento.staffSala.map(e => e.membro))],
          ["Grupo de WhatsApp", evento.grupoFeito ? "Criado" : "Por criar"],
          ["Horário de chegada", evento.horarioAvisado ? "Cliente avisado" : "Por avisar"],
          ["Briefing da equipa", evento.briefingDado ? "Dado" : "Por dar"],
          ["Observações", evento.obsOperacao],
        ]} />
      </Painel>
      <Painel titulo="Itinerário">
        {itinerario.length ? (
          <ol className="dossie-itinerario">
            {itinerario.map((linha, i) => {
              const momento = linha.match(/^(\d{1,2}[:h.]\d{2})\s*[-–·]?\s*(.*)$/);
              const hora = momento?.[1]?.replace(/[h.]/, ":").padStart(5, "0");
              return <li key={i}><span>{hora && <time dateTime={hora}>{hora}</time>}</span><span>{momento?.[2] ?? linha}</span></li>;
            })}
          </ol>
        ) : <p className="text-sm text-muted">Sem itinerário registado.</p>}
      </Painel>
    </div>
  );
}

export async function PosEvento({ id, edita, editar, hoje }: Contexto) {
  const evento = await db.evento.findUnique({
    where: { id },
    select: {
      clienteId: true, dataInicio: true, dataFim: true, fase: true, satisfacao: true, feedback: true,
      correuBem: true, melhorar: true, notasProximo: true, reclamacao: true, posServicoFeito: true,
    },
  });
  if (!evento) return null;
  if (edita && editar === "pos-evento") {
    return (
      <Painel titulo="Editar pós-evento">
        <form className="form-seccoes" action={guardarPosEvento.bind(null, id)}>
          <Escolha nome="satisfacao" label="Satisfação" atual={evento.satisfacao?.toString()} vazio="Por avaliar"
            opcoes={[1, 2, 3, 4, 5].map(n => ({ id: String(n), nome: `${n}/5` }))} />
          <Caixa nome="reclamacao" label="Houve reclamação (abre uma ocorrência)" marcado={evento.reclamacao} />
          <Area nome="feedback" label="Feedback do cliente" valor={evento.feedback} />
          <Area nome="correuBem" label="O que correu bem" valor={evento.correuBem} cheio={false} />
          <Area nome="melhorar" label="O que melhorar" valor={evento.melhorar} cheio={false} />
          <Area nome="notasProximo" label="Notas para o próximo serviço" valor={evento.notasProximo} />
          <Caixa nome="posServicoFeito" label="Pós-serviço feito (agradecimento e feedback)" marcado={evento.posServicoFeito} />
          <Rodape cancelar={urlDossie(id, "pos-evento")} />
        </form>
      </Painel>
    );
  }
  const podeFechar = edita && !evento.posServicoFeito && evento.fase === "CONFIRMADO" && (evento.dataFim ?? evento.dataInicio) < hoje;
  const satisfacao = evento.satisfacao;
  return (
    <Painel titulo="Pós-evento" acao={editarSecao(id, "pos-evento", edita)}>
      <Linhas linhas={[
        ["Satisfação", satisfacao && <span key="estrelas" className={satisfacao <= 3 ? "text-red" : "text-ok"}><span aria-hidden="true">{"★".repeat(satisfacao)}{"☆".repeat(5 - satisfacao)} · </span>{satisfacao}/5</span>],
        ["Reclamação", evento.reclamacao ? (
          <span key="reclamacao" className="text-red">Sim {edita && <Link className="underline" href={`/ocorrencias?estado=todas&cliente=${encodeURIComponent(evento.clienteId)}`}>· Ver ocorrências</Link>}</span>
        ) : "Não"],
        ["Feedback do cliente", evento.feedback],
        ["Correu bem", evento.correuBem],
        ["A melhorar", evento.melhorar],
        ["Notas para o próximo serviço", evento.notasProximo],
        ["Pós-serviço", evento.posServicoFeito ? "Feito" : "Por fazer"],
        ["Fotos e relatório", <Link key="anexos" className="underline" prefetch={false} href={urlDossie(id, "anexos")}>Ver anexos</Link>],
      ]} />
      {podeFechar && (
        <div className="dossie-linha mt-4">
          <form action={marcarPosServico.bind(null, id)}>
            <button className="dossie-botao dossie-botao-primario">Marcar pós-serviço feito</button>
          </form>
          <Ligacao href={urlDossie(id, "pos-evento", { mensagem: "agradecimento" })}>Mensagem de agradecimento</Ligacao>
        </div>
      )}
    </Painel>
  );
}

export async function Tarefas({ id, edita, editar, hoje, membroId }: Contexto & { membroId: string }) {
  if (!edita) return null;
  if (editar === "tarefa") {
    return (
      <Painel titulo="Nova tarefa">
        <form className="form-seccoes" action={criarTarefa.bind(null, id)}>
          <Campo name="titulo" label="Tarefa" required maxLength={200} cheio />
          <Escolha nome="responsavelId" label="Responsável" atual={membroId} opcoes={await membros()} required />
          <Campo name="vencimento" label="Vencimento" type="date" defaultValue={data(hoje)} />
          <Area nome="notas" label="Notas" />
          <Rodape cancelar={urlDossie(id, "tarefas")} guardar="Criar tarefa" />
        </form>
      </Painel>
    );
  }
  const tarefas = await db.tarefa.findMany({
    where: { eventoId: id },
    select: { id: true, titulo: true, feito: true, vencimento: true, responsavel: { select: { nome: true } } },
    orderBy: [{ feito: "asc" }, { vencimento: { sort: "asc", nulls: "last" } }, { criadoEm: "asc" }],
  });
  return (
    <Painel titulo="Tarefas ligadas" acao={<Ligacao href={urlDossie(id, "tarefas", { editar: "tarefa" })}>Nova tarefa</Ligacao>}>
      {tarefas.length ? (
        <ul className="dossie-registos">
          {tarefas.map(tarefa => {
            const dias = tarefa.vencimento && !tarefa.feito ? diasEntre(tarefa.vencimento, hoje) : null;
            const prazo = dias === null ? null : dias < 0 ? "Atrasada" : dias === 0 ? "Hoje" : dias <= 3 ? "Em breve" : null;
            return (
              <li className="dossie-linha justify-between" key={tarefa.id}>
                <div>
                  <Verificacao label={tarefa.titulo} marcado={tarefa.feito} action={marcarTarefa.bind(null, id, tarefa.id, !tarefa.feito)} />
                  <p className="text-sm text-muted">{tarefa.responsavel.nome} · {tarefa.vencimento ? dataPt(tarefa.vencimento) : "Sem prazo"}</p>
                </div>
                {prazo && <span className={`dossie-etiqueta ${prazo === "Atrasada" ? "bg-red-bg text-red" : "bg-amber-bg text-amber"}`}>{prazo}</span>}
              </li>
            );
          })}
        </ul>
      ) : <p className="text-sm text-muted">Sem tarefas ligadas a este evento.</p>}
      {tarefas.length > 0 && <Link className="mt-3 inline-block text-sm underline" href={`/tarefas?evento=${encodeURIComponent(id)}&tab=equipa`}>Gerir tarefas do evento</Link>}
    </Painel>
  );
}

export async function Comentarios({ id, edita, editar, membroId }: Contexto & { membroId: string }) {
  const comentarios = await db.comentario.findMany({
    where: { eventoId: id },
    select: { id: true, autorId: true, texto: true, em: true, autor: { select: { nome: true } } },
    orderBy: [{ em: "asc" }, { id: "asc" }],
  });
  const voltar = urlDossie(id, "comentarios");
  return (
    <Painel titulo="Comentários" id="comentarios">
      {comentarios.length ? (
        <ul className="dossie-registos">
          {comentarios.map(c => {
            const meu = edita && c.autorId === membroId;
            const ancora = `#comentario-${c.id}`;
            return (
              <li id={`comentario-${c.id}`} key={c.id}>
                <p><strong>{c.autor.nome}</strong> <time dateTime={c.em.toISOString()} className="text-sm text-muted">· {dataHoraPt(c.em)}</time></p>
                {meu && editar === c.id ? (
                  <form className="form-seccoes mt-2" action={guardarComentario.bind(null, id, c.id)}>
                    <label className="campo cheio">Editar comentário
                      <textarea name="texto" required maxLength={5000} rows={3} defaultValue={c.texto} />
                    </label>
                    <div className="campo cheio dossie-linha justify-end">
                      <Ligacao href={`${voltar}${ancora}`}>Cancelar</Ligacao>
                      <button className="dossie-botao dossie-botao-primario">Guardar comentário</button>
                    </div>
                  </form>
                ) : (
                  <>
                    <p className="whitespace-pre-wrap">{c.texto.split(padraoMencao).map((parte, i) =>
                      i % 2 ? <span className="dossie-mencao" key={i}>{parte}</span> : parte
                    )}</p>
                    {meu && (
                      <div className="dossie-linha mt-2 text-sm">
                        <Link className="underline" href={`${urlDossie(id, "comentarios", { editar: c.id })}${ancora}`} prefetch={false}>Editar</Link>
                        <details>
                          <summary className="cursor-pointer text-red">Apagar</summary>
                          <form action={apagarComentario.bind(null, id, c.id)} className="dossie-linha mt-2">
                            <p>Apagar este comentário?</p>
                            <button className="dossie-botao bg-red-bg text-red">Confirmar</button>
                          </form>
                        </details>
                      </div>
                    )}
                  </>
                )}
              </li>
            );
          })}
        </ul>
      ) : <p className="text-sm text-muted">Ainda sem comentários.</p>}
      {edita && (
        <form action={guardarComentario.bind(null, id, null)} className="form-seccoes mt-4">
          <label className="campo cheio">Novo comentário
            <textarea name="texto" required maxLength={5000} rows={3} placeholder="Use @Nome para mencionar alguém." />
          </label>
          <div className="campo cheio text-right"><button className="dossie-botao dossie-botao-primario">Enviar comentário</button></div>
        </form>
      )}
    </Painel>
  );
}

export async function Anexos({ id, edita }: Contexto) {
  const anexos = await db.anexo.findMany({
    where: { eventoId: id },
    select: { id: true, nome: true, tipo: true, url: true, storageKey: true, removendo: true },
    orderBy: [{ criadoEm: "desc" }, { id: "desc" }],
  });
  return (
    <Painel titulo="Anexos" acao={edita ? <Ligacao href={`/anexos?evento=${encodeURIComponent(id)}`}>Anexar</Ligacao> : undefined}>
      {anexos.length ? (
        <ul className="dossie-registos">
          {anexos.map(anexo => {
            const link = ligacaoAnexo(anexo);
            return (
              <li className="dossie-linha justify-between" key={anexo.id}>
                <div>
                  {link ? <a className="underline" href={link} target="_blank" rel="noopener noreferrer">{anexo.nome}</a> : anexo.nome}
                  <p className="text-sm text-muted">{tipos[anexo.tipo]}{anexo.removendo && " · remoção pendente"}</p>
                </div>
                {edita && (
                  <form action={retirarAnexo}>
                    <input type="hidden" name="eventoId" value={id} />
                    <input type="hidden" name="id" value={anexo.id} />
                    <button className="dossie-botao" aria-label={`Retirar ${anexo.nome}`}>{anexo.removendo ? "Tentar novamente" : "Retirar"}</button>
                  </form>
                )}
              </li>
            );
          })}
        </ul>
      ) : <p className="text-sm text-muted">Sem anexos.</p>}
    </Painel>
  );
}
