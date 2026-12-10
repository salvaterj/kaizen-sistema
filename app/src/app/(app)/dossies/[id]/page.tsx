import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "~/server/db";
import { marcarPortao } from "../actions";
import { Secoes } from "../secoes";
import { Formulario } from "../formulario";
import { acessoEvento, dataPt, fase, listasDossie, membroAtual, portoes, selecao } from "../lib";
export default async function Dossie({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ erro?: string; guardado?: string; comentarios?: string }> }) {
 const membro = await membroAtual(); const { id } = await params; const query = await searchParams;
 const evento = await db.evento.findFirst({ where: { id, ...acessoEvento(membro) }, select: selecao }); if (!evento) notFound();
 const direcao = membro.papel !== "LEITURA"; const edita = membro.papel !== "LEITURA";
 const [clientes, membros, registos, financeiro, listas] = await Promise.all([
  edita ? db.cliente.findMany({ where: { OR: [{ apagadoEm: null }, { id: evento.clienteId }] }, select: { id: true, nome: true }, orderBy: { nome: "asc" } }) : [],
  edita ? db.membro.findMany({ where: { OR: [{ ativo: true }, { id: { in: [evento.chefId, evento.prospectouId].filter((x): x is string => !!x) } }] }, select: { id: true, nome: true }, orderBy: { nome: "asc" } }) : [],
  db.portaoRegisto.findMany({ where: { eventoId: id, ...(direcao ? {} : { portao: { not: "SINAL_RECEBIDO" } }) }, select: { portao: true, marcado: true, em: true, membro: { select: { nome: true } } }, orderBy: { em: "desc" } }),
  direcao ? db.evento.findUnique({ where: { id }, select: { sinalRecebido: true } }) : null,
  edita ? listasDossie() : Promise.resolve(null),
 ]);
 const gates: { codigo: "MENU_APROVADO" | "GRUPO_FEITO" | "HORARIO_AVISADO" | "BRIEFING_DADO" | "SINAL_RECEBIDO"; label: string; valor: boolean }[] = portoes.map(([codigo, campo, label]) => ({ codigo, label, valor: evento[campo] }));
 if (financeiro) gates.unshift({ codigo: "SINAL_RECEBIDO", label: "Sinal recebido", valor: financeiro.sinalRecebido });
 const restricoes = evento.restricoes || evento.cliente.alergias;
 return <main className="mx-auto max-w-5xl px-4 py-10"><Link href="/dossies" className="text-muted">‹ Dossiês</Link><header className="mt-5"><p className="text-sm text-muted">{fase(evento.fase)} · Nº {evento.numero} · {gates.filter(g => g.valor).length}/{gates.length} {direcao ? "portões" : "portões operacionais"}</p><h1 className="mt-2 text-4xl">{evento.cliente.nome}</h1><p className="mt-3 text-muted">{[dataPt(evento.dataInicio), evento.dataFim && `até ${dataPt(evento.dataFim)}`, evento.horario, evento.hora, evento.cidade, evento.pessoas && `${evento.pessoas} pessoas`].filter(Boolean).join(" · ")}</p><Link className="mt-4 inline-block underline" href={`/clientes/${evento.clienteId}`}>Ficha do cliente · {evento.cliente.codigo}</Link>{restricoes && <div role="note" className="mt-5 rounded-md bg-[var(--red-bg)] p-4 text-[var(--red)]"><strong>Restrições e alergias</strong><p className="whitespace-pre-wrap">{restricoes}</p></div>}</header>
 {query.erro && <p className="mt-5 text-[var(--red)]" role="alert">Verifique os dados, o cliente e as datas.</p>}{query.guardado && <p className="mt-5 text-[var(--ok)]" role="status">Dossiê guardado.</p>}
 <div className="mt-8 grid gap-5 md:grid-cols-2"><section className="rounded-xl bg-surface p-6 shadow-elev"><h2 className="text-2xl">Briefing do evento</h2><dl className="mt-4 space-y-3 text-sm">{[["Ocasião", evento.ocasiao], ["Local", [evento.endereco, evento.codigoPostal, evento.cidade].filter(Boolean).join(", ")], ["Chef", evento.chef?.nome], ["Menu", evento.menuVendido], ["Equipamentos", evento.equipamentos], ["Itinerário", evento.itinerario], ["Observações de cozinha", evento.obsFnb], ["Observações de operação", evento.obsOperacao]].map(([k,v]) => <div key={k}><dt className="text-muted">{k}</dt><dd className="whitespace-pre-wrap">{v || "—"}</dd></div>)}</dl></section>
 <section className="rounded-xl bg-surface p-6 shadow-elev"><h2 className="text-2xl">Prontidão</h2><p className="mt-2 text-sm text-muted">{direcao ? "Cinco portões acompanham a preparação do evento." : "Portões operacionais do evento."}</p><div className="mt-4 divide-y divide-[var(--line)]">{gates.map(g => { const ultimo = registos.find(r => r.portao === g.codigo); return <div className="flex items-center justify-between gap-3 py-3" key={g.codigo}><div><p>{g.valor ? "✓ " : "○ "}{g.label}</p>{ultimo && <p className="text-xs text-muted">{ultimo.marcado ? "Marcado" : "Desmarcado"} por {ultimo.membro.nome} · {new Intl.DateTimeFormat("pt-PT", { dateStyle: "short", timeStyle: "short", timeZone: "Europe/Lisbon" }).format(ultimo.em)}</p>}</div>{edita && <form action={marcarPortao}><input type="hidden" name="id" value={id}/><input type="hidden" name="portao" value={g.codigo}/><input type="hidden" name="marcado" value={String(!g.valor)}/><button className="rounded-md border border-[var(--line)] px-3 py-2 text-sm">{g.valor ? "Desmarcar" : "Marcar"}</button></form>}</div> })}</div></section></div>
 <Link className="mt-6 mr-2 inline-block rounded-md border border-line px-4 py-2" href={`/tarefas?evento=${encodeURIComponent(id)}${edita ? "&tab=equipa" : ""}`}>Tarefas deste evento</Link>
 <Link className="mt-6 inline-block rounded-md border border-line px-4 py-2" href={`/anexos?evento=${encodeURIComponent(id)}`}>Anexos do evento</Link>
 <Secoes id={id} edita={edita} comentariosAbertos={query.comentarios === "1"} membros={membros}/>
 {edita && <details className="mt-6 rounded-xl bg-surface p-6 shadow-elev"><summary className="cursor-pointer text-xl">Editar dados do dossiê</summary><div className="mt-6">{listas && <Formulario evento={evento} clientes={clientes} membros={membros} listas={listas}/>}</div></details>}</main>;
}
