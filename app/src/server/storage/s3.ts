import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
  S3ServiceException,
} from "@aws-sdk/client-s3";

export type ConfigStorage = {
  endpoint: string;
  region: string;
  bucket: string;
  accessKeyId: string;
  secretAccessKey: string;
};

export type ObjetoLido = {
  corpo: ReadableStream<Uint8Array>;
  tamanho: number | undefined;
};

/** Cliente mínimo do bucket privado. Não gera URLs públicas nem assinadas: o acesso passa sempre pela app. */
export function criarStorage(config: ConfigStorage) {
  const cliente = new S3Client({
    endpoint: config.endpoint,
    region: config.region,
    // Supabase Storage (e MinIO) usam endereçamento por caminho: <endpoint>/<bucket>/<chave>
    forcePathStyle: true,
    credentials: { accessKeyId: config.accessKeyId, secretAccessKey: config.secretAccessKey },
    // Os checksums por omissão das versões recentes do SDK nem sempre são aceites por S3 de terceiros.
    requestChecksumCalculation: "WHEN_REQUIRED",
    responseChecksumValidation: "WHEN_REQUIRED",
    maxAttempts: 3,
  });
  const Bucket = config.bucket;

  return {
    async guardar(chave: string, corpo: Uint8Array, mime: string) {
      await cliente.send(
        new PutObjectCommand({ Bucket, Key: chave, Body: corpo, ContentType: mime, ContentLength: corpo.byteLength, CacheControl: "private, no-store" }),
      );
    },

    /** `null` se o objeto não existe. */
    async obter(chave: string): Promise<ObjetoLido | null> {
      try {
        const r = await cliente.send(new GetObjectCommand({ Bucket, Key: chave }));
        if (!r.Body) return null;
        return { corpo: r.Body.transformToWebStream() as ReadableStream<Uint8Array>, tamanho: r.ContentLength };
      } catch (e) {
        if (e instanceof S3ServiceException && (e.name === "NoSuchKey" || e.$metadata.httpStatusCode === 404)) return null;
        throw e;
      }
    },

    /** Idempotente: apagar uma chave que não existe também conta como sucesso. */
    async apagar(chave: string) {
      await cliente.send(new DeleteObjectCommand({ Bucket, Key: chave }));
    },
  };
}

export type Storage = ReturnType<typeof criarStorage>;
