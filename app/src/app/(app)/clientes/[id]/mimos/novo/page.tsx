import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "~/server/db";
import { hojeLisboa } from "../../../../datas/lib";
import { data } from "../../../../dossies/lib";
import { guardarMimo } from "../../../actions";
import { acesso, auditarClientes, clientesVisiveis } from "../../../dados";
import "../../../clientes.css";

export const metadata = { title: "Registar mimo" };

export default async function NovoMimo({ params, searchParams }: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ erro?: string }>;
}) {
  const membro = await acesso(true);
  const { id } = await params;
  const cliente = await db.cliente.findFirst({
    where: { ...clientesVisiveis(membro), id },
    select: { nome: true },
  });
  if (!cliente) notFound();
  await auditarClientes(membro.id, [id], "VER", "mimos");
  const ficha = `/clientes/${id}`;
  const { erro } = await searchParams;

  return (
    <main className="max-w-2xl">
      <Link href={ficha} prefetch={false} className="text-sm text-muted">‹ {cliente.nome}</Link>
      <h1 className="mb-4 mt-2">Registar mimo</h1>
      {erro && <p role="alert" className="mb-4 rounded-md bg-red-bg p-3 text-red">
        {erro === "dados" ? "Verifique a data e os campos do mimo." : "Não foi possível registar o mimo."}
      </p>}
      <form action={guardarMimo.bind(null, id)} className="form-seccoes rounded-lg bg-surface p-4 shadow-elev">
        <label className="campo">Data <input type="date" name="data" required defaultValue={data(hojeLisboa())} /></label>
        <label className="campo">O quê <input name="oque" required maxLength={200} /></label>
        <label className="campo">Ocasião <input name="ocasiao" maxLength={200} /></label>
        {membro.papel === "DIRECAO" && <label className="campo">
          Custo (€) <input name="custo" inputMode="decimal" placeholder="0,00" maxLength={11} />
        </label>}
        <div className="rodape-form">
          <Link href={ficha} prefetch={false}>Cancelar</Link>
          <button>Registar mimo</button>
        </div>
      </form>
    </main>
  );
}
