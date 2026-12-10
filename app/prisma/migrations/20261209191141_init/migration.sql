-- CreateEnum
CREATE TYPE "Papel" AS ENUM ('DIRECAO', 'EQUIPA', 'LEITURA');

-- CreateEnum
CREATE TYPE "FaseDossie" AS ENUM ('PRE_DOSSIE', 'CONFIRMADO', 'CANCELADO');

-- CreateEnum
CREATE TYPE "Portao" AS ENUM ('SINAL_RECEBIDO', 'MENU_APROVADO', 'GRUPO_FEITO', 'HORARIO_AVISADO', 'BRIEFING_DADO');

-- CreateEnum
CREATE TYPE "TipoAnexo" AS ENUM ('ORCAMENTO', 'MENU', 'COMPROVATIVO', 'FATURA', 'FOTO', 'OUTRO');

-- CreateEnum
CREATE TYPE "Etapa" AS ENUM ('LEAD', 'PROPOSTA_ENVIADA', 'NEGOCIACAO', 'GANHO', 'PERDIDO');

-- CreateTable
CREATE TABLE "Membro" (
    "id" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "funcao" TEXT,
    "papel" "Papel" NOT NULL DEFAULT 'EQUIPA',
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Membro_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Cliente" (
    "id" TEXT NOT NULL,
    "codigo" TEXT NOT NULL,
    "crmId" TEXT,
    "nome" TEXT NOT NULL,
    "empresaFamilia" TEXT,
    "nivel" TEXT,
    "idioma" TEXT,
    "cidadePais" TEXT,
    "telemovel" TEXT,
    "email" TEXT,
    "contactoPA" TEXT,
    "morada" TEXT,
    "rgpd" BOOLEAN NOT NULL DEFAULT false,
    "rgpdData" TIMESTAMP(3),
    "nda" BOOLEAN NOT NULL DEFAULT false,
    "origem" TEXT,
    "recomendadoPor" TEXT,
    "parceiroOrigemId" TEXT,
    "responsavelId" TEXT,
    "familia" TEXT,
    "aniversario" DATE,
    "anivFeitoAno" INTEGER,
    "prefGastronomia" TEXT,
    "alergias" TEXT,
    "prefVinhos" TEXT,
    "prefAmbiente" TEXT,
    "proximoContacto" DATE,
    "acaoPrevista" TEXT,
    "notas" TEXT,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,
    "apagadoEm" TIMESTAMP(3),

    CONSTRAINT "Cliente_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DataEspecial" (
    "id" TEXT NOT NULL,
    "clienteId" TEXT NOT NULL,
    "deQuem" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "data" DATE NOT NULL,
    "ideia" TEXT,
    "feitoAno" INTEGER,

    CONSTRAINT "DataEspecial_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Mimo" (
    "id" TEXT NOT NULL,
    "clienteId" TEXT NOT NULL,
    "data" DATE NOT NULL,
    "oque" TEXT NOT NULL,
    "ocasiao" TEXT,
    "custo" DECIMAL(10,2),

    CONSTRAINT "Mimo_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Evento" (
    "id" TEXT NOT NULL,
    "numero" SERIAL NOT NULL,
    "fase" "FaseDossie" NOT NULL DEFAULT 'CONFIRMADO',
    "clienteId" TEXT NOT NULL,
    "prospectouId" TEXT,
    "meioContato" TEXT,
    "dataInicio" DATE NOT NULL,
    "dataFim" DATE,
    "horario" TEXT,
    "hora" TEXT,
    "endereco" TEXT,
    "cidade" TEXT,
    "codigoPostal" TEXT,
    "lat" DOUBLE PRECISION,
    "lng" DOUBLE PRECISION,
    "ocasiao" TEXT,
    "pessoas" INTEGER,
    "lingua" TEXT,
    "menuVendido" TEXT,
    "restricoes" TEXT,
    "valorVendido" DECIMAL(10,2),
    "comFatura" BOOLEAN NOT NULL DEFAULT false,
    "taxaIva" DECIMAL(5,2) NOT NULL DEFAULT 23,
    "travelFee" DECIMAL(10,2),
    "valorSinal" DECIMAL(10,2),
    "dataSinal" DATE,
    "pagoFinal" BOOLEAN NOT NULL DEFAULT false,
    "dataPagoFinal" DATE,
    "sinalRecebido" BOOLEAN NOT NULL DEFAULT false,
    "menuAprovado" BOOLEAN NOT NULL DEFAULT false,
    "grupoFeito" BOOLEAN NOT NULL DEFAULT false,
    "horarioAvisado" BOOLEAN NOT NULL DEFAULT false,
    "briefingDado" BOOLEAN NOT NULL DEFAULT false,
    "chefId" TEXT,
    "equipamentos" TEXT,
    "obsFnb" TEXT,
    "itinerario" TEXT,
    "obsOperacao" TEXT,
    "satisfacao" INTEGER,
    "feedback" TEXT,
    "correuBem" TEXT,
    "melhorar" TEXT,
    "reclamacao" BOOLEAN NOT NULL DEFAULT false,
    "notasProximo" TEXT,
    "posServicoFeito" BOOLEAN NOT NULL DEFAULT false,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Evento_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EscalaCozinha" (
    "eventoId" TEXT NOT NULL,
    "membroId" TEXT NOT NULL,

    CONSTRAINT "EscalaCozinha_pkey" PRIMARY KEY ("eventoId","membroId")
);

-- CreateTable
CREATE TABLE "EscalaSala" (
    "eventoId" TEXT NOT NULL,
    "membroId" TEXT NOT NULL,

    CONSTRAINT "EscalaSala_pkey" PRIMARY KEY ("eventoId","membroId")
);

-- CreateTable
CREATE TABLE "EquipamentoCheck" (
    "id" TEXT NOT NULL,
    "eventoId" TEXT NOT NULL,
    "item" TEXT NOT NULL,
    "feito" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "EquipamentoCheck_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PortaoRegisto" (
    "id" TEXT NOT NULL,
    "eventoId" TEXT NOT NULL,
    "portao" "Portao" NOT NULL,
    "marcado" BOOLEAN NOT NULL,
    "membroId" TEXT NOT NULL,
    "em" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PortaoRegisto_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Anexo" (
    "id" TEXT NOT NULL,
    "eventoId" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "tipo" "TipoAnexo" NOT NULL DEFAULT 'OUTRO',
    "storageKey" TEXT,
    "url" TEXT,
    "mime" TEXT,
    "tamanho" INTEGER,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Anexo_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Comentario" (
    "id" TEXT NOT NULL,
    "eventoId" TEXT NOT NULL,
    "autorId" TEXT NOT NULL,
    "texto" TEXT NOT NULL,
    "em" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Comentario_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Mencao" (
    "comentarioId" TEXT NOT NULL,
    "membroId" TEXT NOT NULL,
    "lidaEm" TIMESTAMP(3),

    CONSTRAINT "Mencao_pkey" PRIMARY KEY ("comentarioId","membroId")
);

-- CreateTable
CREATE TABLE "Tarefa" (
    "id" TEXT NOT NULL,
    "titulo" TEXT NOT NULL,
    "responsavelId" TEXT NOT NULL,
    "vencimento" DATE,
    "eventoId" TEXT,
    "clienteId" TEXT,
    "notas" TEXT,
    "feito" BOOLEAN NOT NULL DEFAULT false,
    "feitoEm" TIMESTAMP(3),
    "criadoPorId" TEXT NOT NULL,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Tarefa_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Fornecedor" (
    "id" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "categoria" TEXT,
    "contacto" TEXT,
    "telefone" TEXT,
    "email" TEXT,
    "notas" TEXT,

    CONSTRAINT "Fornecedor_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EventoFornecedor" (
    "eventoId" TEXT NOT NULL,
    "fornecedorId" TEXT NOT NULL,

    CONSTRAINT "EventoFornecedor_pkey" PRIMARY KEY ("eventoId","fornecedorId")
);

-- CreateTable
CREATE TABLE "Custo" (
    "id" TEXT NOT NULL,
    "data" DATE NOT NULL,
    "eventoId" TEXT,
    "fornecedorId" TEXT,
    "categoria" TEXT NOT NULL,
    "descricao" TEXT NOT NULL,
    "valor" DECIMAL(10,2) NOT NULL,
    "pago" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "Custo_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Oportunidade" (
    "id" TEXT NOT NULL,
    "numero" SERIAL NOT NULL,
    "entrada" DATE NOT NULL,
    "clienteId" TEXT,
    "nomeLead" TEXT,
    "prospectouId" TEXT,
    "origem" TEXT,
    "parceiroId" TEXT,
    "tipoEvento" TEXT,
    "dataEvento" DATE,
    "pessoas" INTEGER,
    "valor" DECIMAL(10,2),
    "etapa" "Etapa" NOT NULL DEFAULT 'LEAD',
    "followUp" DATE,
    "motivoPerda" TEXT,
    "notas" TEXT,
    "eventoId" TEXT,

    CONSTRAINT "Oportunidade_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Parceiro" (
    "id" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "contacto" TEXT,
    "tipo" TEXT,
    "email" TEXT,
    "telefone" TEXT,
    "zona" TEXT,
    "ultimoContacto" DATE,
    "notas" TEXT,

    CONSTRAINT "Parceiro_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Ocorrencia" (
    "id" TEXT NOT NULL,
    "data" DATE NOT NULL,
    "clienteId" TEXT,
    "eventoId" TEXT,
    "tipo" TEXT NOT NULL,
    "descricao" TEXT NOT NULL,
    "gravidade" TEXT,
    "acao" TEXT,
    "estado" TEXT NOT NULL DEFAULT 'Aberta',
    "dataResolucao" DATE,
    "licao" TEXT,

    CONSTRAINT "Ocorrencia_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EventoRelacionamento" (
    "id" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "data" DATE,
    "orcamento" DECIMAL(10,2),
    "notas" TEXT,

    CONSTRAINT "EventoRelacionamento_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Convidado" (
    "id" TEXT NOT NULL,
    "eventoId" TEXT NOT NULL,
    "tipo" TEXT,
    "clienteId" TEXT,
    "parceiroId" TEXT,
    "nome" TEXT,
    "conviteEnviado" BOOLEAN NOT NULL DEFAULT false,
    "confirmado" TEXT,
    "pessoas" INTEGER,
    "notas" TEXT,
    "followUpFeito" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "Convidado_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Meta" (
    "ano" INTEGER NOT NULL,
    "mes" INTEGER NOT NULL,
    "faturacao" DECIMAL(10,2),
    "nServicos" INTEGER,

    CONSTRAINT "Meta_pkey" PRIMARY KEY ("ano","mes")
);

-- CreateTable
CREATE TABLE "RotinaCheck" (
    "membroId" TEXT NOT NULL,
    "tarefaId" TEXT NOT NULL,
    "periodo" TEXT NOT NULL,
    "em" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RotinaCheck_pkey" PRIMARY KEY ("membroId","tarefaId","periodo")
);

-- CreateTable
CREATE TABLE "ModeloMensagem" (
    "id" TEXT NOT NULL,
    "titulo" TEXT NOT NULL,
    "texto" TEXT NOT NULL,
    "ordem" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "ModeloMensagem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ListaOpcao" (
    "id" TEXT NOT NULL,
    "lista" TEXT NOT NULL,
    "valor" TEXT NOT NULL,
    "ordem" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "ListaOpcao_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Parametro" (
    "chave" TEXT NOT NULL,
    "valor" TEXT NOT NULL,

    CONSTRAINT "Parametro_pkey" PRIMARY KEY ("chave")
);

-- CreateTable
CREATE TABLE "RegistoAuditoria" (
    "id" TEXT NOT NULL,
    "membroId" TEXT NOT NULL,
    "acao" TEXT NOT NULL,
    "entidade" TEXT NOT NULL,
    "entidadeId" TEXT NOT NULL,
    "detalhe" JSONB,
    "em" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RegistoAuditoria_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "name" TEXT,
    "email" TEXT,
    "emailVerified" TIMESTAMP(3),
    "image" TEXT,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Account" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "providerAccountId" TEXT NOT NULL,
    "refresh_token" TEXT,
    "access_token" TEXT,
    "expires_at" INTEGER,
    "token_type" TEXT,
    "scope" TEXT,
    "id_token" TEXT,
    "session_state" TEXT,
    "refresh_token_expires_in" INTEGER,

    CONSTRAINT "Account_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Session" (
    "id" TEXT NOT NULL,
    "sessionToken" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "expires" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Session_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VerificationToken" (
    "identifier" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "expires" TIMESTAMP(3) NOT NULL
);

-- CreateIndex
CREATE UNIQUE INDEX "Membro_email_key" ON "Membro"("email");

-- CreateIndex
CREATE UNIQUE INDEX "Cliente_codigo_key" ON "Cliente"("codigo");

-- CreateIndex
CREATE UNIQUE INDEX "Cliente_crmId_key" ON "Cliente"("crmId");

-- CreateIndex
CREATE INDEX "Cliente_nome_idx" ON "Cliente"("nome");

-- CreateIndex
CREATE UNIQUE INDEX "Evento_numero_key" ON "Evento"("numero");

-- CreateIndex
CREATE INDEX "Evento_dataInicio_idx" ON "Evento"("dataInicio");

-- CreateIndex
CREATE INDEX "Evento_clienteId_idx" ON "Evento"("clienteId");

-- CreateIndex
CREATE UNIQUE INDEX "EquipamentoCheck_eventoId_item_key" ON "EquipamentoCheck"("eventoId", "item");

-- CreateIndex
CREATE INDEX "PortaoRegisto_eventoId_portao_idx" ON "PortaoRegisto"("eventoId", "portao");

-- CreateIndex
CREATE INDEX "Tarefa_responsavelId_feito_vencimento_idx" ON "Tarefa"("responsavelId", "feito", "vencimento");

-- CreateIndex
CREATE INDEX "Custo_eventoId_idx" ON "Custo"("eventoId");

-- CreateIndex
CREATE INDEX "Custo_fornecedorId_idx" ON "Custo"("fornecedorId");

-- CreateIndex
CREATE UNIQUE INDEX "Oportunidade_numero_key" ON "Oportunidade"("numero");

-- CreateIndex
CREATE UNIQUE INDEX "Oportunidade_eventoId_key" ON "Oportunidade"("eventoId");

-- CreateIndex
CREATE UNIQUE INDEX "Parceiro_nome_key" ON "Parceiro"("nome");

-- CreateIndex
CREATE UNIQUE INDEX "ListaOpcao_lista_valor_key" ON "ListaOpcao"("lista", "valor");

-- CreateIndex
CREATE INDEX "RegistoAuditoria_entidade_entidadeId_idx" ON "RegistoAuditoria"("entidade", "entidadeId");

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "Account_provider_providerAccountId_key" ON "Account"("provider", "providerAccountId");

-- CreateIndex
CREATE UNIQUE INDEX "Session_sessionToken_key" ON "Session"("sessionToken");

-- CreateIndex
CREATE UNIQUE INDEX "VerificationToken_token_key" ON "VerificationToken"("token");

-- CreateIndex
CREATE UNIQUE INDEX "VerificationToken_identifier_token_key" ON "VerificationToken"("identifier", "token");

-- AddForeignKey
ALTER TABLE "Cliente" ADD CONSTRAINT "Cliente_parceiroOrigemId_fkey" FOREIGN KEY ("parceiroOrigemId") REFERENCES "Parceiro"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DataEspecial" ADD CONSTRAINT "DataEspecial_clienteId_fkey" FOREIGN KEY ("clienteId") REFERENCES "Cliente"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Mimo" ADD CONSTRAINT "Mimo_clienteId_fkey" FOREIGN KEY ("clienteId") REFERENCES "Cliente"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Evento" ADD CONSTRAINT "Evento_clienteId_fkey" FOREIGN KEY ("clienteId") REFERENCES "Cliente"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Evento" ADD CONSTRAINT "Evento_prospectouId_fkey" FOREIGN KEY ("prospectouId") REFERENCES "Membro"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Evento" ADD CONSTRAINT "Evento_chefId_fkey" FOREIGN KEY ("chefId") REFERENCES "Membro"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EscalaCozinha" ADD CONSTRAINT "EscalaCozinha_eventoId_fkey" FOREIGN KEY ("eventoId") REFERENCES "Evento"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EscalaCozinha" ADD CONSTRAINT "EscalaCozinha_membroId_fkey" FOREIGN KEY ("membroId") REFERENCES "Membro"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EscalaSala" ADD CONSTRAINT "EscalaSala_eventoId_fkey" FOREIGN KEY ("eventoId") REFERENCES "Evento"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EscalaSala" ADD CONSTRAINT "EscalaSala_membroId_fkey" FOREIGN KEY ("membroId") REFERENCES "Membro"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EquipamentoCheck" ADD CONSTRAINT "EquipamentoCheck_eventoId_fkey" FOREIGN KEY ("eventoId") REFERENCES "Evento"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PortaoRegisto" ADD CONSTRAINT "PortaoRegisto_eventoId_fkey" FOREIGN KEY ("eventoId") REFERENCES "Evento"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PortaoRegisto" ADD CONSTRAINT "PortaoRegisto_membroId_fkey" FOREIGN KEY ("membroId") REFERENCES "Membro"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Anexo" ADD CONSTRAINT "Anexo_eventoId_fkey" FOREIGN KEY ("eventoId") REFERENCES "Evento"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Comentario" ADD CONSTRAINT "Comentario_eventoId_fkey" FOREIGN KEY ("eventoId") REFERENCES "Evento"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Comentario" ADD CONSTRAINT "Comentario_autorId_fkey" FOREIGN KEY ("autorId") REFERENCES "Membro"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Mencao" ADD CONSTRAINT "Mencao_comentarioId_fkey" FOREIGN KEY ("comentarioId") REFERENCES "Comentario"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Mencao" ADD CONSTRAINT "Mencao_membroId_fkey" FOREIGN KEY ("membroId") REFERENCES "Membro"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Tarefa" ADD CONSTRAINT "Tarefa_responsavelId_fkey" FOREIGN KEY ("responsavelId") REFERENCES "Membro"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Tarefa" ADD CONSTRAINT "Tarefa_criadoPorId_fkey" FOREIGN KEY ("criadoPorId") REFERENCES "Membro"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Tarefa" ADD CONSTRAINT "Tarefa_eventoId_fkey" FOREIGN KEY ("eventoId") REFERENCES "Evento"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Tarefa" ADD CONSTRAINT "Tarefa_clienteId_fkey" FOREIGN KEY ("clienteId") REFERENCES "Cliente"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EventoFornecedor" ADD CONSTRAINT "EventoFornecedor_eventoId_fkey" FOREIGN KEY ("eventoId") REFERENCES "Evento"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EventoFornecedor" ADD CONSTRAINT "EventoFornecedor_fornecedorId_fkey" FOREIGN KEY ("fornecedorId") REFERENCES "Fornecedor"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Custo" ADD CONSTRAINT "Custo_eventoId_fkey" FOREIGN KEY ("eventoId") REFERENCES "Evento"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Custo" ADD CONSTRAINT "Custo_fornecedorId_fkey" FOREIGN KEY ("fornecedorId") REFERENCES "Fornecedor"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Oportunidade" ADD CONSTRAINT "Oportunidade_clienteId_fkey" FOREIGN KEY ("clienteId") REFERENCES "Cliente"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Oportunidade" ADD CONSTRAINT "Oportunidade_prospectouId_fkey" FOREIGN KEY ("prospectouId") REFERENCES "Membro"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Oportunidade" ADD CONSTRAINT "Oportunidade_parceiroId_fkey" FOREIGN KEY ("parceiroId") REFERENCES "Parceiro"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Oportunidade" ADD CONSTRAINT "Oportunidade_eventoId_fkey" FOREIGN KEY ("eventoId") REFERENCES "Evento"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Ocorrencia" ADD CONSTRAINT "Ocorrencia_clienteId_fkey" FOREIGN KEY ("clienteId") REFERENCES "Cliente"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Ocorrencia" ADD CONSTRAINT "Ocorrencia_eventoId_fkey" FOREIGN KEY ("eventoId") REFERENCES "Evento"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Convidado" ADD CONSTRAINT "Convidado_eventoId_fkey" FOREIGN KEY ("eventoId") REFERENCES "EventoRelacionamento"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Convidado" ADD CONSTRAINT "Convidado_clienteId_fkey" FOREIGN KEY ("clienteId") REFERENCES "Cliente"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Convidado" ADD CONSTRAINT "Convidado_parceiroId_fkey" FOREIGN KEY ("parceiroId") REFERENCES "Parceiro"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RegistoAuditoria" ADD CONSTRAINT "RegistoAuditoria_membroId_fkey" FOREIGN KEY ("membroId") REFERENCES "Membro"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Account" ADD CONSTRAINT "Account_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Session" ADD CONSTRAINT "Session_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
