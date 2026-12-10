import { db } from "~/server/db";
import { LIMITE_PEDIDO_BYTES, limparNome, novaChave, storage, storageConfigurado, validarFicheiro } from "~/server/storage";
import { acessoEvento, auditarAnexo, membroAtivo, mesmaOrigem, tipos } from "../lib";

export const dynamic = "force-dynamic";

function voltar(eventoId: string | null, estado: string) {
  const destino = eventoId ? `/anexos?evento=${encodeURIComponent(eventoId)}&${estado}=1` : `/anexos?${estado}=1`;
  // Caminho relativo: atrás do proxy do Easypanel o host interno não serve de base.
  return new Response(null, { status: 303, headers: { Location: destino } });
}

/** Evento do dossiê de onde veio o formulário, para podermos voltar a ele mesmo quando o corpo é recusado. */
function eventoDoReferer(req: Request) {
  try {
    const r = req.headers.get("referer");
    return r ? new URL(r).searchParams.get("evento") : null;
  } catch { return null; }
}

/** Envio de ficheiro: multipart → validação → Storage → BD (com compensação se a BD falhar). */
export async function POST(req: Request) {
  if (!mesmaOrigem(req)) return new Response("Origem não permitida.", { status: 403 });
  const membro = await membroAtivo();
  if (!membro) return new Response("Sessão inválida.", { status: 401 });
  if (membro.papel === "LEITURA") return new Response("Sem autorização.", { status: 403 });

  const referer = eventoDoReferer(req);
  if (!storageConfigurado()) return voltar(referer, "semarmazenamento");

  // Recusa pedidos grandes antes de os ler para memória.
  const declarado = Number(req.headers.get("content-length"));
  if (!Number.isFinite(declarado) || declarado <= 0) return voltar(referer, "errofich");
  if (declarado > LIMITE_PEDIDO_BYTES) return voltar(referer, "grande");

  let form: FormData;
  try { form = await req.formData(); } catch { return voltar(referer, "errofich"); }
  const texto = (n: string) => { const v = form.get(n); return typeof v === "string" ? v.trim() : ""; };
  const eventoId = texto("eventoId"), tipo = texto("tipo"), ficheiro = form.get("ficheiro");
  if (!eventoId || !Object.hasOwn(tipos, tipo) || !(ficheiro instanceof File)) return voltar(eventoId || referer, "errofich");

  const nomeFicheiro = limparNome(ficheiro.name);
  const nome = limparNome(texto("nome")) || nomeFicheiro;
  if (!nome) return voltar(eventoId, "errofich");

  const evento = await db.evento.findFirst({ where: { id: eventoId, ...acessoEvento(membro) }, select: { id: true } });
  if (!evento) return voltar(eventoId, "errofich");

  const bytes = new Uint8Array(await ficheiro.arrayBuffer());
  const validacao = validarFicheiro(nomeFicheiro, bytes);
  if (!validacao.ok) return voltar(eventoId, { vazio: "vazio", tamanho: "grande", tipo: "tipoinvalido", conteudo: "tipoinvalido" }[validacao.erro]);

  const chave = novaChave(evento.id);
  try {
    await storage().guardar(chave, bytes, validacao.ficheiro.mime);
  } catch (e) {
    console.error("[anexos] falha ao guardar no armazenamento", e instanceof Error ? e.name : e);
    return voltar(eventoId, "erroarmaz");
  }

  try {
    await db.$transaction(async (tx) => {
      const anexo = await tx.anexo.create({ data: { eventoId: evento.id, nome, tipo: tipo as keyof typeof tipos, storageKey: chave, mime: validacao.ficheiro.mime, tamanho: bytes.byteLength }, select: { id: true } });
      await auditarAnexo(tx, membro.id, "CRIAR", anexo.id, { eventoId: evento.id, nome, tipo });
    });
  } catch (e) {
    console.error("[anexos] falha na BD; a remover o objeto recém-enviado", e instanceof Error ? e.name : e);
    // Compensação: sem registo na BD, o objeto ficaria órfão. A chave é aleatória e o bucket é privado.
    try { await storage().apagar(chave); } catch { console.error("[anexos] objeto órfão no armazenamento:", chave); }
    return voltar(eventoId, "erro");
  }
  return voltar(eventoId, "guardado");
}
