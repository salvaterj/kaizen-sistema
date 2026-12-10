import { redirect } from "next/navigation";
import { auth } from "~/server/auth";
import { db } from "~/server/db";

export async function acesso(escrita = false) {
  const session = await auth();
  if (!session?.user.membroId) redirect("/entrar");
  const membro = await db.membro.findUnique({ where: { id: session.user.membroId }, select: { ativo: true, papel: true } });
  if (!membro?.ativo) redirect("/entrar");
  if (escrita && membro.papel === "LEITURA") redirect("/clientes");
  return { ...membro, id: session.user.membroId };
}

export const campos = [
  ["nome", "Nome", "text"], ["empresaFamilia", "Empresa / família", "text"], ["nivel", "Nível", "text"], ["idioma", "Idioma", "text"], ["cidadePais", "Cidade / país", "text"], ["telemovel", "Telemóvel", "text"], ["email", "Email", "email"], ["contactoPA", "Contacto da assistente", "text"], ["morada", "Morada", "text"],
  ["origem", "Origem", "text"], ["recomendadoPor", "Recomendado por", "text"], ["aniversario", "Aniversário", "date"],
  ["trabalho", "Trabalho", "text"], ["hobbies", "Hobbies", "text"], ["familia", "Família / acompanhantes", "area"], ["infoPessoal", "Outras informações pessoais", "area"],
  ["prefGastronomia", "Gastronomia", "area"], ["alergias", "Alergias e restrições", "area"], ["prefVinhos", "Vinhos / bebidas", "area"], ["prefAmbiente", "Serviço / ambiente", "area"], ["proximoContacto", "Próximo contacto", "date"], ["acaoPrevista", "Ação prevista", "text"], ["notas", "Notas", "area"],
] as const;
export const input = "mt-1 min-h-11 w-full rounded-md border border-line bg-surface px-3 py-2";
export const botao = "inline-flex min-h-11 items-center justify-center rounded-md bg-primary px-4 text-on-primary";

export function clientesVisiveis(membro: { id: string; papel: string }) {
  if (membro.papel !== "LEITURA") return {};
  return { eventos: { some: { OR: [
    { chefId: membro.id },
    { staffCozinha: { some: { membroId: membro.id } } },
    { staffSala: { some: { membroId: membro.id } } },
  ] } } };
}
