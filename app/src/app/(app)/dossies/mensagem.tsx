import { db } from "~/server/db";
import { proximaData } from "../datas/lib";
import { Ligacao, Painel } from "./blocos";
import { EditorMensagem } from "./editor-mensagem";
import { dataPt, urlDossie, type AbaDossie } from "./lib";

export async function Mensagem({ id, clienteId, aba, hoje, agradecimento }: {
  id: string;
  clienteId: string;
  aba: AbaDossie;
  hoje: Date;
  agradecimento: boolean;
}) {
  const [cliente, modelos, lead] = await Promise.all([
    db.cliente.findUnique({
      where: { id: clienteId },
      select: {
        nome: true, telemovel: true, email: true, prefGastronomia: true,
        datas: { select: { nome: true, data: true } },
      },
    }),
    db.modeloMensagem.findMany({
      select: { id: true, titulo: true, texto: true }, orderBy: [{ ordem: "asc" }, { titulo: "asc" }],
    }),
    db.oportunidade.findFirst({
      where: { clienteId, etapa: { in: ["LEAD", "PROPOSTA_ENVIADA", "NEGOCIACAO"] } },
      select: { tipoEvento: true, dataEvento: true }, orderBy: { entrada: "desc" },
    }),
  ]);
  if (!cliente) return null;
  const preferencia = cliente.prefGastronomia?.split(/[,;\n]/)[0]?.trim();
  const evento = lead && [lead.tipoEvento, lead.dataEvento && dataPt(lead.dataEvento)].filter(Boolean).join(" · ");
  const proxima = cliente.datas
    .map(especial => ({ ...especial, data: proximaData(especial.data, hoje) }))
    .sort((a, b) => a.data.getTime() - b.data.getTime())[0];
  const campos: Record<string, string | null | undefined> = {
    Nome: cliente.nome,
    "preferência": preferencia,
    "detalhe que sabemos que gostam": preferencia,
    evento,
    "do/da …": proxima && `${proxima.nome} (${dataPt(proxima.data)})`,
  };
  const opcoes = modelos.map(modelo => ({
    ...modelo, texto: modelo.texto.replace(/\[([^\]]+)\]/g, (original: string, campo: string) => campos[campo] || original),
  }));
  const modeloInicial = agradecimento ? opcoes.find(m => /agradecimento/i.test(m.titulo))?.id : undefined;
  return (
    <Painel titulo="Mensagem ao cliente" acao={<Ligacao href={urlDossie(id, aba)}>Fechar</Ligacao>}>
      <EditorMensagem modelos={opcoes} modeloInicial={modeloInicial} telemovel={cliente.telemovel} email={cliente.email} />
    </Painel>
  );
}
