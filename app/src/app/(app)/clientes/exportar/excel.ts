import { crc32, deflateRawSync } from "node:zlib";

export type Celula = string | number | null | undefined;
export type Folha = { nome: string; colunas: string[]; linhas: Celula[][] };

function xml(texto: string) {
  return texto
    .replace(/[^\u0009\u000A\u000D\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/\r/g, "&#13;");
}

const declaracao = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const office = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const pacote = "http://schemas.openxmlformats.org/package/2006";
const folhaCalculo = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";

function folhaXml(folha: Folha) {
  const linhas = [folha.colunas, ...folha.linhas].map((linha) => {
    const celulas = linha.map((valor) => {
      if (typeof valor === "number" && Number.isFinite(valor)) return `<c><v>${valor}</v></c>`;
      if (valor == null) return "<c/>";
      const texto = String(valor).replace(/_(?=x[0-9a-f]{4}_)/gi, "_x005F_");
      return `<c t="inlineStr"><is><t xml:space="preserve">${xml(texto)}</t></is></c>`;
    }).join("");
    return `<row>${celulas}</row>`;
  }).join("");
  return `${declaracao}<worksheet xmlns="${folhaCalculo}"><sheetData>${linhas}</sheetData></worksheet>`;
}

/** O formato XLSX guarda os documentos XML num arquivo ZIP. */
function zip(ficheiros: [string, string][]) {
  const blocos: Buffer[] = [];
  const diretorio: Buffer[] = [];
  let deslocamento = 0;
  let tamanhoDiretorio = 0;

  for (const [caminho, conteudo] of ficheiros) {
    const nome = Buffer.from(caminho);
    const bruto = Buffer.from(conteudo);
    const dados = deflateRawSync(bruto);
    const crc = crc32(bruto);

    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50);
    local.writeUInt16LE(20, 4); // ZIP 2.0
    local.writeUInt16LE(8, 8); // DEFLATE
    local.writeUInt16LE(33, 12); // 1 de janeiro de 1980
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(dados.length, 18);
    local.writeUInt32LE(bruto.length, 22);
    local.writeUInt16LE(nome.length, 26);
    blocos.push(local, nome, dados);

    const entrada = Buffer.alloc(46);
    entrada.writeUInt32LE(0x02014b50);
    entrada.writeUInt16LE(20, 4);
    local.copy(entrada, 6, 4, 30);
    entrada.writeUInt32LE(deslocamento, 42);
    diretorio.push(entrada, nome);

    deslocamento += local.length + nome.length + dados.length;
    tamanhoDiretorio += entrada.length + nome.length;
  }

  const fim = Buffer.alloc(22);
  fim.writeUInt32LE(0x06054b50);
  fim.writeUInt16LE(ficheiros.length, 8);
  fim.writeUInt16LE(ficheiros.length, 10);
  fim.writeUInt32LE(tamanhoDiretorio, 12);
  fim.writeUInt32LE(deslocamento, 16);
  return Buffer.concat([...blocos, ...diretorio, fim]);
}

export function excel(folhas: Folha[]) {
  const fichas = folhas.map((folha, indice) => {
    const id = indice + 1;
    return { id, nome: xml(folha.nome), caminho: `worksheets/sheet${id}.xml`, conteudo: folhaXml(folha) };
  });
  const tipos = `${declaracao}<Types xmlns="${pacote}/content-types">
    <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
    <Default Extension="xml" ContentType="application/xml"/>
    <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
    ${fichas.map(({ caminho }) => `<Override PartName="/xl/${caminho}" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join("")}
  </Types>`;
  const raiz = `${declaracao}<Relationships xmlns="${pacote}/relationships">
    <Relationship Id="rId1" Type="${office}/officeDocument" Target="xl/workbook.xml"/>
  </Relationships>`;
  const livro = `${declaracao}<workbook xmlns="${folhaCalculo}" xmlns:r="${office}">
    <sheets>${fichas.map(({ nome, id }) => `<sheet name="${nome}" sheetId="${id}" r:id="rId${id}"/>`).join("")}</sheets>
  </workbook>`;
  const ligacoes = `${declaracao}<Relationships xmlns="${pacote}/relationships">
    ${fichas.map(({ id, caminho }) => `<Relationship Id="rId${id}" Type="${office}/worksheet" Target="${caminho}"/>`).join("")}
  </Relationships>`;

  return zip([
    ["[Content_Types].xml", tipos],
    ["_rels/.rels", raiz],
    ["xl/workbook.xml", livro],
    ["xl/_rels/workbook.xml.rels", ligacoes],
    ...fichas.map(({ caminho, conteudo }): [string, string] => [`xl/${caminho}`, conteudo]),
  ]);
}
