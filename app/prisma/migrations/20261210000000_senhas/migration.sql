ALTER TABLE "Membro" ADD COLUMN "senhaHash" TEXT,
ADD COLUMN "sessaoVersao" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN "tentativas" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN "bloqueadoAte" TIMESTAMP(3);

CREATE TABLE "RedefinicaoSenha" (
    "id" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "membroId" TEXT NOT NULL,
    "expiraEm" TIMESTAMP(3) NOT NULL,
    "usadoEm" TIMESTAMP(3),
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "RedefinicaoSenha_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "RedefinicaoSenha_tokenHash_key" ON "RedefinicaoSenha"("tokenHash");
CREATE INDEX "RedefinicaoSenha_membroId_idx" ON "RedefinicaoSenha"("membroId");
ALTER TABLE "RedefinicaoSenha" ADD CONSTRAINT "RedefinicaoSenha_membroId_fkey"
FOREIGN KEY ("membroId") REFERENCES "Membro"("id") ON DELETE CASCADE ON UPDATE CASCADE;
