"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { auth } from "~/server/auth";
import { db } from "~/server/db";
import { ROTINA, periodo } from "./dados";

export async function marcarRotina(form: FormData) {
  const session = await auth();
  const membro = session?.user.membroId ? await db.membro.findUnique({
    where: { id: session.user.membroId },
    select: { id: true, ativo: true, papel: true },
  }) : null;
  if (!membro?.ativo) redirect("/entrar");
  if (membro.papel === "LEITURA") redirect("/tarefas");

  const tarefa = ROTINA.find(([id]) => id === form.get("tarefaId"));
  const periodoAtual = tarefa && periodo(tarefa[1]);
  const feito = form.get("feito");
  if (!tarefa || !periodoAtual || form.get("periodo") !== periodoAtual || (feito !== "0" && feito !== "1")) {
    redirect("/rotina?erro=periodo");
  }

  const key = { membroId: membro.id, tarefaId: tarefa[0], periodo: periodoAtual };
  if (feito === "1") {
    await db.rotinaCheck.createMany({ data: key, skipDuplicates: true });
  } else {
    await db.rotinaCheck.deleteMany({ where: key });
  }
  revalidatePath("/rotina");
  revalidatePath("/");
  if (form.get("limparErro") === "1") redirect("/rotina");
}
