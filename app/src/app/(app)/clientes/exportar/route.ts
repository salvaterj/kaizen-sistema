import { dadosDatas, filtroData, hojeLisboa } from "../../datas/lib";
import { data } from "../../dossies/lib";
import { acesso, auditarClientes, carteira, filtrosClientes } from "../dados";
import { obterFicha } from "../ficha";
import { excel, type Folha } from "./excel";
import { folhaClientes, folhaDatas, folhasFicha } from "./folhas";

export const runtime = "nodejs";

export async function POST(request: Request) {
  if (request.headers.get("sec-fetch-site") === "cross-site") return new Response(null, { status: 403 });
  const membro = await acesso();
  if (membro.papel === "LEITURA") return new Response(null, { status: 403 });

  const form = await request.formData();
  const ambito = form.get("ambito");
  const hoje = hojeLisboa();
  const direcao = membro.papel === "DIRECAO";
  let folhas: Folha[];
  let ids: string[];

  if (ambito === "carteira") {
    const filtros = filtrosClientes(Object.fromEntries(form));
    const { visiveis } = await carteira(membro, hoje, filtros);
    const exportacao = await folhaClientes(visiveis, membro);
    folhas = [exportacao.folha];
    ids = exportacao.ids;
  } else if (ambito === "datas") {
    const { linhas } = await dadosDatas(hoje);
    const filtro = filtroData(form.get("filtro"));
    const visiveis = linhas.filter((linha) => !filtro.alerta || linha.alerta === filtro.alerta);
    folhas = [folhaDatas(visiveis)];
    ids = visiveis.map((linha) => linha.cliente.id);
  } else if (ambito === "ficha") {
    const id = form.get("cliente");
    if (typeof id !== "string" || !id) return new Response(null, { status: 400 });
    const ficha = await obterFicha(id, membro, hoje);
    if (!ficha) return new Response(null, { status: 404 });
    folhas = folhasFicha(ficha, hoje, direcao);
    ids = [id];
  } else {
    return new Response(null, { status: 400 });
  }

  const ficheiro = excel(folhas);
  await auditarClientes(membro.id, ids, "EXPORTAR", ambito);
  return new Response(new Uint8Array(ficheiro), {
    headers: {
      "Cache-Control": "private, no-store",
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="kaizen-${ambito}-${data(hoje)}.xlsx"`,
      "X-Content-Type-Options": "nosniff",
    },
  });
}
