import { redirect } from "next/navigation";

import { auth, signOut } from "~/server/auth";
import { Barra } from "./shell/barra";
import { Navegacao } from "./shell/navegacao";
import { Tema } from "./shell/tema";
import "./shell/shell.css";

/** Tudo dentro de (app) exige sessão de um Membro ativo. */
export default async function AppLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const session = await auth();
  if (!session?.user.membroId) redirect("/entrar");

  return (
    <div className="kaizen-shell">
      <aside className="shell-rail">
        <a className="shell-brand" href="/" aria-label="KAI ZEN Experience — Hoje">
          <img src="/marca/simbolo.svg" alt="" width="60" height="60" />
        </a>
        <Navegacao direcao={session.user.papel === "DIRECAO"} leitura={session.user.papel === "LEITURA"} />
        <div className="shell-person"><strong>{session.user.nome}</strong>KAI ZEN Experience</div>
      </aside>
      <div className="shell-workspace">
        <header className="shell-topbar">
          <img className="shell-mobile-brand" src="/marca/simbolo.svg" alt="" width="38" height="38" />
          <Barra podeCriar={session.user.papel !== "LEITURA"} />
          <div className="flex items-center gap-1"><Tema /><form action={async () => { "use server"; await signOut({ redirectTo: "/entrar" }); }}>
            <button type="submit" className="rounded-md px-3 py-2 text-sm text-muted hover:bg-sunk">Sair</button>
          </form></div>
        </header>
        {children}
      </div>
    </div>
  );
}
