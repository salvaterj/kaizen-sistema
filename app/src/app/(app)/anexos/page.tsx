import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "~/server/db";
import { ACCEPT, EXTENSOES_TEXTO, LIMITE_TEXTO, storageConfigurado } from "~/server/storage";
import { adicionarAnexo, retirarAnexo } from "./actions";
import { acessoEvento, membroAtual, tipos, urlSegura } from "./lib";

const avisos: Record<string, string> = {
  erro: "Não foi possível concluir. Verifique o nome, o tipo e o link HTTP ou HTTPS.",
  errofich: "Não foi possível enviar o ficheiro. Escolha um ficheiro e o tipo de anexo e tente de novo.",
  grande: `O ficheiro é demasiado grande. O limite é ${LIMITE_TEXTO}.`,
  vazio: "O ficheiro está vazio.",
  tipoinvalido: `Ficheiro não aceite. Formatos permitidos: ${EXTENSOES_TEXTO}.`,
  erroarmaz: "Não foi possível guardar o ficheiro no armazenamento. Tente de novo dentro de instantes.",
  semarmazenamento: "O armazenamento de ficheiros não está configurado.",
  erroretirar: "Não foi possível retirar o anexo. Tente de novo.",
};
function formatarTamanho(bytes: number) {
  return bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1).replace(".", ",")} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}
const input = "mt-1 block w-full rounded-md border border-[var(--line)] bg-surface px-3 py-2";

export default async function Anexos({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const membro = await membroAtual();
  const query = await searchParams;
  if (!query.evento) return <main className="mx-auto max-w-4xl px-4 py-10"><h1 className="text-3xl">Anexos</h1><p className="mt-4">Selecione um dossiê para consultar os seus anexos.</p><Link href="/dossies" className="mt-4 inline-block underline">Ver dossiês</Link></main>;
  const evento = await db.evento.findFirst({ where: { id: query.evento, ...acessoEvento(membro) }, select: { id: true, numero: true, cliente: { select: { nome: true } }, anexos: { orderBy: { criadoEm: "desc" }, select: { id: true, nome: true, tipo: true, url: true, storageKey: true, mime: true, tamanho: true, removendo: true } } } });
  if (!evento) notFound();
  const editar = membro.papel !== "LEITURA";
  const aviso = Object.keys(avisos).find(k => query[k]);
  const envioDisponivel = storageConfigurado();
  return <main className="mx-auto max-w-4xl px-4 py-10">
    <Link href={`/dossies/${evento.id}`} className="text-muted">‹ Voltar ao dossiê</Link>
    <h1 className="mt-5 text-3xl">Anexos</h1><p className="mt-2 text-muted">Dossiê Nº {evento.numero} · {evento.cliente.nome}</p>
    <p className="mt-4 text-sm text-muted">Pode enviar ficheiros (guardados em armazenamento privado) ou guardar links para documentos externos.</p>
    {aviso && <p role="alert" className="mt-4 text-red">{avisos[aviso]}</p>}
    {(query.guardado || query.retirado) && <p role="status" className="mt-4">{query.guardado ? "Anexo guardado." : "Anexo retirado."}</p>}
    <section className="mt-6 rounded-xl bg-surface p-6 shadow-elev"><h2 className="text-xl">Documentos</h2>
      {evento.anexos.length ? <ul className="mt-3 divide-y divide-[var(--line)]">{evento.anexos.map(anexo => { const url = anexo.removendo ? null : anexo.storageKey ? `/anexos/ficheiro/${anexo.id}` : urlSegura(anexo.url); const tamanho = anexo.tamanho ? ` · ${formatarTamanho(anexo.tamanho)}` : ""; return <li key={anexo.id} className="flex items-center justify-between gap-4 py-3"><div>{url ? <a href={url} target="_blank" rel="noopener noreferrer" className="underline">{anexo.nome}</a> : <span>{anexo.nome}</span>}<p className="text-sm text-muted">{tipos[anexo.tipo]}{anexo.storageKey ? ` · Ficheiro${tamanho}` : ""}{anexo.removendo ? " · remoção pendente" : !url && " · sem link disponível"}</p></div>{editar && <form action={retirarAnexo}><input type="hidden" name="eventoId" value={evento.id}/><input type="hidden" name="id" value={anexo.id}/><button className="rounded-md border border-[var(--line)] px-3 py-2 text-sm" aria-label={`Retirar ${anexo.nome}`}>{anexo.removendo ? "Tentar novamente" : "Retirar"}</button></form>}</li>; })}</ul> : <p className="mt-3 text-muted">Sem anexos.</p>}
    </section>
    {editar && <section className="mt-6 rounded-xl bg-surface p-6 shadow-elev"><h2 className="text-xl">Enviar ficheiro</h2>
      {envioDisponivel ? <form action="/anexos/enviar" method="post" encType="multipart/form-data" className="mt-4 grid gap-4"><input type="hidden" name="eventoId" value={evento.id}/><label>Ficheiro<input className={input} name="ficheiro" type="file" required accept={ACCEPT}/><span className="mt-1 block text-sm text-muted">{EXTENSOES_TEXTO}. Até {LIMITE_TEXTO}.</span></label><label>Nome (opcional)<input className={input} name="nome" maxLength={200} placeholder="Por omissão, o nome do ficheiro"/></label><label>Tipo<select className={input} name="tipo" defaultValue="MENU">{Object.entries(tipos).map(([valor, nome]) => <option key={valor} value={valor}>{nome}</option>)}</select></label><div><button className="rounded-md bg-primary px-4 py-2 text-on-primary">Enviar ficheiro</button></div></form> : <p className="mt-3 text-muted">O armazenamento de ficheiros ainda não está configurado neste ambiente.</p>}
    </section>}
    {editar && <section className="mt-6 rounded-xl bg-surface p-6 shadow-elev"><h2 className="text-xl">Adicionar link</h2><form action={adicionarAnexo} className="mt-4 grid gap-4"><input type="hidden" name="eventoId" value={evento.id}/><label>Nome<input className={input} name="nome" required maxLength={200}/></label><label>Tipo<select className={input} name="tipo" defaultValue="MENU">{Object.entries(tipos).map(([valor, nome]) => <option key={valor} value={valor}>{nome}</option>)}</select></label><label>Link<input className={input} name="url" type="url" required maxLength={2048} placeholder="https://..."/></label><div><button className="rounded-md bg-primary px-4 py-2 text-on-primary">Guardar anexo</button></div></form></section>}
  </main>;
}
