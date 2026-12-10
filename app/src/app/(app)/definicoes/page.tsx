import { redirect } from "next/navigation";
import { auth } from "~/server/auth";
import { db } from "~/server/db";
import { guardarDefinicoes } from "./actions";

const parametros = [
  ["ativoDias", "Cliente ativo até (dias)", "180"], ["riscoDias", "Cliente em risco até (dias)", "365"],
  ["alertaDias", "Antecedência para datas especiais (dias)", "42"], ["cadenciaParceiroDias", "Cadência de contacto de parceiros (dias)", "30"],
  ["prob_LEAD", "Probabilidade de lead (%)", "10"], ["prob_PROPOSTA_ENVIADA", "Probabilidade de proposta (%)", "30"],
  ["prob_NEGOCIACAO", "Probabilidade em negociação (%)", "60"], ["prob_GANHO", "Probabilidade de ganho (%)", "100"], ["prob_PERDIDO", "Probabilidade de perda (%)", "0"],
] as const;
const listas = [
  ["nivel", "Nível de cliente"], ["origem", "Origem"], ["tipoServico", "Tipo de serviço"], ["deQuem", "Datas especiais"],
  ["tipoParceiro", "Tipo de parceiro"], ["tipoOc", "Tipo de ocorrência"], ["gravidade", "Gravidade"], ["tipoConvidado", "Tipo de convidado"],
  ["meioContato", "Meio de contacto"], ["horario", "Horário"], ["lingua", "Língua"], ["catCusto", "Categorias de custo"], ["catFornecedor", "Categorias de fornecedor"],
] as const;

export default async function Definicoes({ searchParams }: { searchParams: Promise<{ erro?: string; guardado?: string }> }) {
  const session = await auth();
  if (!session?.user.membroId) redirect("/entrar");
  const membro = await db.membro.findUnique({ where: { id: session.user.membroId }, select: { ativo: true, papel: true } });
  if (!membro?.ativo) redirect("/entrar");
  if (membro.papel !== "DIRECAO") redirect("/");
  const [config, opcoes, params] = await Promise.all([db.parametro.findMany(), db.listaOpcao.findMany({ orderBy: { ordem: "asc" } }), searchParams]);
  const input = "mt-1 w-full rounded-md border border-line bg-surface p-2";
  return <main className="mx-auto max-w-5xl px-4 py-10">
    <h1 className="text-3xl">Definições</h1>
    <p className="mt-2 text-muted">Ajuste os prazos, as probabilidades e as opções disponíveis para a equipa.</p>
    {params.erro && <p role="alert" className="mt-4 rounded-md bg-red-bg p-3 text-red">Confira os números e remova as opções repetidas. O prazo de cliente ativo deve ser menor ou igual ao de risco.</p>}
    {params.guardado && <p role="status" className="mt-4 rounded-md bg-sunk p-3">Definições guardadas.</p>}
    <form action={guardarDefinicoes}>
      <section className="mt-6 rounded-lg bg-surface p-5 shadow-elev"><h2 className="text-xl">Prazos e probabilidades</h2><div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{parametros.map(([chave, nome, padrao]) => <label key={chave}>{nome}<input className={input} type="number" name={chave} required min={chave.startsWith("prob_") ? 0 : 1} max={chave.startsWith("prob_") ? 100 : 3650} defaultValue={config.find((p) => p.chave === chave)?.valor ?? padrao} /></label>)}</div></section>
      <section className="mt-5 rounded-lg bg-surface p-5 shadow-elev"><h2 className="text-xl">Listas de escolha</h2><p className="mt-2 text-sm text-muted">Uma opção por linha. Os dados já registados mantêm os valores anteriores.</p><div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{listas.map(([chave, nome]) => <label key={chave}>{nome}<textarea className={input} rows={5} name={chave} defaultValue={opcoes.filter((o) => o.lista === chave).map((o) => o.valor).join("\n")} /></label>)}</div></section>
      <button className="mt-5 rounded-md bg-primary px-5 py-3 text-on-primary">Guardar definições</button>
    </form>
  </main>;
}
