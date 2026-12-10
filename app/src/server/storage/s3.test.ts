import { createServer, type IncomingMessage, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { criarStorage } from "./s3";

/**
 * S3 falso em memória, local (127.0.0.1, sem Docker), só para exercitar o SDK real:
 * endereçamento por caminho, assinatura e as três operações usadas.
 */
const objetos = new Map<string, { corpo: Buffer; tipo: string }>();
const pedidos: { metodo: string; url: string; auth: string | undefined; checksum: boolean }[] = [];
let servidor: Server;
let endpoint: string;

async function corpoDe(req: IncomingMessage) {
  const partes: Buffer[] = [];
  for await (const p of req) partes.push(p as Buffer);
  return Buffer.concat(partes);
}

beforeAll(async () => {
  servidor = createServer((req, res) => {
    void (async () => {
      const url = req.url ?? "";
      pedidos.push({ metodo: req.method ?? "", url, auth: req.headers.authorization, checksum: Object.keys(req.headers).some((h) => h.startsWith("x-amz-checksum")) });
      const chave = decodeURIComponent(url.split("?")[0]!);
      if (req.method === "PUT") {
        let corpo = await corpoDe(req);
        // O SDK pode enviar com aws-chunked quando assina o corpo; só nos interessa o conteúdo.
        if (req.headers["content-encoding"]?.includes("aws-chunked")) corpo = Buffer.from(corpo.toString("latin1").replace(/^[0-9a-f]+(;[^\r\n]*)?\r\n/gm, "").replace(/\r\n0[\s\S]*$/, ""), "latin1");
        objetos.set(chave, { corpo, tipo: String(req.headers["content-type"]) });
        res.writeHead(200, { ETag: '"x"' }).end();
      } else if (req.method === "GET") {
        const o = objetos.get(chave);
        if (!o) return void res.writeHead(404, { "content-type": "application/xml" }).end("<Error><Code>NoSuchKey</Code><Message>x</Message></Error>");
        res.writeHead(200, { "content-type": o.tipo, "content-length": o.corpo.length }).end(o.corpo);
      } else if (req.method === "DELETE") {
        objetos.delete(chave);
        res.writeHead(204).end();
      } else res.writeHead(405).end();
    })();
  });
  await new Promise<void>((ok) => servidor.listen(0, "127.0.0.1", ok));
  endpoint = `http://127.0.0.1:${(servidor.address() as AddressInfo).port}/storage/v1/s3`;
});
afterAll(() => new Promise<void>((ok) => servidor.close(() => ok())));

const novo = () => criarStorage({ endpoint, region: "eu-central-1", bucket: "anexos", accessKeyId: "AKIATESTE", secretAccessKey: "segredo" });

async function ler(s: ReadableStream<Uint8Array>) {
  const partes: Uint8Array[] = [];
  for await (const p of s as unknown as AsyncIterable<Uint8Array>) partes.push(p);
  return Buffer.concat(partes);
}

describe("storage S3", () => {
  it("guarda, lê e apaga com pedidos assinados e endereçamento por caminho", async () => {
    const s = novo();
    const conteudo = Buffer.from("%PDF-1.7 conteúdo de teste");
    await s.guardar("eventos/e1/abc", conteudo, "application/pdf");

    expect(pedidos.at(-1)).toMatchObject({ metodo: "PUT" });
    expect(pedidos.at(-1)!.url.split("?")[0]).toBe("/storage/v1/s3/anexos/eventos/e1/abc");
    expect(pedidos.at(-1)!.auth).toMatch(/^AWS4-HMAC-SHA256 Credential=AKIATESTE\/\d{8}\/eu-central-1\/s3\/aws4_request/);
    expect(objetos.get("/storage/v1/s3/anexos/eventos/e1/abc")).toMatchObject({ tipo: "application/pdf" });

    const lido = await s.obter("eventos/e1/abc");
    expect(lido?.tamanho).toBe(conteudo.length);
    expect((await ler(lido!.corpo)).equals(conteudo)).toBe(true);

    await s.apagar("eventos/e1/abc");
    expect(objetos.size).toBe(0);
    expect(await s.obter("eventos/e1/abc")).toBeNull();
  });

  it("apagar uma chave inexistente não falha (idempotente)", async () => {
    await expect(novo().apagar("eventos/e1/nao-existe")).resolves.toBeUndefined();
  });

  it("propaga erros do armazenamento para o chamador poder compensar", async () => {
    const s = criarStorage({ endpoint: "http://127.0.0.1:9/s3", region: "x", bucket: "b", accessKeyId: "a", secretAccessKey: "b" });
    await expect(s.guardar("k", Buffer.from("x"), "text/plain")).rejects.toThrow();
  }, 20000);
});
