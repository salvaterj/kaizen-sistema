import { createEnv } from "@t3-oss/env-nextjs";
import { z } from "zod";

const isProd = process.env.NODE_ENV === "production";

/**
 * Variáveis de ambiente validadas no arranque.
 * Desenvolvimento: `app/.env` (ver `.env.example`).
 * Produção: variáveis do serviço no Easypanel (lista no README).
 */
export const env = createEnv({
  server: {
    NODE_ENV: z
      .enum(["development", "test", "production"])
      .default("development"),
    DATABASE_URL: z.string().url(),
    DIRECT_URL: isProd ? z.string().url() : z.string().url().optional(), // migrações no arranque

    // Auth.js
    AUTH_SECRET: isProd ? z.string().min(32) : z.string().optional(),
    AUTH_URL: z.string().url().optional(),

    EMAIL_FROM: z.string().default("KAI ZEN <sistema@localhost>"),
    RESEND_API_KEY: z.string().optional(),

    // Ficheiros (anexos) — S3-compatível: Supabase Storage (endpoint S3). Usado a partir do Passo 5.
    S3_ENDPOINT: z.string().url().optional(),
    S3_REGION: z.string().default("auto"),
    S3_BUCKET: z.string().optional(),
    S3_ACCESS_KEY_ID: z.string().optional(),
    S3_SECRET_ACCESS_KEY: z.string().optional(),
  },

  client: {},

  runtimeEnv: {
    NODE_ENV: process.env.NODE_ENV,
    DATABASE_URL: process.env.DATABASE_URL,
    DIRECT_URL: process.env.DIRECT_URL,
    AUTH_SECRET: process.env.AUTH_SECRET,
    AUTH_URL: process.env.AUTH_URL,
    EMAIL_FROM: process.env.EMAIL_FROM,
    RESEND_API_KEY: process.env.RESEND_API_KEY,
    S3_ENDPOINT: process.env.S3_ENDPOINT,
    S3_REGION: process.env.S3_REGION,
    S3_BUCKET: process.env.S3_BUCKET,
    S3_ACCESS_KEY_ID: process.env.S3_ACCESS_KEY_ID,
    S3_SECRET_ACCESS_KEY: process.env.S3_SECRET_ACCESS_KEY,
  },
  // O build do Docker corre sem segredos; a validação acontece no arranque.
  skipValidation: !!process.env.SKIP_ENV_VALIDATION,
  emptyStringAsUndefined: true,
});
