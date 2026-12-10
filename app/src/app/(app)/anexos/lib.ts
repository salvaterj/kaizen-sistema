import "server-only";
import { redirect } from "next/navigation";
import { env } from "~/env";
import { auth } from "~/server/auth";
import { db } from "~/server/db";

export async function membroAtual() {
  const sessao = await auth();
  if (!sessao?.user.membroId) redirect("/entrar");
  const membro = await db.membro.findUnique({ where: { id: sessao.user.membroId }, select: { id: true, papel: true, ativo: true } });
  if (!membro?.ativo) redirect("/entrar");
  return membro;
}

export function acessoEvento(membro: { id: string; papel: string }) {
  return membro.papel === "LEITURA" ? { OR: [{ chefId: membro.id }, { staffCozinha: { some: { membroId: membro.id } } }, { staffSala: { some: { membroId: membro.id } } }] } : {};
}

export function urlSegura(valor: string | null) {
  if (!valor) return null;
  try {
    const url = new URL(valor);
    return (url.protocol === "http:" || url.protocol === "https:") && url.hostname ? url.href : null;
  } catch { return null; }
}

export const tipos = { ORCAMENTO: "Orçamento", MENU: "Menu", COMPROVATIVO: "Comprovativo de pagamento", FATURA: "Fatura", FOTO: "Foto", OUTRO: "Outro" } as const;

/** Como `membroAtual`, mas sem redirecionar: para route handlers, que respondem 401/403. */
export async function membroAtivo() {
  const sessao = await auth();
  if (!sessao?.user.membroId) return null;
  const membro = await db.membro.findUnique({ where: { id: sessao.user.membroId }, select: { id: true, papel: true, ativo: true } });
  return membro?.ativo ? membro : null;
}

/** Defesa extra contra pedidos cruzados: se o navegador enviou Origin, tem de ser o nosso host. */
export function mesmaOrigem(req: Request) {
  const origem = req.headers.get("origin");
  if (!origem) return true;
  try {
    const hosts = [req.headers.get("x-forwarded-host"), req.headers.get("host")].filter(Boolean).map((h) => h!.split(",")[0]!.trim());
    if (env.AUTH_URL) hosts.push(new URL(env.AUTH_URL).host);
    return hosts.includes(new URL(origem).host);
  } catch { return false; }
}

type Auditavel = Pick<typeof db, "registoAuditoria">;
/** RGPD: todo o acesso a anexos (documentos de clientes) fica registado. */
export function auditarAnexo(cliente: Auditavel, membroId: string, acao: "VER" | "CRIAR" | "APAGAR", anexoId: string, detalhe: { eventoId: string; nome: string; tipo?: string }) {
  return cliente.registoAuditoria.create({ data: { membroId, acao, entidade: "Anexo", entidadeId: anexoId, detalhe } });
}
