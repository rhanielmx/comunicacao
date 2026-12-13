# Central de Comunicação

Sistema web para gerenciar o fluxo de comunicação e mídia da **1ª Igreja Presbiteriana de Itapipoca**.

> **Status:** Fases 1 a 6 concluídas em código e no Pencil; Fase 7 em andamento. `lint`, `typecheck`, `test` (101 testes) e `build` passaram, incluindo o catálogo link-only de templates. Migration e seed aplicados no Neon; login/troca de senha e solicitações validados no navegador. Arquivos, eventos/alertas, cronograma/dashboard, equipe e templates estão implementados, mas ainda precisam de conferência manual e smoke test em produção; o upload depende de um store do Vercel Blob e de `BLOB_READ_WRITE_TOKEN` (ver Configuração local). Veja os [checkpoints](docs/PLANO_DE_ACAO.md).

## Problema

Hoje as demandas de comunicação chegam principalmente pelo WhatsApp e ficam dispersas em conversas. Isso dificulta acompanhar quem pediu, qual o prazo, quem é o responsável, em que ponto está a produção e quais eventos da igreja não receberam comunicação alguma.

A aplicação centraliza esse fluxo em um único lugar: solicitações, eventos, cronograma, equipe, arquivos e histórico.

## O que o MVP entrega

- Login com papéis `ADMIN`, `EDITOR` e `VIEWER`.
- Dashboard com pendências, produção, revisão, prontos, atrasos e atividades recentes.
- CRUD de solicitações com cadastro incompleto, complementação posterior, prioridade, prazo, status livre e histórico de alterações; lista com filtros por prazo.
- Código legível por solicitação (ex.: `SIM-2026-001`).
- Um responsável por solicitação; em cada evento, os responsáveis aparecem agrupados por tipo de material (arte, mídia/cobertura, projeção, vídeo etc.).
- CRUD de eventos e ministérios, independentes das solicitações.
- Alertas de prazo vencido, eventos nos próximos 7 dias, eventos sem solicitação e eventos sem responsável de comunicação.
- Cronograma em calendário mensal, agenda semanal e lista cronológica.
- Upload e download de arquivos em armazenamento privado na nuvem.
- Biblioteca de materiais com filtros.
- Catálogo link-only de templates do Canva, com busca/filtros e sugestões no detalhe da solicitação.
- Interface responsiva (desktop e celular).

## Fora do MVP

Integração com WhatsApp, IA, Google Drive, Holyrics, automações externas (n8n/Make/Pipedream), bot e módulo completo de escalas. O sistema é **preparado** para eles, mas não depende deles.

## Stack

| Camada | Tecnologia |
| --- | --- |
| Interface | Next.js (App Router), TypeScript, Tailwind CSS; `Button` do shadcn/ui |
| Negócio | Server Actions + services com validação Zod |
| Dados | PostgreSQL (Neon) via Prisma ORM |
| Autenticação | Auth.js (Credentials, sessão JWT) |
| Arquivos | Vercel Blob (store privado) |
| Deploy | Vercel |
| Testes | Vitest nos services |

Opções visam free tier e baixa complexidade: sem microserviços, sem self-hosting e sem serviços pagos obrigatórios.

## Arquitetura em resumo

```text
Interface (app/)
   ↓ Server Actions
Services (lib/services/)  ← Zod + regras de negócio
   ↓ Prisma
Neon (PostgreSQL)

Integrações isoladas:
   lib/storage.ts   → Vercel Blob
   tabela Activity  → histórico, feed e futuros webhooks
```

Estrutura atual:

```text
src/
  auth.ts, proxy.ts
  app/(auth)/login
  app/(app)/{dashboard,solicitacoes,eventos,cronograma,equipe,biblioteca,templates}
  app/api/auth/[...nextauth]
  app/api/files/upload
  app/api/files/[id]/download
  app/actions/
  lib/{db,dates,labels,nav-items,storage,storage-client,ui,presentation,utils}.ts
  lib/services/{requests,events,files,alerts,dashboard,schedule,templates,users,...}.ts
  lib/schemas/
  components/ui/        (Button do shadcn + StateScreen, ErrorState e LoadingState próprios)
  components/{auth,shell,dashboard,requests,files,library,events,schedule,team,templates}/
prisma/{schema.prisma,seed.ts,seed-demo.ts,migrations/}
src/**/*.test.ts        (testes colocados junto ao código)
docs/{PLANO_DE_ACAO,DECISOES_ARQUITETURAIS,INTEGRACOES_FUTURAS,PENDENCIAS,DASHBOARD_REBUILD}.md
comunicacao.pen         (fonte do Pencil, versionada via Git LFS)
```

A interface usa tokens CSS/shadcn, sem cores fixas nos componentes; os quadros das fases 1 a 6 estão no Pencil (`comunicacao.pen`) e `DESIGN.md` registra as decisões visuais. Convenção de idioma: interface em português, código em inglês.

### Design system

`src/app/globals.css` é a **fonte dos tokens** (cores, raios, tipografia e temas). `DESIGN.md` descreve os padrões de tela e estados. `design-sync.json` é um espelho **manual** desses tokens para o Pencil: pode ficar defasado em relação ao CSS e não deve ser usado como fonte de verdade. A fonte visual continua em `comunicacao.pen`, versionada via Git LFS. Dos componentes do shadcn/ui, só o `Button` é usado; `StateScreen`, `ErrorState` e `LoadingState` são próprios.

## Entidades principais

| Entidade | Função |
| --- | --- |
| `User` | Login, papel, funções da equipe e responsável por solicitações |
| `Ministry` | Ministério de origem/responsabilidade de eventos e pedidos |
| `Event` | Programação da igreja; fonte canônica de data, horário e local |
| `Request` | Solicitação/tarefa de comunicação, com um responsável |
| `File` | Anexo ou material final, com versão reservada para o futuro |
| `Activity` | Log append-only de histórico, atividades e futuros webhooks |
| `Sequence` | Numeração anual das solicitações |
| `Template` | Catálogo link-only de modelos do Canva (sem integração) |

Usuários são apenas da equipe de comunicação. Ministérios **nunca** são vinculados a usuários nem definem permissões.

## Pré-requisitos

- Node.js 20+
- pnpm
- [Git LFS](https://git-lfs.com/) instalado (`git lfs install`). A fonte de design `comunicacao.pen` (~2 MB) é versionada via LFS; sem ele o clone recebe apenas o ponteiro.
- Conta no [Neon](https://neon.tech/) (PostgreSQL)
- Conta na [Vercel](https://vercel.com/) com um Blob store **privado** conectado ao projeto

## Configuração local

1. Instale as dependências, gere o client do Prisma e baixe os arquivos versionados no LFS:

   ```bash
   pnpm install
   pnpm db:generate
   git lfs pull
   ```

   `pnpm-workspace.yaml` não define um monorepo (não há `packages:`): ele só lista em `allowBuilds` as dependências nativas autorizadas a rodar scripts de instalação no pnpm 11.

2. Copie `.env.example` para `.env` e preencha as variáveis abaixo. `.env` é o arquivo local canônico: o Prisma lê **apenas** ele (migrations, seed, generate) e o Next.js também o carrega — com esse arquivo o app roda sem `.env.local`. `.env.local` não é necessário: ele só aparece se você rodar `vercel env pull` e tem prioridade sobre `.env` no Next.js, então evite duplicar chaves entre os dois. Nenhum deles vai para o Git.

   | Variável | Descrição |
   | --- | --- |
   | `DATABASE_URL` | String de conexão pooled do Neon |
   | `DIRECT_URL` | Conexão direta do Neon para migrations |
   | `AUTH_SECRET` | Segredo do Auth.js (`node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`) |
   | `AUTH_TRUST_HOST` | Obrigatório `true`; sem ele o Auth.js responde 500 |
   | `ADMIN_EMAIL` | E-mail do administrador inicial (seed) |
   | `ADMIN_PASSWORD` | Senha temporária usada **apenas na primeira execução** do seed; nunca altera um ADMIN já existente |
   | `TZ` | `America/Fortaleza` — **apenas local**. A Vercel reserva esse nome; não cadastre no projeto (o app fixa o fuso no código). |
   | `BLOB_READ_WRITE_TOKEN` | **Obrigatório para upload.** Não é criado sozinho em conexões novas (que usam OIDC); veja o passo a passo abaixo. `handleUpload` não aceita OIDC para emitir o token do cliente. |
   | `BLOB_STORE_ID`, `VERCEL_OIDC_TOKEN` | Injetados pela Vercel ao conectar o store. O OIDC é efêmero (~12 h); não copie para outro lugar. Servem para leitura, exclusão e URL assinada. |
   | `BLOB_WEBHOOK_PUBLIC_KEY` | Injetado pela Vercel; chave Ed25519 do callback de upload. Só é usada pelo fluxo presigned/OIDC. |

   Para habilitar o upload:

   1. No painel da Vercel, crie o store em **Storage → Blob → Create Store** com acesso **privado** e conecte-o ao projeto.
   2. Marque **Add a read-write token env var to this connection** ao criar a conexão — ou depois, em **Projects → ⋯ → Update Project Connection**. Sem esse passo só existem `BLOB_STORE_ID` e `BLOB_WEBHOOK_PUBLIC_KEY`. Pelo CLI: `vercel storage connect <store> --project <projeto> --add-rw-token`.
   3. Inclua o ambiente **Development** na conexão (o `vercel env pull` lê esse ambiente) e rode `vercel env pull .env.local`.
   4. Reinicie `pnpm dev`.

   Sem esse store/token, o clique em anexar falha com `Vercel Blob: No read-write token found...`; o `build` e os testes continuam passando porque não fazem chamada ao Blob.

3. Prepare o banco e o usuário inicial:

   ```bash
   pnpm prisma generate
   pnpm db:migrate
   pnpm db:seed
   ```

   Para popular a interface com dados de demonstração — usuários de papéis diferentes, eventos próximos/distantes/atrasados e pedidos em vários estados — rode `pnpm db:seed:demo` (o script lê o `.env` automaticamente). Ele é idempotente e não apaga dados existentes. Os usuários demo entram com `Demo@12345` sem troca obrigatória; o ADMIN continua com a senha do `.env` e troca obrigatória no primeiro login. Não use em produção.

4. Inicie a aplicação:

   ```bash
   pnpm dev
   ```

5. Acesse `/login` com `ADMIN_EMAIL`/`ADMIN_PASSWORD`. A troca de senha é obrigatória no primeiro login.

> O upload é registrado no banco por uma Server Action após o envio direto ao Blob. Por isso não é necessário túnel (ngrok) para desenvolver localmente.

## Scripts

| Script | Uso |
| --- | --- |
| `pnpm dev` | Servidor de desenvolvimento |
| `pnpm build` | Build de produção |
| `pnpm typecheck` | Checagem de tipos |
| `pnpm lint` | ESLint |
| `pnpm test` | Vitest nos services |
| `pnpm db:migrate` | Aplicar migrations |
| `pnpm db:seed` | Seed de ministérios e ADMIN |
| `pnpm db:seed:demo` | Seed demonstrativo (usuários, eventos, pedidos e templates) |
| `pnpm db:studio` | Prisma Studio |

## Rotas principais

| Rota | Finalidade |
| --- | --- |
| `/` | Redireciona para o dashboard |
| `/login` | Autenticação e troca de senha |
| `/dashboard` | Visão geral e alertas |
| `/solicitacoes` | Lista com busca e filtros |
| `/solicitacoes/nova` | Cadastro em seções (só o título é obrigatório) |
| `/solicitacoes/[id]` | Detalhes, edição, observações e histórico |
| `/eventos` | Programação da igreja |
| `/eventos/nova` | Cadastro de evento (ADMIN/EDITOR) |
| `/eventos/[id]` | Detalhes do evento e responsáveis por tipo de material |
| `/eventos/[id]/editar` | Edição do evento (ADMIN/EDITOR) |
| `/eventos/ministerios` | Cadastro e desativação de ministérios (ADMIN) |
| `/cronograma` | Calendário mensal, semana e lista |
| `/equipe` | Usuários, papéis e funções |
| `/equipe/novo` | Cadastro de pessoa (ADMIN) |
| `/equipe/[id]` | Edição de pessoa (ADMIN) |
| `/biblioteca` | Arquivos produzidos |
| `/templates` | Catálogo de modelos do Canva |
| `/templates/novo` | Cadastro de template (ADMIN/EDITOR) |
| `/templates/[id]/editar` | Edição de template (ADMIN/EDITOR) |

## Testes e qualidade

Antes de considerar qualquer tarefa concluída, executar:

```bash
pnpm lint && pnpm typecheck && pnpm test && pnpm build
```

As regras de prazo, alerta, numeração, validação, permissões e sugestões de templates são testadas com Vitest. Fluxos de interface são validados manualmente no início.

## Deploy

1. Criar projeto na Vercel e conectá-lo ao banco Neon.
2. Criar Blob store privado e conectá-lo ao projeto (incluindo os ambientes de Preview/Development).
3. Configurar as variáveis de ambiente da Vercel, incluindo `ADMIN_EMAIL`/`ADMIN_PASSWORD` para o seed inicial. **Não cadastre `TZ`**: a Vercel reserva esse nome e o app já fixa `America/Fortaleza` em `lib/dates.ts`. `BLOB_STORE_ID` e `VERCEL_OIDC_TOKEN` são injetadas automaticamente ao conectar o Blob store.
4. Banco de dados: se for o **mesmo Neon já usado no desenvolvimento**, migrations e dados (incluindo o ADMIN) já estão aplicados — pule esta etapa e apenas confirme com `pnpm prisma migrate status`. Em banco novo, rode `pnpm db:deploy` e depois `pnpm db:seed` (com `DATABASE_URL`, `DIRECT_URL` e `ADMIN_*` no shell ou no `.env`). Não rode `db:seed:demo` em produção.
5. Fazer smoke test de login, criação de solicitação, upload e download.

## Documentação

- [Plano de ações e acompanhamento](docs/PLANO_DE_ACAO.md)
- [Decisões arquiteturais](docs/DECISOES_ARQUITETURAIS.md)
- [Integrações futuras (somente planejamento)](docs/INTEGRACOES_FUTURAS.md)
- [Pendências técnicas (checklist)](docs/PENDENCIAS.md)
- [Reconstrução do dashboard (spec aplicada)](docs/DASHBOARD_REBUILD.md)
