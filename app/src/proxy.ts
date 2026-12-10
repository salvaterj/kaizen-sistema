import { NextResponse, type NextRequest } from "next/server";

/**
 * Filtro rápido: sem cookie de sessão → /entrar, antes de renderizar.
 * A verificação a sério (sessão válida + Membro ativo + papel) continua no
 * layout (app) e em cada procedure tRPC.
 */
const PUBLICAS = ["/entrar", "/api/auth", "/api/saude", "/marca"];

export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (PUBLICAS.some((p) => pathname === p || pathname.startsWith(`${p}/`))) {
    return NextResponse.next();
  }
  const temSessao =
    req.cookies.has("authjs.session-token") || req.cookies.has("__Secure-authjs.session-token");
  if (temSessao) return NextResponse.next();

  if (pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }
  return NextResponse.redirect(new URL("/entrar", req.url));
}

export const config = {
  // tudo menos ficheiros estáticos
  matcher: ["/((?!_next/static|_next/image|icon.svg|nautilus.svg|favicon.ico).*)"],
};
