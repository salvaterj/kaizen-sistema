import { redirect } from "next/navigation";
import { auth } from "~/server/auth";
import { db } from "~/server/db";
import { marcarRotina } from "./actions";
import { ROTINA, periodo } from "./dados";
export default async function Rotina({ searchParams }: { searchParams: Promise<{ erro?: string }> }) {
  const session = await auth();
  const membro = session?.user.membroId ? await db.membro.findUnique({ where: { id: session.user.membroId }, select: { id: true, ativo: true, papel: true } }) : null;
  if (!membro?.ativo) redirect("/entrar");
  if (membro.papel === "LEITURA") redirect("/tarefas");
  const agora = new Date(), checks = await db.rotinaCheck.findMany({ where: { membroId: membro.id }, select: { tarefaId: true, periodo: true } });
  const erro = (await searchParams).erro;
  return <main className="mx-auto max-w-6xl px-5 py-8"><h1 className="text-3xl font-semibold">Rotina de gestão</h1><p className="mt-2 text-stone-500">As suas tarefas reiniciam em cada período. A semana começa à segunda-feira.</p>{erro && <p role="alert" className="mt-3 text-red-700">{erro === "acesso" ? "Sem permissão para alterar a rotina." : "O período mudou; atualize e tente novamente."}</p>}<div className="mt-5 grid gap-4 md:grid-cols-2">{["Diário","Por serviço","Semanal","Mensal","Trimestral","Anual"].map(f => { const tarefas = ROTINA.filter(r=>r[1]===f), p = periodo(f, agora), feitas = tarefas.filter(r=>checks.some(c=>c.tarefaId===r[0] && c.periodo===p)).length; return <section key={f} className="rounded-lg border bg-white p-4"><h2 className="text-xl font-semibold">{f}</h2><p className="mb-3 text-sm text-stone-500">{p ? `${feitas} de ${tarefas.length} feitas · ${p}` : "A fazer em cada serviço; sem caixa para marcar."}</p>{tarefas.map(r => { const feito = checks.some(c=>c.tarefaId===r[0] && c.periodo===p); return <div key={r[0]} className="flex gap-3 border-t py-3">{p && (membro.papel !== "LEITURA" ? <form action={marcarRotina}><input type="hidden" name="tarefaId" value={r[0]}/><input type="hidden" name="periodo" value={p}/><input type="hidden" name="feito" value={feito ? "0" : "1"}/><button aria-label={`${feito ? "Desmarcar" : "Concluir"} ${r[3]}`} className="h-6 w-6 rounded border">{feito ? "✓" : ""}</button></form> : <span aria-label={feito ? "Concluída" : "Por fazer"}>{feito ? "☑" : "☐"}</span>)}<div><p className={feito ? "text-stone-500 line-through" : ""}>{r[3]}</p><small className="text-stone-500">{r[2]}</small></div></div>; })}</section>; })}</div></main>;
}
