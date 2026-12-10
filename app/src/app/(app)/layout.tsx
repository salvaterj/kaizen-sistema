import { redirect } from "next/navigation";

import { auth, signOut } from "~/server/auth";
import { Barra } from "./shell/barra";
import { Navegacao } from "./shell/navegacao";
import { Tema } from "./shell/tema";
import "./shell/shell.css";

async function sair() {
  "use server";
  await signOut({ redirectTo: "/entrar" });
}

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
        <div className="shell-pe">
          <div className="shell-person"><span className="shell-avatar" aria-hidden>{(session.user.nome ?? "?").slice(0, 1).toUpperCase()}</span><span><strong>{session.user.nome}</strong><small>KAI ZEN Experience</small></span></div>
          <div className="shell-acoes"><Tema className="shell-pill" /><form action={sair}><button type="submit" className="shell-pill">Sair</button></form></div>
        </div>
      </aside>
      <div className="shell-workspace">
        <header className="shell-topbar">
          <img className="shell-mobile-brand" src="/marca/simbolo.svg" alt="" width="38" height="38" />
          <Barra podeCriar={session.user.papel !== "LEITURA"} direcao={session.user.papel === "DIRECAO"} />
          <div className="shell-so-movel"><Tema className="shell-link" /><form action={sair}><button type="submit" className="shell-link">Sair</button></form></div>
        </header>
        {children}
      </div>
    </div>
  );
}
