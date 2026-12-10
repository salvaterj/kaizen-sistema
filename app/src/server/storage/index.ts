import "server-only";
import { env } from "~/env";
import { criarStorage, type Storage } from "./s3";

export * from "./regras";
export type { Storage } from "./s3";

/** Verdadeiro quando as cinco variáveis S3_* estão definidas. */
export function storageConfigurado() {
  return Boolean(env.S3_ENDPOINT && env.S3_BUCKET && env.S3_ACCESS_KEY_ID && env.S3_SECRET_ACCESS_KEY);
}

let instancia: Storage | undefined;

/** Cliente do bucket privado. Lança se o armazenamento não estiver configurado. */
export function storage(): Storage {
  if (instancia) return instancia;
  if (!env.S3_ENDPOINT || !env.S3_BUCKET || !env.S3_ACCESS_KEY_ID || !env.S3_SECRET_ACCESS_KEY) {
    throw new Error("Armazenamento de ficheiros não configurado.");
  }
  instancia = criarStorage({
    endpoint: env.S3_ENDPOINT,
    region: env.S3_REGION,
    bucket: env.S3_BUCKET,
    accessKeyId: env.S3_ACCESS_KEY_ID,
    secretAccessKey: env.S3_SECRET_ACCESS_KEY,
  });
  return instancia;
}
