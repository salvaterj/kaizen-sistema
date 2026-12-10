"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { auth } from "~/server/auth";
import { db } from "~/server/db";
import { ROTINA, periodo } from "./dados";
export async function marcarRotina(form: FormData) {
  const session = await auth();
  const membro = session?.user.membroId ? await db.membro.findUnique({ where: { id: session.user.membroId }, select: { id: true, ativo: true, papel: true } }) : null;
  if (!membro?.ativo) redirect("/entrar");
  if (membro.papel === "LEITURA") redirect("/rotina?erro=acesso");
  const tarefa = ROTINA.find(r => r[0] === form.get("tarefaId")), p = tarefa && periodo(tarefa[1]);
  if (!tarefa || !p || form.get("periodo") !== p || !["0","1"].includes(String(form.get("feito")))) redirect("/rotina?erro=periodo");
  const key = { membroId: membro.id, tarefaId: tarefa[0], periodo: p };
  if (form.get("feito") === "1") await db.rotinaCheck.upsert({ where: { membroId_tarefaId_periodo: key }, create: key, update: {} });
  else await db.rotinaCheck.deleteMany({ where: key });
  revalidatePath("/rotina");
}
