import Link from "next/link";
import { redirect } from "next/navigation";

import { auth } from "~/server/auth";
import { db } from "~/server/db";
import { guardarListas, guardarParametros } from "./actions";
import { listas, prazos, probabilidades } from "./configuracao";
import { Formulario } from "./formulario";

export const metadata = { title: "Definições" };

export default async function Definicoes() {
  const session = await auth();
  if (!session?.user.membroId) redirect("/entrar");
  if (session.user.papel !== "DIRECAO") redirect("/");

  const [parametros, opcoes] = await Promise.all([
    db.parametro.findMany(),
    db.listaOpcao.findMany({ orderBy: [{ ordem: "asc" }, { valor: "asc" }] }),
  ]);
  const atuais = new Map(parametros.map(({ chave, valor }) => [chave, valor]));

  return (
    <main>
      <h1>Definições</h1>
      <nav className="work-tabs" aria-label="Administração">
        <Link href="/definicoes" aria-current="page">Definições</Link>
        <Link href="/equipa">Equipa e acessos</Link>
      </nav>
      <div className="grid items-start gap-4">
        <Formulario acao={guardarParametros} botao="Guardar parâmetros">
          <h2 className="campo cheio !text-ink">Parâmetros</h2>
          <h3 className="grupo">Prazos</h3>
          {prazos.map(({ chave, nome, min, max, padrao }) => (
            <label key={chave} className="campo">
              {nome}
              <input type="number" name={chave} min={min} max={max} step={1} required defaultValue={atuais.get(chave) ?? padrao} />
            </label>
          ))}

          <h3 className="grupo">Probabilidade por etapa (%)</h3>
          {probabilidades.map(({ chave, nome, min, max, padrao }) => (
            <label key={chave} className="campo">
              {nome}
              <input type="number" name={chave} min={min} max={max} step={1} required defaultValue={atuais.get(chave) ?? padrao} />
            </label>
          ))}
        </Formulario>

        <Formulario acao={guardarListas} botao="Guardar listas">
          <div className="col-span-full">
            <h2>Listas de escolha</h2>
            <p className="mt-1 text-sm text-muted">Introduza uma opção por linha. As alterações aplicam-se às escolhas futuras. Os registos existentes conservam os valores guardados.</p>
          </div>
          <div className="col-span-full grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {listas.map(([chave, nome]) => (
              <label key={chave} className="campo">
                {nome}
                <textarea
                  name={chave}
                  rows={5}
                  defaultValue={opcoes.filter((opcao) => opcao.lista === chave).map((opcao) => opcao.valor).join("\n")}
                />
              </label>
            ))}
          </div>
        </Formulario>
      </div>
    </main>
  );
}
