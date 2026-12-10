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
app/        Next.js (T3): src/, prisma/ (schema, migrações, seed)
Dockerfile  imagem para o Easypanel (na raiz, copia só app/)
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
npm run db:demo               # listas, parâmetros, Kimi como administradora e (opcional) dados de exemplo
npm run dev                   # http://localhost:3000
```

Para o primeiro acesso, defina `AUTH_URL` no `.env` (por exemplo, `http://localhost:3000`) e execute:

```bash
PRIMEIRO_ADMIN_EMAIL=contact@chefskaizen.com npm run primeiro-acesso
```

O comando gera um link de uso único, válido por 24 horas, para a administradora definir a senha. Depois, a direção pode gerir a equipa e gerar links de senha para enviar pelo WhatsApp. O comando de primeiro acesso funciona apenas enquanto essa conta ainda não tiver senha.

Outros: `npm run db:reset` (apaga tudo e volta ao seed de exemplo), `npm run db:studio`, `npm test`, `npm run typecheck`.

## Produção (Easypanel + Supabase)

Fase de teste de 30 dias, com a URL pública gerada pelo Easypanel e o Supabase do projeto. No fim, migra-se para o Easypanel e o Supabase do cliente: é só repetir estes passos com novas variáveis.

**1. Supabase** (região UE). As tabelas ficam no schema `kaizen` (`?schema=kaizen` nas ligações), fora do `public` que a Data API expõe; desligar a Data API em Settings → API, porque a app não a usa. Criar o bucket privado `anexos` e uma chave S3 em Storage → S3 Connection.

**2. Easypanel** → Create Service → App:
- Source: GitHub, repositório privado `salvaterj/kaizen-sistema`, branch `main`.
- Build: **Dockerfile**, na raiz do repositório (`/Dockerfile`, caminho de build `/`, sem mexer em nada). O Dockerfile copia só a pasta `app/`.
- Porta do domínio: a que a app escuta, que o Easypanel define em `PORT` (por omissão **80**; confirmar no log: `Local: http://localhost:80`). HTTPS automático no domínio gerado.
- Environment: colar o conteúdo do `app/.env` local, ajustando `AUTH_URL` ao domínio gerado (tabela abaixo). O `.env` nunca vai para o git.

| Variável | Valor |
| --- | --- |
| `DATABASE_URL` | Supabase, transaction pooler (6543), `?pgbouncer=true&schema=kaizen` |
| `DIRECT_URL` | Supabase, session pooler (5432), `?schema=kaizen` |
| `AUTH_SECRET` | `npx auth secret` (mínimo 32 caracteres) |
| `AUTH_URL` | `https://<domínio gerado pelo Easypanel>` |
| `S3_ENDPOINT`, `S3_REGION`, `S3_BUCKET`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY` | Supabase Storage (bucket `anexos`) |
| `PRIMEIRO_ADMIN_EMAIL` | opcional; por omissão `contact@chefskaizen.com` (a Kimi) |

**3. Arranque.** Cada arranque corre `prisma migrate deploy` (aplica migrações pendentes) e `prisma db seed` (idempotente: listas, parâmetros, modelos de mensagem e a Kimi como administradora) antes de iniciar a app. Não há passos manuais de base de dados.

**4. Primeiro acesso da Kimi.** Na consola do serviço no Easypanel:

```bash
PRIMEIRO_ADMIN_EMAIL=contact@chefskaizen.com npm run primeiro-acesso
```

Devolve um link de uso único, válido 24 horas, para ela definir a senha. Depois entra em **Equipa e acessos**, cadastra cada pessoa e atribui o perfil (Direção, Equipa ou Leitura); o link de senha de cada um gera-se aí e envia-se por WhatsApp.

**5. Verificar.** `https://<domínio>/api/saude` deve devolver `{"ok":true}` (é também o HEALTHCHECK da imagem).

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
