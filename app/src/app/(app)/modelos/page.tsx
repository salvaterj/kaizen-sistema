import Link from "next/link";
import { redirect } from "next/navigation";

import { auth } from "~/server/auth";
import { db } from "~/server/db";
import { apagarModelo, guardarModelo } from "./actions";
import { Copiar } from "./copiar";

export const metadata = { title: "Mensagens-modelo" };

type Modelo = { id: string; titulo: string; texto: string };

function Formulario({ modelo }: { modelo?: Modelo }) {
  return (
    <form action={guardarModelo} className="form-seccoes mt-4">
      {modelo && <input type="hidden" name="id" value={modelo.id} />}
      <label className="campo cheio">
        Título
        <input name="titulo" required maxLength={200} defaultValue={modelo?.titulo} />
      </label>
      <label className="campo cheio">
        Texto do modelo
        <textarea name="texto" required maxLength={10000} rows={6} defaultValue={modelo?.texto} />
      </label>
      <div className="col-span-full flex justify-end gap-4">
        {modelo && <button type="submit" form={`apagar-${modelo.id}`} className="min-h-11 rounded-md px-3 text-red hover:bg-red-bg">Apagar modelo</button>}
        <button type="submit" className="min-h-11 rounded-md bg-primary px-3 text-on-primary">Guardar modelo</button>
      </div>
    </form>
  );
}

export default async function Modelos({
  searchParams,
}: { searchParams: Promise<{ erro?: string; guardado?: string }> }) {
  const session = await auth();
  if (!session?.user.membroId) redirect("/entrar");
  if (session.user.papel === "LEITURA") redirect("/tarefas");

  const [modelos, params] = await Promise.all([
    db.modeloMensagem.findMany({ orderBy: [{ ordem: "asc" }, { titulo: "asc" }] }),
    searchParams,
  ]);

  return (
    <main>
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1>Mensagens-modelo</h1>
        <Link href="/modelos/escrever" className="inline-flex min-h-11 items-center rounded-md bg-primary px-3 text-on-primary">
          Escrever mensagem
        </Link>
      </header>
      <p className="mt-2 text-muted">Ao escolher o destinatário, os campos entre parênteses retos são preenchidos com os dados disponíveis.</p>
      {params.erro && (
        <p role="alert" className="mt-4 rounded-md bg-red-bg p-3 text-red">
          {params.erro === "ausente" ? "O modelo deixou de estar disponível." : "Verifique o título e o texto do modelo."}
        </p>
      )}
      {params.guardado && <p role="status" className="mt-4 rounded-md bg-ok-bg p-3 text-ok">Alteração guardada.</p>}
      <details className="mt-5 rounded-lg bg-surface p-4 shadow-elev">
        <summary className="min-h-11 cursor-pointer font-semibold">Novo modelo</summary>
        <Formulario />
      </details>
      <div className="mt-4 grid items-start gap-4 lg:grid-cols-2">
        {modelos.map((modelo) => (
          <section key={modelo.id} className="min-w-0 rounded-lg bg-surface p-4 shadow-elev">
            <h2>{modelo.titulo}</h2>
            <p className="my-3 whitespace-pre-wrap [overflow-wrap:anywhere]">{modelo.texto}</p>
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href={`/modelos/escrever?modelo=${encodeURIComponent(modelo.id)}`}
                className="inline-flex min-h-11 items-center rounded-md bg-primary px-3 text-on-primary"
              >
                Usar modelo
              </Link>
              <Copiar texto={modelo.texto} />
            </div>
            <details className="mt-4 border-t border-line pt-3">
              <summary className="cursor-pointer text-sm font-medium">Editar modelo</summary>
              <Formulario modelo={modelo} />
              <form id={`apagar-${modelo.id}`} action={apagarModelo}>
                <input type="hidden" name="id" value={modelo.id} />
              </form>
            </details>
          </section>
        ))}
      </div>
      {modelos.length === 0 && <p className="text-muted">Ainda sem modelos.</p>}
    </main>
  );
}
