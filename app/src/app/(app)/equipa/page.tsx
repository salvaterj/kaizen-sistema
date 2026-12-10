import Link from "next/link";
import { redirect } from "next/navigation";

import { auth } from "~/server/auth";
import { db } from "~/server/db";
import { guardarMembro } from "./actions";
import { LinkSenha } from "./link-senha";

export const metadata = { title: "Equipa" };

const mensagens: Record<string, string> = {
  dados: "Preencha o nome, um email válido e o perfil.",
  email: "Já existe uma pessoa com este email.",
  direcao: "É necessário manter pelo menos uma pessoa ativa na direção.",
  ausente: "Esta pessoa já não está disponível.",
  acesso: "A sua conta já não tem acesso à gestão da equipa.",
  inesperado: "Não foi possível guardar. Tente novamente.",
};

const input = "mt-1 min-h-10 w-full rounded-md border border-line bg-surface px-3";
const button = "min-h-10 rounded-md bg-primary px-4 text-on-primary";

function Campos({ membro }: { membro?: { id: string; nome: string; email: string; funcao: string | null; papel: string; ativo: boolean } }) {
  return (
    <>
      {membro && <input type="hidden" name="id" value={membro.id} />}
      <div className="grid gap-3 sm:grid-cols-2">
        <label>Nome<input className={input} name="nome" required maxLength={120} defaultValue={membro?.nome} /></label>
        <label>Email<input className={input} name="email" type="email" required maxLength={254} defaultValue={membro?.email} /></label>
        <label>Função<input className={input} name="funcao" maxLength={120} defaultValue={membro?.funcao ?? ""} /></label>
        <label>Perfil
          <select className={input} name="papel" defaultValue={membro?.papel ?? "EQUIPA"}>
            <option value="DIRECAO">Direção</option>
            <option value="EQUIPA">Equipa</option>
          </select>
        </label>
      </div>
      <label className="mt-4 flex items-center gap-2"><input type="checkbox" name="ativo" defaultChecked={membro?.ativo ?? true} /> Acesso ativo</label>
      <button className={`mt-4 ${button}`}>Guardar</button>
    </>
  );
}

export default async function Equipa({ searchParams }: { searchParams: Promise<{ erro?: string; guardado?: string }> }) {
  const session = await auth();
  if (session?.user.papel !== "DIRECAO") redirect("/");
  const [membros, params] = await Promise.all([
    db.membro.findMany({ orderBy: { nome: "asc" }, select: { id: true, nome: true, email: true, funcao: true, papel: true, ativo: true } }),
    searchParams,
  ]);

  return (
    <main className="mx-auto max-w-4xl px-4 py-10">
      <Link href="/" className="text-sm text-muted">← Voltar ao início</Link>
      <h1 className="mt-4 text-4xl">Equipa e acessos</h1>
      <p className="mt-2 text-muted">Cadastre cada pessoa com o seu próprio email. Gere um link de senha para enviar pelo WhatsApp.</p>
      {params.erro && <p role="alert" className="mt-4 rounded-md bg-red-bg p-3 text-red">{mensagens[params.erro] ?? mensagens.inesperado}</p>}
      {params.guardado && <p role="status" className="mt-4 rounded-md bg-sunk p-3">Pessoa guardada.</p>}
      <details className="mt-6 rounded-lg bg-surface p-5 shadow-elev">
        <summary className="cursor-pointer font-medium">+ Adicionar pessoa</summary>
        <form action={guardarMembro} className="mt-4"><Campos /></form>
      </details>
      <div className="mt-5 space-y-3">
        {membros.map((membro) => (
          <details key={membro.id} className="rounded-lg bg-surface p-5 shadow-elev">
            <summary className="cursor-pointer">
              <span className="font-medium">{membro.nome}</span>
              <span className="ml-2 text-sm text-muted">{membro.email} · {membro.ativo ? "Ativo" : "Inativo"} · {membro.papel === "DIRECAO" ? "Direção" : membro.papel === "EQUIPA" ? "Equipa" : "Leitura"}</span>
            </summary>
            <form action={guardarMembro} className="mt-4"><Campos membro={membro} /></form>
            {membro.ativo && <LinkSenha membroId={membro.id} />}
          </details>
        ))}
      </div>
    </main>
  );
}
