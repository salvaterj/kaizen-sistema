# KAI ZEN Experience — Sistema

Sistema de gestão da KAI ZEN Experience (private chef de luxo, Portugal). Substitui o ClickUp, a planilha de custos e a planilha de relação com o cliente. Cliente: Chef Bruno Kaizen; operação: Kimi. Desenvolvimento: Juliano (Octanis).

## Ler antes de mexer em código
1. `docs/01-especificacao.md`: o que é, quem usa, módulos e prioridades.
2. `docs/02-regras-de-negocio.md`: todos os cálculos (estado do dossiê, margem sem IVA, portões, alertas do Hoje).
3. `docs/03-plano-de-construcao.md`: ordem dos passos. Construir sequencialmente.
4. `docs/schema.prisma`: modelo de dados (validado).
5. `prototipo/kaizen-prototipo.html`: protótipo funcional, a referência de comportamento e de visual. Abrir no navegador e entrar como Kimi.

## Stack
T3: Next.js App Router, TypeScript, tRPC, Prisma (PostgreSQL no Supabase, região UE), Auth.js com magic link, Tailwind. Ficheiros no Supabase Storage. Deploy no Easypanel.

## Regras
- O **dossiê (Evento) é o núcleo**. Construir primeiro.
- Valores automáticos são funções puras em `src/server/calc/`, com testes, nunca colunas.
- Margem sempre sobre o **valor sem IVA**.
- Custos, fornecedores com valores e metas em euros: só papel DIRECAO, verificado no servidor (tRPC), não só na UI.
- Alergias e restrições sempre visíveis a vermelho na ficha e no dossiê.
- O Hoje mantém a organização do protótipo (aprovada pelo utilizador). Não reordenar.
- Interface em português de Portugal (ecrã, ficheiro, telemóvel, utilizador, registo).
- Dados de clientes são sensíveis (RGPD): gravar `RegistoAuditoria` ao ver, editar, apagar e exportar.
- Design: usar `design/tokens.css`. Sombras em vez de bordas, `scale(.97)` no `:active`, sem animações em navegação ou listas.
- Fora de âmbito: RH interno (espera a contabilista) e sincronização com o CRM.

## Estrutura e comandos
- App em `app/` (correr os comandos npm lá dentro). Base de dados no Supabase, deploy no Easypanel via `Dockerfile` na raiz. Não usar Docker localmente. Ver o `README.md`.
- Procedures tRPC: `membroProcedure` (qualquer membro ativo) e `direcaoProcedure` (só DIRECAO). Nunca usar `publicProcedure` para dados.
- Mudanças ao schema: editar `app/prisma/schema.prisma` e correr `npm run db:migrate:dev -- --name <nome>`. As migrações vão para o git; a produção aplica-as no arranque.
- Tokens: `app/src/styles/tokens.css` é o que a app usa. As classes Tailwind são `bg-surface`, `text-ink`, `text-muted`, `shadow-elev`, `font-serif`…
