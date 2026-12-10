import Link from "next/link";
import { redirect } from "next/navigation";

import { auth } from "~/server/auth";
import { db } from "~/server/db";
import { marcarRotina } from "./actions";
import { ROTINA, periodo } from "./dados";
import { Marcacao } from "./marcacao";

export const metadata = { title: "Rotina de gestão" };

const frequencias = [
  ["Diário", "hoje"],
  ["Por serviço", null],
  ["Semanal", "esta semana"],
  ["Mensal", "este mês"],
  ["Trimestral", "este trimestre"],
  ["Anual", "este ano"],
] as const;

export default async function Rotina({ searchParams }: { searchParams: Promise<{ erro?: string }> }) {
  const session = await auth();
  if (!session?.user.membroId) redirect("/entrar");
  if (session.user.papel === "LEITURA") redirect("/tarefas");

  const agora = new Date();
  const grupos = frequencias.map(([frequencia, legenda]) => ({
    frequencia,
    legenda,
    chave: periodo(frequencia, agora),
    tarefas: ROTINA.filter(([, f]) => f === frequencia),
  }));
  const [checks, { erro }] = await Promise.all([
    db.rotinaCheck.findMany({
      where: {
        membroId: session.user.membroId,
        periodo: { in: grupos.flatMap(({ chave }) => chave ? [chave] : []) },
      },
      select: { tarefaId: true, periodo: true },
    }),
    searchParams,
  ]);
  const feitas = new Set(checks.map(({ tarefaId, periodo }) => `${tarefaId}|${periodo}`));

  return (
    <main>
      <h1>Rotina de gestão</h1>
      <p className="mt-2 text-muted">
        Cerca de 45 min por dia, 1h20 à sexta e 2 h por mês. As marcações são individuais e renovam-se a cada período.
      </p>
      {erro && <p role="alert" className="mt-4 rounded-md bg-red-bg p-3 text-red">Começou um novo período. Volte a marcar a tarefa para o período atual.</p>}
      <div className="mt-5 grid items-start gap-4 lg:grid-cols-2">
        {grupos.map(({ frequencia, legenda, chave, tarefas }) => {
          const concluidas = tarefas.filter(([id]) => feitas.has(`${id}|${chave}`)).length;

          return (
            <section key={frequencia} className="min-w-0 rounded-lg bg-surface p-4 shadow-elev">
              <h2>{frequencia}</h2>
              {chave ? (
                <>
                  <p className="mt-1 text-sm text-muted">{concluidas} de {tarefas.length} feitas {legenda}</p>
                  <div
                    className="my-2 h-1 overflow-hidden rounded-full bg-sunk"
                    role="progressbar"
                    aria-label={frequencia}
                    aria-valuemin={0}
                    aria-valuemax={tarefas.length}
                    aria-valuenow={concluidas}
                  >
                    <div className="h-full bg-ok" style={{ width: `${100 * concluidas / tarefas.length}%` }} />
                  </div>
                </>
              ) : (
                <p className="mt-1 text-sm text-muted">A fazer em cada serviço.</p>
              )}
              <ul className="mt-2 divide-y divide-line">
                {tarefas.map(([id, , quando, texto, href]) => {
                  const feito = feitas.has(`${id}|${chave}`);
                  return (
                    <li key={id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 py-2">
                      {chave ? (
                        <form action={marcarRotina}>
                          <input type="hidden" name="tarefaId" value={id} />
                          <input type="hidden" name="periodo" value={chave} />
                          <input type="hidden" name="feito" value={feito ? "0" : "1"} />
                          {erro && <input type="hidden" name="limparErro" value="1" />}
                          <Marcacao feito={feito} tarefa={texto} />
                        </form>
                      ) : <span aria-hidden="true" className="w-11 md:w-8" />}
                      <div>
                        <p className={feito ? "text-muted line-through" : undefined}>{texto}</p>
                        <p className="text-xs text-muted">{quando}</p>
                      </div>
                      <Link
                        href={href}
                        aria-label={`Abrir: ${texto}`}
                        className="inline-flex min-h-11 items-center rounded-md px-2 text-sm text-muted hover:bg-sunk hover:text-ink"
                      >
                        Abrir
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </div>
    </main>
  );
}
