import type { Cliente } from "@prisma/client";
import Link from "next/link";
import { Fragment } from "react";
import { db } from "~/server/db";
import { data, dataPt } from "../dossies/lib";
import { apagarCliente, guardarCliente } from "./actions";
import { grupos, type CampoCliente, type OrigemNovoCliente } from "./campos";
import { botaoSecundario, listas } from "./dados";
import "./clientes.css";

export type Perfil = Pick<Cliente, CampoCliente[0] | "codigo" | "id" | "rgpdData">;

const erros: Record<string, string> = {
  dados: "Verifique o código, o nome, os contactos e as datas.",
  codigo: "Já existe um cliente com esse código.",
  apagar: "Não foi possível apagar o perfil. Confirme e tente novamente.",
  oportunidade: "Esta oportunidade já não está disponível para associar a um novo cliente.",
};

export async function Formulario({ cliente, erro, podeApagar, origem, numeroOportunidade }: {
  cliente?: Perfil;
  erro?: string;
  podeApagar?: boolean;
  origem?: OrigemNovoCliente;
  numeroOportunidade?: number;
}) {
  const [opcoes, parceiros, equipa] = await Promise.all([
    listas("nivel", "lingua", "origem"),
    db.parceiro.findMany({ select: { id: true, nome: true }, orderBy: { nome: "asc" } }),
    db.membro.findMany({
      where: { OR: [{ ativo: true }, ...(cliente?.responsavelId ? [{ id: cliente.responsavelId }] : [])] },
      select: { id: true, nome: true },
      orderBy: { nome: "asc" },
    }),
  ]);
  const opcoesFormulario: Partial<Record<CampoCliente[2], { id: string; nome: string }[]>> = {
    ...Object.fromEntries(Object.entries(opcoes).map(([chave, valores]) => [
      chave, valores.map((nome) => ({ id: nome, nome })),
    ])),
    parceiros,
    equipa,
  };
  const voltar = cliente ? `/clientes/${cliente.id}` : origem?.oportunidade ? "/pipeline" : "/clientes";
  const guardar = guardarCliente.bind(null, cliente?.id ?? null, origem);

  return (
    <main className="cliente-ficha max-w-3xl">
      <Link href={voltar} prefetch={false} className="text-sm text-muted">
        ‹ {cliente?.nome ?? (origem?.oportunidade ? "Pipeline" : "Clientes")}
      </Link>
      <h1 className="mb-4 mt-2">{cliente ? "Editar perfil" : "Novo cliente"}</h1>
      {numeroOportunidade != null && <p className="mb-4 text-sm text-muted">
        O cliente será associado à oportunidade #{numeroOportunidade}.
      </p>}
      {erro && <p role="alert" className="mb-4 rounded-md bg-red-bg p-3 text-red">
        {erros[erro] ?? "Não foi possível guardar o perfil. Tente novamente."}
      </p>}

      <form action={guardar} className="form-seccoes rounded-lg bg-surface p-4 shadow-elev">
        {grupos.map(({ titulo, campos: grupo }) => (
          <Fragment key={titulo}>
            <h2 className="grupo">{titulo}</h2>
            {titulo === "Identificação" && <label className="campo">
              Código do cliente
              <input name="codigo" value={cliente?.codigo} readOnly={!!cliente}
                maxLength={50} pattern="[A-Za-z0-9\-]+" placeholder="Atribuído automaticamente" />
            </label>}
            {grupo.map(([chave, rotulo, tipo, cheio]) => {
              const valor = !cliente && chave === "nome" ? origem?.nome : cliente?.[chave];
              const inicial = valor instanceof Date ? data(valor) : typeof valor === "string" ? valor : "";
              const classe = `campo${cheio ? " cheio" : ""}${chave === "alergias" ? " campo-alergias" : ""}`;
              if (tipo === "checkbox") {
                return <label key={chave} className="campo campo-marca">
                  <input type="checkbox" name={chave} defaultChecked={valor === true} />
                  <span>{rotulo}{chave === "rgpd" && cliente?.rgpd && cliente.rgpdData && (
                    <small className="block">Desde {dataPt(cliente.rgpdData)}</small>
                  )}</span>
                </label>;
              }
              const escolhas = opcoesFormulario[tipo];
              const predefinicao = !cliente && chave === "nivel" && opcoes.nivel.includes("Novo") ? "Novo" : "";
              return <label key={chave} className={classe}>
                {rotulo}{chave === "nome" && " *"}
                {escolhas ? (
                  <select name={chave} defaultValue={inicial || predefinicao}>
                    <option value="">—</option>
                    {inicial && !escolhas.some((opcao) => opcao.id === inicial) && <option value={inicial}>
                      {tipo === "equipa" ? "Responsável anterior" : inicial}
                    </option>}
                    {escolhas.map((opcao) => <option key={opcao.id} value={opcao.id}>{opcao.nome}</option>)}
                  </select>
                ) : tipo === "area" ? (
                  <textarea name={chave} maxLength={5000} defaultValue={inicial} rows={3} />
                ) : (
                  <input name={chave} type={tipo} maxLength={5000} required={chave === "nome"} defaultValue={inicial} />
                )}
              </label>;
            })}
          </Fragment>
        ))}
        <div className="rodape-form">
          <Link href={voltar} prefetch={false}>Cancelar</Link>
          <button>Guardar cliente</button>
        </div>
      </form>

      {cliente && podeApagar && (
        <details className="mt-5 rounded-lg bg-surface p-4 shadow-elev">
          <summary className="cursor-pointer font-semibold text-red">Apagar cliente</summary>
          <p className="mt-2 text-sm text-muted">O cliente sai da carteira e os registos associados ficam guardados.</p>
          <form action={apagarCliente.bind(null, cliente.id)} className="mt-3 space-y-3">
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" name="anonimizar" />
              Anonimizar também o perfil e eliminar as datas especiais e os mimos
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" required name="confirmar" /> Confirmo a remoção do cliente da carteira
            </label>
            <button className={`${botaoSecundario} !text-red`}>Apagar cliente</button>
          </form>
        </details>
      )}
    </main>
  );
}
