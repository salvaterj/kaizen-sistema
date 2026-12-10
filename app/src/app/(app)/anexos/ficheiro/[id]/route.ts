import { db } from "~/server/db";
import { cabecalhoDisposicao, nomeDeDescarga, podeAbrirNoNavegador, storage, storageConfigurado } from "~/server/storage";
import { acessoEvento, auditarAnexo, membroAtivo } from "../../lib";

export const dynamic = "force-dynamic";

/**
 * Descarga de um ficheiro. O bucket é privado e sem URLs assinadas: cada pedido é
 * autorizado aqui (membro ativo; LEITURA só em eventos em que está escalado),
 * registado na auditoria e servido em streaming.
 */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const membro = await membroAtivo();
  if (!membro) return new Response("Sessão inválida.", { status: 401 });
  const { id } = await params;

  const anexo = await db.anexo.findFirst({
    where: { id, removendo: false, storageKey: { not: null }, evento: acessoEvento(membro) },
    select: { id: true, eventoId: true, nome: true, tipo: true, mime: true, storageKey: true },
  });
  // 404 também para eventos sem acesso: não revela a existência do anexo.
  if (!anexo?.storageKey) return new Response("Não encontrado.", { status: 404 });
  if (!storageConfigurado()) return new Response("Armazenamento indisponível.", { status: 503 });

  let objeto;
  try {
    objeto = await storage().obter(anexo.storageKey);
  } catch (e) {
    console.error("[anexos] falha ao ler do armazenamento", e instanceof Error ? e.name : e);
    return new Response("Armazenamento indisponível.", { status: 502 });
  }
  if (!objeto) {
    console.error("[anexos] objeto em falta para o anexo", anexo.id);
    return new Response("Ficheiro indisponível.", { status: 404 });
  }

  try {
    await auditarAnexo(db, membro.id, "VER", anexo.id, { eventoId: anexo.eventoId, nome: anexo.nome });
  } catch {
    await objeto.corpo.cancel();
    return new Response("Erro ao registar o acesso.", { status: 500 });
  }

  const inline = podeAbrirNoNavegador(anexo.mime);
  const headers = new Headers({
    "Content-Type": anexo.mime ?? "application/octet-stream",
    "Content-Disposition": cabecalhoDisposicao(inline ? "inline" : "attachment", nomeDeDescarga(anexo.nome, anexo.mime)),
    "Cache-Control": "private, no-store",
    "X-Content-Type-Options": "nosniff",
  });
  // Descargas nunca executam nada. (Em PDF inline o `sandbox` impede o visualizador do Chrome, por isso só aqui.)
  if (!inline) headers.set("Content-Security-Policy", "default-src 'none'; sandbox");
  if (objeto.tamanho !== undefined) headers.set("Content-Length", String(objeto.tamanho));
  return new Response(objeto.corpo, { headers });
}
