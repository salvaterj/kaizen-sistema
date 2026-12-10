import Link from "next/link";
import type { Parceiro } from "@prisma/client";
import { diasEntre, parametroNumerico } from "~/server/calc/numero";
import { db } from "~/server/db";
import { hojeLisboa } from "../datas/lib";
import { apagarParceiro, contactado, guardarParceiro } from "./actions";
import { Apagar } from "./comandos";
import { Etiqueta, LinhaVazia, PainelFormulario, Rodape, SelecaoLista, Tabela } from "./elementos";
import { controlo, primario, secundario } from "./estilos";
import { acessoOperacional, dataInput, dataPt, euros, hrefCom, normalizar, opcoesDaLista, parametro, type Query } from "./lib";
import { Mensagem } from "./mensagem";

export const metadata = { title: "Parceiros" };

const CAMINHO = "/parceiros";
const SITUACOES = ["Todas", "Sem registo", "Atrasado", "Esta semana", "Em dia"] as const;

function Formulario({ parceiro, tipos, voltar, filtros }: {
  parceiro?: Parceiro;
  tipos: string[];
  voltar: string;
  filtros: Filtros;
}) {
  return (
    <form action={guardarParceiro.bind(null, filtros)} className="form-seccoes">
      {parceiro && <input type="hidden" name="id" value={parceiro.id} />}
      <h3 className="grupo">Identificação</h3>
      <label className="campo">Parceiro<input name="nome" required maxLength={200} defaultValue={parceiro?.nome} /></label>
      <label className="campo">Tipo<SelecaoLista nome="tipo" opcoes={tipos} valor={parceiro?.tipo} /></label>
      <label className="campo">Zona<input name="zona" maxLength={200} defaultValue={parceiro?.zona ?? ""} /></label>
      <h3 className="grupo">Contactos</h3>
      <label className="campo">Pessoa de contacto<input name="contacto" maxLength={200} defaultValue={parceiro?.contacto ?? ""} /></label>
      <label className="campo">Telefone<input name="telefone" type="tel" maxLength={200} defaultValue={parceiro?.telefone ?? ""} /></label>
      <label className="campo">Email<input name="email" type="email" maxLength={200} defaultValue={parceiro?.email ?? ""} /></label>
      <label className="campo">Último contacto<input name="ultimoContacto" type="date" defaultValue={dataInput(parceiro?.ultimoContacto)} /></label>
      <h3 className="grupo">Acompanhamento</h3>
      <label className="campo cheio">Notas (como manter o parceiro interessado)<textarea name="notas" maxLength={5000} defaultValue={parceiro?.notas ?? ""} /></label>
      <Rodape voltar={voltar}>
        {parceiro && <Apagar acao={apagarParceiro.bind(null, filtros)} mensagem="Apagar este parceiro?" />}
      </Rodape>
    </form>
  );
}

type Filtros = { q: string; situacao: string };
const colunas = ["Parceiro", "Tipo", "Último contacto", "Próximo contacto", "Leads", "Ganhos", "Valor ganho", "Ações"];

export default async function Parceiros({ searchParams }: { searchParams: Promise<Query> }) {
  await acessoOperacional();
  const query = await searchParams;
  const q = parametro(query, "q");
  const estado = parametro(query, "situacao");
  const situacao = SITUACOES.find((valor) => valor === estado) ?? "Todas";
  const filtros = { q, situacao: situacao === "Todas" ? "" : situacao };
  const voltar = hrefCom(CAMINHO, filtros);
  const [parceiros, tipos, parametroCadencia] = await Promise.all([
    db.parceiro.findMany({
      include: { oportunidades: { select: { etapa: true, valor: true } } },
      orderBy: { nome: "asc" },
    }),
    opcoesDaLista("tipoParceiro"),
    db.parametro.findUnique({ where: { chave: "cadenciaParceiroDias" }, select: { chave: true, valor: true } }),
  ]);

  const parametros = parametroCadencia ? [parametroCadencia] : [];
  const cadencia = parametroNumerico(parametros, "cadenciaParceiroDias", 30, { min: 1, max: 3650 });
  const hoje = hojeLisboa();
  const dia = 86_400_000;
  const pesquisa = normalizar(q);
  const lista = parceiros.filter((parceiro) => (
    normalizar([parceiro.nome, parceiro.contacto, parceiro.zona, parceiro.tipo, parceiro.email, parceiro.telefone].join(" ")).includes(pesquisa)
  )).map((parceiro) => {
    const proximo = parceiro.ultimoContacto && new Date(parceiro.ultimoContacto.getTime() + cadencia * dia);
    const dias = proximo ? diasEntre(proximo, hoje) : null;
    const estado = dias === null ? "Sem registo" : dias < 0 ? "Atrasado" : dias <= 7 ? "Esta semana" : "Em dia";
    const ganhos = parceiro.oportunidades.filter((oportunidade) => oportunidade.etapa === "GANHO");
    return { parceiro, proximo, estado, ganhos };
  }).filter((linha) => situacao === "Todas" || linha.estado === situacao)
    .sort((a, b) => (a.proximo?.getTime() ?? 0) - (b.proximo?.getTime() ?? 0));

  const editar = parceiros.find((parceiro) => parceiro.id === parametro(query, "editar"));
  const novo = parametro(query, "novo") === "1";
  const destinatario = parceiros.find((parceiro) => parceiro.id === parametro(query, "mensagem"));
  const modelo = destinatario ? await db.modeloMensagem.findFirst({
    where: { ordem: 5 },
    select: { texto: true },
    orderBy: { id: "asc" },
  }) : null;

  return (
    <main className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1>Parceiros</h1>
        <Link href={`${hrefCom(CAMINHO, { ...filtros, novo: "1" })}#formulario`} className={primario}>Novo parceiro</Link>
      </div>
      <p className="text-muted">Próximo contacto a cada {cadencia} dias. As oportunidades e os ganhos vêm do Pipeline.</p>
      {query.erro && (
        <p role="alert" className="rounded-md bg-red-bg p-3 text-red">
          {query.erro === "associado"
            ? "Não foi possível apagar o parceiro. Verifique os registos associados."
            : query.erro === "guardar"
              ? "Não foi possível guardar o parceiro. Verifique se o nome já existe."
              : "Confira os campos e a data."}
        </p>
      )}
      {(query.contactado || query.guardado || query.apagado) && (
        <p role="status" className="rounded-md bg-sunk p-3">
          {query.contactado ? `Contacto registado. Próximo contacto daqui a ${cadencia} dias.` : query.apagado ? "Parceiro apagado." : "Parceiro guardado."}
        </p>
      )}
      {(novo || editar) && (
        <PainelFormulario titulo={editar ? "Editar parceiro" : "Novo parceiro"}>
          <Formulario key={editar?.id ?? "novo"} parceiro={editar} tipos={tipos} voltar={voltar} filtros={filtros} />
        </PainelFormulario>
      )}
      {!editar && !novo && destinatario && (
        <PainelFormulario titulo={`Mensagem a ${destinatario.nome}`}>
          <Mensagem
            key={destinatario.id}
            texto={modelo?.texto.replaceAll("[Nome]", () => destinatario.contacto || destinatario.nome) ?? ""}
            telefone={destinatario.telefone}
            email={destinatario.email}
          />
          <Link href={voltar} className="mt-3 inline-block underline">Fechar mensagem</Link>
        </PainelFormulario>
      )}
      <nav className="filtros" aria-label="Filtrar por situação do contacto">
        {SITUACOES.map((opcao) => (
          <Link key={opcao} aria-pressed={situacao === opcao} href={hrefCom(CAMINHO, { q, situacao: opcao === "Todas" ? "" : opcao })}>{opcao}</Link>
        ))}
      </nav>
      <form action={CAMINHO} className="flex flex-wrap items-end gap-2">
        <input type="hidden" name="situacao" value={filtros.situacao} />
        <label className="min-w-52 flex-1">
          Pesquisar parceiros
          <input className={controlo} name="q" type="search" defaultValue={q} maxLength={200} placeholder="Nome, contacto, tipo ou zona" />
        </label>
        <button className={secundario}>Pesquisar</button>
      </form>
      <Tabela nome="Parceiros" colunas={colunas}>
        {!lista.length && <LinhaVazia colunas={colunas.length}>Sem parceiros neste filtro.</LinhaVazia>}
        {lista.map(({ parceiro, proximo, estado, ganhos }) => (
          <tr key={parceiro.id}>
            <td className="p-4">
              <Link className="font-semibold underline" href={`${hrefCom(CAMINHO, { ...filtros, editar: parceiro.id })}#formulario`}>{parceiro.nome}</Link>
              <p className="text-muted">{[parceiro.contacto, parceiro.zona].filter(Boolean).join(" · ")}</p>
            </td>
            <td className="p-4">{parceiro.tipo || "—"}</td>
            <td className="whitespace-nowrap p-4">{dataPt(parceiro.ultimoContacto)}</td>
            <td className="whitespace-nowrap p-4">
              {dataPt(proximo)}{" "}
              <Etiqueta tom={estado === "Atrasado" ? "vermelho" : estado === "Esta semana" ? "ambar" : "neutro"}>{estado}</Etiqueta>
            </td>
            <td className="p-4">{parceiro.oportunidades.length}</td>
            <td className="p-4">{ganhos.length}</td>
            <td className="whitespace-nowrap p-4">{euros(ganhos.reduce((total, oportunidade) => total + Number(oportunidade.valor ?? 0), 0))}</td>
            <td className="p-4">
              <div className="flex flex-wrap gap-x-3 gap-y-1 whitespace-nowrap">
                <form action={contactado.bind(null, filtros)}>
                  <input type="hidden" name="id" value={parceiro.id} />
                  <button className="underline" aria-label={`Registar contacto com ${parceiro.nome} hoje`}>Contactado hoje</button>
                </form>
                <Link className="underline" href={`${hrefCom(CAMINHO, { ...filtros, mensagem: parceiro.id })}#formulario`}>Mensagem</Link>
              </div>
            </td>
          </tr>
        ))}
      </Tabela>
    </main>
  );
}
