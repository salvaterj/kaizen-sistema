# KAI ZEN — imagem para o Easypanel (contexto = raiz do repositório; a app vive em app/).
# No arranque: aplica as migrações pendentes no Supabase e inicia o Next.js.

FROM node:24-bookworm-slim AS base
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/*
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1 TZ=Europe/Lisbon

# ---- dependências completas + build ----
FROM base AS build
COPY app/package.json app/package-lock.json ./
COPY app/prisma ./prisma
RUN npm ci
COPY app/ .
RUN SKIP_ENV_VALIDATION=1 npm run build

# ---- só dependências de produção (inclui prisma CLI para as migrações) ----
FROM base AS prod-deps
COPY app/package.json app/package-lock.json ./
COPY app/prisma ./prisma
RUN npm ci --omit=dev

# ---- runtime ----
FROM base AS runner
ENV NODE_ENV=production PORT=3000
COPY --from=prod-deps --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/.next ./.next
COPY --chown=node:node app/package.json app/next.config.js ./
COPY --chown=node:node app/prisma ./prisma
COPY --chown=node:node app/public ./public
COPY --chown=node:node app/src/env.js ./src/env.js
USER node
# A porta vem de PORT (o Easypanel injeta PORT=80); o domínio do Easypanel tem de apontar para a mesma.
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=40s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||3000)+'/api/saude').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["npm", "run", "start:prod"]
