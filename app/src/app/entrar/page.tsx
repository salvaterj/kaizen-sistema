import { AuthError } from "next-auth";
import { redirect } from "next/navigation";

import { auth, signIn } from "~/server/auth";

export const metadata = { title: "Entrar" };

export default async function Entrar({ searchParams }: { searchParams: Promise<{ erro?: string; senha?: string }> }) {
  const session = await auth();
  if (session?.user.membroId) redirect("/");
  const params = await searchParams;
  return (
    <main className="flex min-h-dvh items-center justify-center px-4">
      <div className="w-full max-w-sm rounded-lg bg-surface p-8 shadow-elev">
        <img src="/marca/kai-zen-a2.svg" alt="KAI ZEN Experience" className="mx-auto mb-6 w-48" />
        <h1 className="text-3xl">Entrar</h1>
        <p className="mt-2 text-sm text-muted">Entre com o seu email e a sua senha.</p>
        {params.erro && <p role="alert" className="mt-4 rounded-md bg-red-bg p-3 text-red">Não foi possível entrar. Confira os dados ou tente novamente mais tarde.</p>}
        {params.senha && <p role="status" className="mt-4 rounded-md bg-sunk p-3">Senha definida. Já pode entrar.</p>}
        <form className="mt-6 flex flex-col gap-3" action={async (formData) => {
          "use server";
          try {
            await signIn("credentials", { email: formData.get("email"), password: formData.get("password"), redirectTo: "/" });
          } catch (error) {
            if (error instanceof AuthError) redirect("/entrar?erro=1");
            throw error;
          }
        }}>
          <label htmlFor="email">Email</label>
          <input id="email" name="email" type="email" required autoComplete="username" className="min-h-11 rounded-md bg-sunk px-3" />
          <label htmlFor="password">Senha</label>
          <input id="password" name="password" type="password" required autoComplete="current-password" className="min-h-11 rounded-md bg-sunk px-3" />
          <button className="mt-2 min-h-11 rounded-md bg-primary font-medium text-on-primary">Entrar</button>
        </form>
        <p className="mt-5 text-sm text-muted">Primeiro acesso ou esqueceu a senha? Peça um link à direção.</p>
      </div>
    </main>
  );
}
