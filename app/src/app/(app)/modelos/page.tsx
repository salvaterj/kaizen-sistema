import { redirect } from "next/navigation";
import { auth } from "~/server/auth";
import { db } from "~/server/db";
import { apagarModelo, guardarModelo } from "./actions";
import { Copiar } from "./copiar";
const input = "mt-1 w-full rounded border border-stone-300 p-2";
function Formulario({ modelo }: { modelo?: { id: string; titulo: string; texto: string } }) { return <form action={guardarModelo} className="mt-3 space-y-3">{modelo && <input type="hidden" name="id" value={modelo.id}/>}<label className="block text-sm">Título<input className={input} name="titulo" required maxLength={200} defaultValue={modelo?.titulo}/></label><label className="block text-sm">Texto<textarea className={input} name="texto" required maxLength={10000} rows={6} defaultValue={modelo?.texto}/></label><button className="rounded bg-stone-900 px-4 py-2 text-sm text-white">Guardar</button></form>; }
export default async function Modelos({ searchParams }: { searchParams: Promise<{ erro?: string; guardado?: string }> }) {
  const session = await auth();
  const membro = session?.user.membroId ? await db.membro.findUnique({ where: { id: session.user.membroId }, select: { ativo: true, papel: true } }) : null;
  if (!membro?.ativo) redirect("/entrar");
  if (membro.papel === "LEITURA") redirect("/tarefas");
  const modelos = await db.modeloMensagem.findMany({ orderBy: [{ ordem: "asc" }, { titulo: "asc" }] }), p = await searchParams, editar = true;
  return <main className="mx-auto max-w-6xl px-5 py-8"><h1 className="text-3xl font-semibold">Mensagens-modelo</h1><p className="mt-2 text-stone-500">Copie um texto e preencha os campos entre parênteses retos antes de enviar.</p>{p.erro && <p role="alert" className="mt-3 text-red-700">{p.erro === "acesso" ? "Sem permissão para alterar modelos." : "Confira o título e o texto."}</p>}{p.guardado && <p className="mt-3 text-green-700">Alteração guardada.</p>}{editar && <details className="mt-5 rounded border bg-white p-4"><summary className="cursor-pointer font-medium">+ Novo modelo</summary><Formulario/></details>}<div className="mt-5 grid gap-4 md:grid-cols-2">{modelos.map(m=><section key={m.id} className="rounded border bg-white p-4"><h2 className="text-lg font-semibold">{m.titulo}</h2><p className="my-3 whitespace-pre-wrap">{m.texto}</p><Copiar texto={m.texto}/>{editar && <details className="mt-3"><summary className="cursor-pointer text-sm">Editar modelo</summary><Formulario modelo={m}/><form action={apagarModelo} className="mt-4"><input type="hidden" name="id" value={m.id}/><button className="text-sm text-red-700">Apagar modelo</button></form></details>}</section>)}</div>{!modelos.length && <p className="mt-5 text-stone-500">Ainda não existem modelos.</p>}</main>;
}
