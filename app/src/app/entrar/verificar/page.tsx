import Link from "next/link";

export const metadata = { title: "Verifique o email" };

export default function Verificar() {
  return (
    <main className="flex min-h-dvh items-center justify-center px-4">
      <div className="w-full max-w-sm rounded-lg bg-surface p-8 shadow-elev">
        <h1 className="text-3xl">Verifique o email</h1>
        <p className="mt-3 text-muted">
          Enviámos um link para entrar. É válido durante 30 minutos. Pode fechar esta página.
        </p>
        <Link href="/entrar" className="mt-6 inline-block text-sm text-brass underline">
          Usar outro email
        </Link>
      </div>
    </main>
  );
}
