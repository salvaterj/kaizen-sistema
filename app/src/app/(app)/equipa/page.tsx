import Link from "next/link";
import { redirect } from "next/navigation";

import { auth } from "~/server/auth";
import { db } from "~/server/db";
import { Formulario } from "./formulario";
import { LinkSenha } from "./link-senha";
import { perfis } from "./perfis";

export const metadata = { title: "Equipa e acessos" };

export default async function Equipa({
  searchParams,
}: { searchParams: Promise<{ membro?: string; guardado?: string }> }) {
  const session = await auth();
  if (session?.user.papel !== "DIRECAO") redirect("/");
  const [membros, params] = await Promise.all([
    db.membro.findMany({
      orderBy: { nome: "asc" },
      select: { id: true, nome: true, email: true, funcao: true, papel: true, ativo: true, senhaHash: true },
    }),
    searchParams,
  ]);
  const selecionado = membros.find((membro) => membro.id === params.membro);

  return (
    <main>
      <h1>Equipa e acessos</h1>
      <nav className="work-tabs" aria-label="Administração">
        <Link href="/definicoes">Definições</Link>
        <Link href="/equipa" aria-current="page">Equipa e acessos</Link>
      </nav>
      <p className="text-muted">Registe cada pessoa com o seu email. Depois de guardar, pode partilhar o link para a pessoa definir a palavra-passe.</p>
      {selecionado && params.guardado && (
        <p role="status" className="mt-4 rounded-md bg-ok-bg p-3 text-ok">
          {params.guardado === "novo"
            ? selecionado.ativo
              ? `${selecionado.nome} foi adicionado à equipa. Gere o link de primeiro acesso abaixo.`
              : `${selecionado.nome} foi adicionado à equipa com o acesso inativo.`
            : "Alterações guardadas."}
        </p>
      )}

      <details className="mt-5 rounded-lg bg-surface p-4 shadow-elev">
        <summary className="min-h-11 cursor-pointer font-semibold">Adicionar pessoa</summary>
        <Formulario />
      </details>

      <section className="mt-5 rounded-lg bg-surface shadow-elev">
        <h2 className="border-b border-line px-4 py-3">Pessoas registadas</h2>
        {membros.length === 0 && <p className="p-4 text-muted">Ainda sem pessoas registadas.</p>}
        <ul className="divide-y divide-line">
          {membros.map(({ senhaHash, ...membro }) => {
            const primeiroAcesso = !senhaHash;

            return (
              <li key={membro.id} id={`membro-${membro.id}`} className="scroll-mt-4">
                <details open={params.membro === membro.id || undefined}>
                  <summary className="cursor-pointer px-4 py-3">
                    <span className="inline-flex w-[calc(100%-1.25em)] flex-wrap items-center justify-between gap-2 align-middle">
                      <span className="min-w-0">
                        <span className="block font-semibold">
                          {membro.nome}{membro.id === session.user.membroId && <small className="ml-2 font-normal text-muted">(a sua conta)</small>}
                        </span>
                        <span className="block text-sm text-muted [overflow-wrap:anywhere]">{[membro.funcao, membro.email].filter(Boolean).join(" · ")}</span>
                      </span>
                      <span className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="rounded-md bg-sunk px-2 py-1">{perfis[membro.papel].nome}</span>
                        <span className={membro.ativo ? "text-ok" : "text-muted"}>
                          {!membro.ativo ? "Inativo" : primeiroAcesso ? "Primeiro acesso pendente" : "Ativo"}
                        </span>
                      </span>
                    </span>
                  </summary>
                  <div className="border-t border-line p-4">
                    <Formulario key={JSON.stringify(membro)} membro={membro} />
                    {membro.ativo && (
                      <LinkSenha key={membro.email} membroId={membro.id} primeiroAcesso={primeiroAcesso} />
                    )}
                  </div>
                </details>
              </li>
            );
          })}
        </ul>
      </section>
    </main>
  );
}
