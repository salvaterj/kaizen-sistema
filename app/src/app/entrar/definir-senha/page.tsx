import Link from "next/link";
import { FormularioSenha } from "./formulario";

export const metadata = { title: "Definir senha", robots: { index: false, follow: false }, referrer: "no-referrer" };

export default async function DefinirSenha({ searchParams }: { searchParams: Promise<{ token?: string; erro?: string }> }) {
  const { token, erro } = await searchParams;
  return (
    <main className="flex min-h-dvh items-center justify-center px-4">
      <div className="w-full max-w-sm rounded-lg bg-surface p-8 shadow-elev">
        <h1 className="text-3xl">Definir senha</h1>
        {erro === "usado" ? (
          <p role="alert" className="mt-4">Este link já foi usado ou foi substituído por um mais recente. Se acabou de definir a senha, já pode entrar com o seu email e essa senha.</p>
        ) : erro === "link" ? (
          <p role="alert" className="mt-4">Este link é inválido ou expirou. Peça outro à direção.</p>
        ) : (
          <>
            <p className="mt-3 text-sm text-muted">Escolha uma senha com pelo menos 12 caracteres.</p>
            {erro && <p role="alert" className="mt-3 text-red">{erro === "ocupado" ? "O serviço está ocupado. Tente novamente em instantes." : "As senhas devem ser iguais e ter entre 12 e 256 caracteres."}</p>}
            <FormularioSenha tokenInicial={token} />
          </>
        )}
        <Link href="/entrar" className="mt-5 inline-block text-sm text-muted">Voltar à entrada</Link>
      </div>
    </main>
  );
}
