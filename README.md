# KAI ZEN Experience — Sistema

Pasta de arranque para transformar o protótipo num sistema real (T3: Next.js, tRPC, Prisma, Postgres).

## O que está aqui

| Pasta / ficheiro | Para quê |
| --- | --- |
| `CLAUDE.md` | Instruções para o Claude Code: lê isto primeiro em cada sessão |
| `docs/01-especificacao.md` | Contexto, equipa e papéis, módulos, ecrãs-chave, RGPD, fora de âmbito |
| `docs/02-regras-de-negocio.md` | Todos os cálculos e regras (estado, margem, portões, Hoje…) |
| `docs/03-plano-de-construcao.md` | Passos sequenciais, do `create-t3-app` à produção |
| `docs/schema.prisma` | Modelo de dados completo, validado, pronto para `prisma/` |
| `prototipo/kaizen-prototipo.html` | Protótipo funcional v4: abrir no navegador; é a referência de comportamento e visual |
| `design/tokens.css` | Cores, tipografia, sombras e curvas de animação, claro e escuro |
| `design/kaizen-nautilus.svg` | Ícone provisório (reconstrução; trocar pelo oficial) |
| `referencias/` | Briefing, dicionário de campos do dossiê, notas da reunião de 24/11, manual da marca, planilha original |

## Estrutura

```
app/      Next.js (T3): src/, prisma/ (schema, migrações, seed), Dockerfile
docs/     especificação, regras, plano, schema de referência
design/   tokens e ícone (a app usa uma cópia em app/src/styles/tokens.css)
```

Infraestrutura: base de dados no **Supabase** (região UE) e a app num contentor no **Easypanel**, com build pelo `app/Dockerfile` a partir do git. Não é preciso Docker na máquina de desenvolvimento.

## Desenvolvimento

Precisa de Node 22+ e de um projeto Supabase de desenvolvimento.

```bash
cd app
cp .env.example .env          # ligações do Supabase + AUTH_SECRET (npx auth secret)
npm install
npm run db:migrate:dev        # cria/aplica as migrações no Supabase de dev
npm run db:demo               # equipa, listas, parâmetros e dados de exemplo
npm run dev                   # http://localhost:3000
```

Para o primeiro acesso, defina `AUTH_URL` no `.env` (por exemplo, `http://localhost:3000`) e execute:

```bash
PRIMEIRO_ADMIN_EMAIL=contact@chefskaizen.com npm run primeiro-acesso
```

O comando gera um link de uso único, válido por 24 horas, para a administradora definir a senha. Depois, a direção pode gerir a equipa e gerar links de senha para enviar pelo WhatsApp. O comando de primeiro acesso funciona apenas enquanto essa conta ainda não tiver senha.

Outros: `npm run db:reset` (apaga tudo e volta ao seed de exemplo), `npm run db:studio`, `npm test`, `npm run typecheck`.

## Produção

**Supabase** (projeto separado do de desenvolvimento, região Frankfurt `eu-central-1`, RGPD):
- As tabelas ficam no schema `kaizen` (`?schema=kaizen` nas ligações), fora do `public` que a Data API do Supabase expõe. Desligar também a Data API em Settings → API, porque a app não a usa.
- Backups: os do plano do Supabase (diários no Pro).

**Easypanel:** App → Source: GitHub, Build: Dockerfile, Build path `app/`, Port 3000. Domínio e HTTPS são configurados no Easypanel.

Variáveis de ambiente do serviço:

| Variável | Valor |
| --- | --- |
| `DATABASE_URL` | Supabase, transaction pooler (6543), `?pgbouncer=true&schema=kaizen` |
| `DIRECT_URL` | Supabase, session pooler (5432), `?schema=kaizen` |
| `AUTH_SECRET` | `npx auth secret` |
| `AUTH_URL` | `https://<domínio>` |
| `SEED_EMAILS` | emails reais da equipa (só para o primeiro seed) |

- Cada arranque corre `prisma migrate deploy` antes de iniciar a app (`npm run start:prod`), por isso um deploy novo aplica as migrações sozinho.
- Primeiro seed: na consola do serviço no Easypanel, `npx prisma db seed`.
- Primeiro acesso: após configurar `AUTH_URL`, execute `PRIMEIRO_ADMIN_EMAIL=contact@chefskaizen.com npm run primeiro-acesso` na consola e envie o link à Kimi.
- Saúde: `https://<domínio>/api/saude` (também usado pelo HEALTHCHECK da imagem).

## Decisões técnicas

- **Acesso fechado:** só entra quem tem `Membro` ativo com aquele email. Um email desconhecido nem recebe link. A sessão traz `membroId` e `papel`; os procedures tRPC usam `membroProcedure` e `direcaoProcedure` (custos, metas, valores de fornecedores).
- **Login com Auth.js** (email e senha): o Supabase serve só de Postgres e, a partir do Passo 5, de Storage para os anexos (endpoint S3).
- **Fontes** servidas pela própria app (`next/font`), sem pedidos ao Google (RGPD).
- **Prisma 6.19.** O Prisma 7 muda a configuração e o motor de ligação; fica para depois de o núcleo estar feito.

## Pendentes do lado do cliente
- SVG oficial do nautilus e HEX/RGB oficiais (pedir ao designer, Roberto Guerreiro).
- Licença web das fontes Adollia e Acumin.
- Validação dos encargos de RH com a contabilista.
- O CRM do parceiro tem API?
