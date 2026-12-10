# Plano de construção (T3)

Sequencial: cada passo termina com algo que funciona e se pode mostrar à Kimi. Não começar o seguinte sem o anterior estar a correr.

## Stack

- **create-t3-app**: Next.js (App Router) + TypeScript + tRPC + Prisma + NextAuth (Auth.js) + Tailwind.
- **PostgreSQL** (Docker na VPS; em desenvolvimento, Docker local).
- **Armazenamento de ficheiros:** S3-compatível (Cloudflare R2 ou MinIO na VPS).
- **Email:** Resend ou SMTP (magic link e notificações).
- **Excel:** `exceljs` no servidor.
- **Alojamento:** VPS na UE (RGPD) com Docker Compose (app + postgres + minio) e Caddy para HTTPS.

```bash
npm create t3-app@latest kaizen-sistema -- --CI --trpc --prisma --nextAuth --tailwind --appRouter --dbProvider postgres
```

## Passo 0 — Base (meio dia)

1. Criar o projeto com o comando acima, dentro desta pasta.
2. Substituir `prisma/schema.prisma` por `docs/schema.prisma` e juntar os modelos do adapter do Auth.js. Ligar `User` ↔ `Membro` 1:1, ou usar `Membro` como `User`.
3. `docker compose up -d postgres` e `npx prisma migrate dev --name init`.
4. Seed (`prisma/seed.ts`) com a equipa (Bruno, Kimi, Júlia, Ricardo, Gustavo, Matheus), as listas (`DEF_LISTAS` no protótipo), os parâmetros, os 7 modelos de mensagem e os dados de exemplo (Família Andrade, evento Paty, estadia em Comporta). Tudo isto está no protótipo, em `seed()` e `seedV3()`.
5. Tokens de design: importar `design/tokens.css` em `globals.css` e mapeá-los no `tailwind.config` (`colors.ink = 'var(--ink)'`, etc.).

**Pronto quando:** `npm run dev` abre, o login por magic link funciona e o seed aparece no Prisma Studio.

## Passo 1 — Shell e permissões

1. Layout com a navegação lateral em grupos (Hoje, Calendário, Tarefas · Eventos · Pessoas · Gestão) e a barra inferior no telemóvel. Copiar a estrutura do protótipo (`NAV_GROUPS`, `MOBILE`) e os ícones SVG (`IC`).
2. Middleware de sessão e o helper `requireDirecao()` nos procedures tRPC de custos, fornecedores (valores) e metas.
3. Botão de tema (automático, claro, escuro).

**Pronto quando:** entrar como Gustavo não mostra Custos nem Metas, e a API recusa esses pedidos.

## Passo 2 — Dossiê (núcleo)

1. Router `evento`: `list` (filtros: Próximos, Pré-dossiê, Pagamento pendente, Sem pós-serviço, Executados, Cancelados, Todos, "só onde estou"), `get`, `create`, `updateBloco(bloco, dados)`, `togglePortao` (grava `PortaoRegisto`), `toggleEquipamento`.
2. Serviço `calc/evento.ts` com as funções puras da secção 1–3 das regras de negócio (`valorSemIva`, `saldo`, `margem`, `estado`, `prontidao`), com testes unitários (Vitest) contra os exemplos do protótipo.
3. Ecrãs: lista de dossiês, dossiê com os 9 blocos, formulários por bloco em modal.
4. Componente `<AnelProntidao>` (5 segmentos), igual ao do protótipo (função `ring`).

**Pronto quando:** a Kimi cria o evento Paty do zero, marca os portões e vê "Pagamento pendente" depois da data.

## Passo 3 — Clientes e ficha

1. Router `cliente` com os cálculos da secção 4 (estado, receita, ticket médio, último evento).
2. Ficha completa: alergias a vermelho, nota do último evento, histórico de eventos.
3. Datas especiais e mimos como sub-recursos da ficha.
4. `RegistoAuditoria` em ver, editar e exportar cliente.

## Passo 4 — Hoje, tarefas, comentários

1. Router `tarefa` e as vistas Minhas, Equipa e Concluídas.
2. Comentários com parser `@Nome` → `Mencao`; marcar `lidaEm` ao abrir o dossiê.
3. Endpoint `hoje.resumo` que devolve as 17 linhas da secção 13 já calculadas para o utilizador da sessão.

**Pronto quando:** o Ricardo abre o Hoje e vê exatamente a mesma organização do protótipo.

## Passo 5 — Calendário e anexos

1. Calendário mensal (grelha de segunda a domingo), estadias a ocupar vários dias, pontos de tarefas, agenda do mês por baixo.
2. Upload de anexos com URL assinada (S3/R2). Os portões "Menu aprovado" ligam-se ao anexo do tipo MENU.

## Passo 6 — Pipeline, custos, fornecedores

1. Kanban com arrastar e largar e setas; pré-dossiê; Ganho → dossiê pré-preenchido.
2. Custos com filtros (fornecedor, categoria, evento, pago/em aberto, pesquisa) e totais. Fornecedores com total gasto e em aberto.
3. Importador da planilha de custos da Kimi (CSV ou XLSX → `Custo` e `Fornecedor`).

## Passo 7 — O resto

Datas especiais (vista global), parceiros, ocorrências, relacionamento, metas, rotina, mensagens-modelo, definições (equipa, listas, parâmetros), exportação Excel.

## Passo 8 — Produção

1. Docker Compose na VPS da UE, Caddy, backups diários do Postgres (pg_dump para R2).
2. PWA: manifest e ícone.
3. Importação do ClickUp (dossiês reais) e da planilha.
4. Notificações por email (cron diário às 07:30 de Lisboa).
5. Período em paralelo com o ClickUp; desligar o ClickUp quando a Kimi validar.

## Como usar o protótipo durante o build

- É a referência de comportamento: em caso de dúvida sobre uma regra, abrir o HTML e testar.
- O código está todo num ficheiro: procurar pelos nomes das funções (`fin`, `dStatus`, `gatesDone`, `clientStats`, `dateRow`, `pipeRow`, `buildAlerts`, `viewDossie`).
- O CSS é a referência visual. Os tokens estão extraídos em `design/tokens.css`.
