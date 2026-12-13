# Plano de Ações — Central de Comunicação

Plano de implementação incremental. Cada tarefa é pequena, tem critério de aceite e deixa a aplicação funcional ao final.

## Como acompanhar

- Marque `- [ ]` → `- [x]` quando o critério de aceite for satisfeito.
- Atualize o **Mapa de progresso** e o **Registro de checkpoints** ao final de cada fase.
- Status possíveis: `Não iniciado`, `Em andamento`, `Concluído`, `Bloqueado`.
- Uma tarefa só é concluída quando `pnpm lint`, `pnpm typecheck`, `pnpm test` e `pnpm build` passam e a funcionalidade foi validada manualmente.

## Mapa de progresso

| Fase | Nome | Status | Última atualização |
| --- | --- | --- | --- |
| 0 | Documentação e decisões | Concluído | 2026-11-27 |
| 1 | Fundação (infra, banco, auth, shell) | Concluído | 2026-11-28 |
| 2 | Solicitações ponta a ponta | Concluído | 2026-11-29 |
| 3 | Arquivos e biblioteca | Concluído | 2026-11-29 |
| 4 | Eventos, ministérios e alertas | Concluído | 2026-11-29 |
| 5 | Cronograma e dashboard | Concluído | 2026-11-29 |
| 6 | Equipe | Concluído | 2026-11-29 |
| 7 | Finalização e deploy | Em andamento | 2026-11-29 |

## Fase 0 — Documentação e decisões

- [x] **F0.1** — Consolidar decisões da entrevista em `docs/DECISOES_ARQUITETURAIS.md`.
- [x] **F0.2** — Criar `README.md` com visão geral, setup e links.
- [x] **F0.3** — Criar este plano com tarefas, critérios e acompanhamento.

**Checkpoint:** documentação revisada e alinhada com as decisões.

---

## Fase 1 — Fundação

**Objetivo:** projeto executável, banco migrado, login funcionando e navegação estruturada.

- [x] **F1.1** — Inicializar Next.js App Router com TypeScript, Tailwind e shadcn/ui.
  - Critério: `pnpm dev` abre; botão do shadcn renderiza; ESLint e Vitest configurados.
  - Next.js 16.4.6, React 19.3, Tailwind 4.3, botão shadcn em `src/components/ui/button.tsx`, ESLint 9 e Vitest 3.
- [x] **F1.2** — Configurar Prisma com Neon (`DATABASE_URL`, `DIRECT_URL`) e migration inicial.
  - Critério: `pnpm prisma validate` e `pnpm prisma migrate dev` sem erros; `pnpm db:studio` abre.
  - `prisma validate` ok; `pnpm prisma migrate deploy` aplicou `20261128000000_foundation` no Neon em 2026-11-28. `pnpm db:studio` aberto em 2026-11-28.
- [x] **F1.3** — Criar schema completo: `User`, `Ministry`, `Event`, `Request`, `File`, `Activity`, `Sequence` e enums (`Role`, `UserFunction`, `MaterialType`, `RequestStatus`, `Priority`, `FileKind`, `ActivityAction`, `OriginChannel`).
  - Critério: relações e índices definidos; `code` único por ano; `dueDate` como date-only; `assigneeId` simples em `Request`.
  - Dependência: F1.2.
- [x] **F1.4** — Criar seed de ministérios e do ADMIN a partir de `ADMIN_EMAIL`/`ADMIN_PASSWORD`, com `mustChangePassword=true`.
  - Critério: `pnpm db:seed` é idempotente e cria o administrador sem segredo no código.
  - Dependência: F1.3. Seed executado no Neon em 2026-11-28: 9 ministérios e ADMIN criados, sem segredo no código. Seed preserva a senha de um ADMIN já existente.
- [x] **F1.5** — Implementar Auth.js (Credentials + JWT), middleware de proteção, papéis na sessão e troca obrigatória de senha.
  - Critério: `/login` funciona; rotas privadas redirecionam; primeiro login exige nova senha; logout funciona.
  - Dependência: F1.4. Auth.js v5 + Credentials + JWT e `proxy.ts` validados contra o Neon: `/login` 200, `/dashboard` sem sessão 307 → `/login`, login com a senha inicial 302 → `/dashboard`, troca obrigatória registrada em `Activity` (`PASSWORD_CHANGE`, 2026-11-28 04:44Z). `AUTH_TRUST_HOST=true` é obrigatório. Logout validado no navegador (`signOutAction`).
- [x] **F1.6** — Criar shell autenticado: sidebar desktop, drawer mobile, topbar com usuário, estados de loading/erro e rotas-placeholder dos módulos.
  - Critério: navegação completa em desktop e celular.
  - Dependência: F1.5. Seis rotas-placeholder criadas. Altura da sidebar/main corrigida para `min-h-dvh` e conferida em desktop (887 px de altura num viewport de 887 px). Drawer, navegação e alvos de toque no celular aprovados pela pessoa em 2026-11-28.
- [x] **F1.7** — Criar `.env.example`, scripts do `package.json` e CI mínimo (lint + typecheck + test + build).
  - Critério: README reproduz o setup do zero.

**Checkpoint F1:** `pnpm lint && pnpm typecheck && pnpm test && pnpm build` — **passaram em 2026-11-28** (10 testes). Migration e seed aplicados no Neon; login, redirecionamento, troca de senha e logout validados no navegador com usuário temporário (removido depois). Altura do shell conferida em desktop. Erro de validação `instant` na rota `/` corrigido com `instant = false`; `/` responde 307 → `/login` no dev, sem erro no console. Studio aberto e shell no celular aprovados pela pessoa em 2026-11-28.

---

## Fase 2 — Solicitações ponta a ponta

**Objetivo:** registrar e acompanhar demandas com código, prazo, prioridade, responsável e histórico.

- [x] **F2.1** — Schemas Zod e services de solicitação (`create`, `update`, `get`, `list`).
  - Critério: campos opcionais aceitos no cadastro; Vitest cobre validações e regras.
  - Dependência: F1.3. Schemas em `lib/schemas/requests.ts`, regras em `lib/services/requests.ts`.
- [x] **F2.2** — Numeração sequencial anual `SIM-YYYY-NNN` via tabela `Sequence` em transação.
  - Critério: códigos únicos e crescentes no ano; teste cobre chamadas concorrentes.
  - Dependência: F2.1. `allocateRequestSequence` usa `upsert` atômico e ano em `America/Fortaleza`.
- [x] **F2.3** — Server Actions de criação/atualização com autenticação, papel e registro no `Activity`.
  - Critério: `VIEWER` não muta; toda mudança relevante gera atividade.
  - Dependência: F2.1. `canMutateRequests` libera só `ADMIN`/`EDITOR`; `STATUS_CHANGE`, `ASSIGN` e `UPDATE` viram linhas distintas no histórico (D44).
- [x] **F2.4** — Formulário de cadastro em seções (origem, evento, produção, prazos), com título como único campo obrigatório e status inicial `RECEBIDO`.
  - Critério: salvar com dados incompletos funciona.
  - Dependência: F2.3. Cadastro validado com só o título: `SIM-2026-001`, padrões "Não informado", `OUTROS`, `MEDIA` e sem prazo.
- [x] **F2.5** — Página de detalhes com edição inline, observações internas, responsável único, prioridade, prazo e histórico.
  - Critério: alterar status gera entrada no histórico; prazo date-only respeita `America/Fortaleza`.
  - Dependência: F2.4. `/solicitacoes/[id]` com `notFound()`, histórico por ator/ação/diff e formulário remontado após salvar sem perder a confirmação.
- [x] **F2.6** — Lista com busca, filtros (status, prioridade, ministério, responsável, atrasados, intervalo de prazo) e badge de atraso.
  - Critério: regra de atraso aplicada no service, não no componente.
  - Dependência: F2.5. `listRequests()` calcula `overdue`; a lista só exibe o campo e honra os filtros da URL, inclusive `dueDateFrom`/`dueDateTo` usados pelo drill-down do cronograma (D54).
- [x] **F2.7** — Estados de tela cheia dos três fluxos de solicitação (erro, vazio e somente leitura), conforme os quadros aprovados no Pencil.
  - Critério: uma ação primária por estado, tokens existentes, sem botão de criar/editar para `VIEWER` e cadastro possível mesmo sem opções cadastradas.
  - Dependência: F2.6. Componente compartilhado `StateScreen`; `error.tsx` por rota usa `retry()` do Next 16; `hasRequestFormOptions()` e `isRequestOnlyTitle()` no service cobrem os estados sem opções e só com título.

**Checkpoint F2:** criar solicitação incompleta, complementar, atribuir responsável, trocar status e conferir histórico. Validado em 2026-11-29 no navegador: cadastro com título, edição com responsável/prioridade/prazo/status/observações, limpeza de responsável e prazo, badge/filtro de atraso e histórico com `CREATE`, `UPDATE`, `ASSIGN` e `STATUS_CHANGE`. Estados de tela cheia implementados em 2026-11-29 com `pnpm lint && pnpm typecheck && pnpm test && pnpm build` (28 testes) passando.

---

## Fase 3 — Arquivos e biblioteca

**Objetivo:** anexar insumos e materiais finalizados sem depender de filesystem local.

- [x] **F3.1** — Módulo `lib/storage.ts` isolando SDK do Blob (upload, leitura, URL assinada, remoção).
  - Critério: nenhum componente importa `@vercel/blob` diretamente.
- [x] **F3.2** — Rota `/api/files/upload` com `handleUpload`, checagem de sessão, tipos permitidos e limite de tamanho.
  - Critério: token só é gerado para `EDITOR`/`ADMIN`; rota não aceita anônimo.
  - Dependência: F3.1.
- [x] **F3.3** — Server Action `registerFile` gravando `File` (`kind`, `version=1`, `pathname`, `mimeType`, `size`) e `Activity`.
  - Critério: registro acontece após upload direto; funciona local sem ngrok.
  - Dependência: F3.2.
- [x] **F3.4** — Componente de upload com progresso, erro e retry na página da solicitação.
  - Critério: vídeo grande (>4,5 MB) sobe direto para o Blob.
  - Dependência: F3.3.
- [x] **F3.5** — Rota `/api/files/[id]/download` com checagem de papel e redirect para URL assinada de ~5 minutos.
  - Critério: URL expira; nenhuma URL privada aparece no frontend.
  - Dependência: F3.1.
- [x] **F3.6** — Biblioteca com filtros por tipo, ministério, evento e `kind`, com download e exclusão.
  - Critério: distingue anexo de material final.
  - Dependência: F3.5.

**Checkpoint F3:** upload de vídeo >4,5 MB, download em ambiente deployado e exclusão com limpeza no Blob. Implementado em 2026-11-29: `lib/storage.ts` concentra o SDK, upload direto com token só para `ADMIN`/`EDITOR`, `registerFile` por Server Action, download por URL assinada de ~5 min e biblioteca com filtros. `pnpm lint && pnpm typecheck && pnpm test && pnpm build` passaram (78 testes no total). O smoke test de upload/download em ambiente deployado fica para F7.

---

## Fase 4 — Eventos, ministérios e alertas

**Objetivo:** programação independente das solicitações e alertas úteis.

- [x] **F4.1** — CRUD de `Ministry` para `ADMIN` (nome, slug) mantendo o seed.
  - Critério: slug único; ministérios não aparecem em usuários nem em permissões.
  - Dependência: F1.3.
- [x] **F4.2** — CRUD de eventos com ministério responsável, data/horário/local canônicos, descrição e responsáveis em texto livre.
  - Critério: evento pode existir sem nenhuma solicitação.
  - Dependência: F4.1.
- [x] **F4.3** — Vínculo `Request.eventId` e exibição dos responsáveis do evento agrupados por `MaterialType`.
  - Critério: "Arte: João · Mídia/cobertura: Maria · Vídeo: Pedro" sai dos pedidos, sem campo duplicado no evento.
  - Dependência: F4.2, F2.5.
- [x] **F4.4** — Service de alertas: atrasados, próximos (7 dias), sem solicitação, em produção e sem responsável de comunicação.
  - Critério: prazo vencido e status finalizado não conta como atraso; "sem responsável" é diferente de "sem solicitação".
  - Dependência: F4.3.
- [x] **F4.5** — Testes unitários das regras de alerta com relógio controlado.
  - Critério: cobre fronteira de 7 dias, statuses finais e eventos sem pedidos.
  - Dependência: F4.4.

**Checkpoint F4:** criar evento sem pedido → alerta aparece; criar pedido de arte e de vídeo com responsáveis diferentes → evento mostra ambos agrupados. Implementado em 2026-11-29: CRUD de ministérios (desativação preserva seed) e eventos, responsáveis derivados dos pedidos agrupados por `MaterialType`, regras puras de alerta com relógio controlado (D48). `pnpm lint && pnpm typecheck && pnpm test && pnpm build` passaram. A conferência manual no navegador com eventos sem pedido e áreas distintas fica para F7.

---

## Fase 5 — Cronograma e dashboard

**Objetivo:** visualização temporal e visão geral da operação.

- [x] **F5.1** — Componentes de calendário mensal, agenda semanal e lista cronológica com `date-fns`.
  - Critério: sem biblioteca pesada de calendário; filtro por período funciona.
  - Dependência: F4.2.
- [x] **F5.2** — Página `/cronograma` com eventos, prazos das solicitações e destaque de conflitos.
  - Critério: alternar entre mês, semana e lista mantém os mesmos dados.
  - Dependência: F5.1, F4.4.
- [x] **F5.3** — Dashboard com métricas (pendentes, em produção, revisão, prontos, atrasados), eventos próximos, sem solicitação e atividades recentes.
  - Critério: números vêm dos services de alerta/atividade, não de cálculo na UI.
  - Dependência: F4.4, F2.6.
- [x] **F5.4** — Estados vazio, erro e carregamento em todas as listagens e no dashboard.
  - Critério: nenhuma tela em branco sem explicação.

**Checkpoint F5:** calendário e dashboard refletem os mesmos dados do banco; conferir alertas com datas próximas. Implementado em 2026-11-29: `/cronograma` com mês em grade editorial, semana em colunas e lista em linhas, âncora/filtro na URL; dashboard substitui o protótipo por `getDashboardData` (D50) e removeu `dashboard-sample-data.ts`. A aritmética date-only passou a ser UTC para não deslocar prazos em `America/Fortaleza` (D49), e o clique no dia do cronograma abre a lista de solicitações com o prazo daquele dia (D54). `pnpm lint && pnpm typecheck && pnpm test && pnpm build` passaram (78 testes). Conferência visual no navegador fica para F7.

---

## Fase 6 — Equipe

**Objetivo:** gerenciar usuários e funções sem criar o módulo de escalas ainda.

- [x] **F6.1** — CRUD de usuários para `ADMIN`: nome, e-mail, papel, `UserFunction[]`, ativação e senha temporária com `mustChangePassword`.
  - Critério: apenas `ADMIN` altera papéis; novo usuário é obrigado a trocar a senha.
  - Dependência: F1.5.
- [x] **F6.2** — Página `/equipe` com funções e carga de trabalho (solicitações ativas por responsável).
  - Critério: identifica sobrecarga sem módulo de escala.
  - Dependência: F6.1, F2.6.
- [x] **F6.3** — Registrar em `docs/DECISOES_ARQUITETURAIS.md` o esboço de `ScaleAssignment` (user + evento + função) para o futuro.
  - Critério: documentado, **sem código** de escala no MVP.

**Checkpoint F6:** criar usuário `EDITOR`, atribuir função, fazer login com senha temporária e trocá-la. Implementado em 2026-11-29: CRUD restrito a `ADMIN`, papel e `UserFunction[]` independentes, senha temporária com troca obrigatória, carga de trabalho derivada de pedidos ativos e estados de acesso (D51). Esboço de `ScaleAssignment` registrado em `docs/DECISOES_ARQUITETURAIS.md` sem código (F6.3). `pnpm lint && pnpm typecheck && pnpm test && pnpm build` passaram. O fluxo completo de login com senha temporária será conferido no navegador em F7.

---

## Fase 7 — Finalização e deploy

**Objetivo:** qualidade, documentação e publicação.

- [x] **F7.1** — Ajustes de responsividade, contraste, foco e navegação por teclado.
  - Critério: fluxos principais utilizáveis no celular.
  - Parcial em 2026-11-29: Lighthouse de `/templates` sem falhas (acessibilidade, boas práticas e SEO = 1); foco visível confirmado por Tab e alvos de 44 px no desktop; lista troca tabela por cards abaixo de `lg` e filtros empilham no celular. Falta a conferência visual no celular, que o navegador desta máquina não permite emular.
  - Atualizado em 2026-12-13: fluxos críticos validados no desktop em produção (login, solicitação, upload/download, evento, usuário); resta abrir o mesmo link no celular e ajustar o que quebrar.
  - Ajustes de celular em 2026-12-13, após teste no aparelho: campos nativos de data/hora deixaram de estourar o card (regra `@supports (-webkit-touch-callout: none)` em `globals.css` neutraliza a largura mínima do Safari do iOS sem afetar o calendário do Chrome/Android); no cartão de arquivos o contador e o botão ficam na mesma linha, com rótulo curto "Adicionar" abaixo de `sm`; no cronograma as visões viraram uma grade de 3 colunas e a navegação de data ganhou linha própria (setas nas pontas, "Hoje" no centro), com aviso de deslize no mês. Medição em Chromium a 320/360/390 px sem overflow horizontal.
  - Concluído em 2026-12-13: validado pela pessoa em **iPhone 15 com Safari** — dashboard, solicitações, detalhe, cronograma, eventos, equipe, biblioteca e templates. A grade do mês mantém rolagem horizontal no celular, aceita como limitação; a alternativa seria trocar o mês por uma agenda compacta abaixo de `sm`.
- [x] **F7.2** — Finalizar README, `.env.example` e decisões arquiteturais; documentar deploy e variáveis.
  - Critério: outra pessoa consegue subir o projeto seguindo só a documentação.
  - README atualizado com rotas, entidades, seed demo e deploy; D55–D57 registram o catálogo. `.env.example` já contém as variáveis de banco, Auth.js e Blob (D35/D46).
- [x] **F7.3** — Deploy na Vercel (Neon + Blob privado), migrations/seed e smoke test de login, solicitação, upload e download.
  - Critério: aplicação acessível e fluxo crítico validado em produção.
  - Dependência: F1–F6.
  - Concluído em 2026-12-13 em https://comunicacao-ten.vercel.app. Banco Neon reaproveitado do desenvolvimento (`migrate status` sem pendências, sem novo seed). Blob privado com `BLOB_READ_WRITE_TOKEN` adicionado à conexão OIDC nos três ambientes. Smoke test: login do ADMIN, solicitação `SIM-2026-919` com prazo 30/12/2026 (date-only correto), upload de PDF de 7.285.028 bytes (>4,5 MB) e download assinado, evento criado/editado no cronograma e usuário `VIEWER` criado e desativado. Logins demo desativados antes do teste; `AUTH_SECRET`, `AUTH_TRUST_HOST` e `DATABASE_URL` confirmados pela resposta `CredentialsSignin` (sem 500).
- [x] **F7.4** — Documentar, sem implementar, o plano de integrações futuras (WhatsApp, IA, Drive, Holyrics, webhooks).
  - Critério: pontos de extensão identificados em `Activity` e `lib/storage.ts`.
  - `docs/INTEGRACOES_FUTURAS.md` explica cada ponto de extensão sem adicionar código ao MVP.
- [x] **F7.5** — Catálogo de templates do Canva e atalho no detalhe da solicitação.
  - Critério: página `/templates` no menu com busca/filtros e link “Abrir no Canva”; ADMIN/EDITOR gerenciam e VIEWER só consulta; até três sugestões por `MaterialType` e palavras do título no detalhe do pedido, com “Ver todos”; confirmação acima do botão após salvar; link-only, sem thumbnails.
  - Dependência: F2.5, F3.5, F6.1. Decisões D55–D57.
  - Implementado em 2026-11-29: modelo `Template` + migration, schemas/services/actions, rotas `/templates`, formulário e atalho no detalhe; seed demo com nove modelos. `prisma generate`, `prisma validate`, `prisma migrate diff` e a bateria completa passaram (88 testes).
  - Validação manual no dev após `migrate deploy` + `db:seed:demo`: catálogo com 9 modelos e menu ao lado de Biblioteca; busca “culto” → 3 resultados; link “Ver todos” do detalhe abre `/templates?materialType=ARTE`; detalhe `SIM-2026-913` mostrou 2 sugestões ativas do mesmo tipo, cada uma com “Abrir no Canva”. Cadastro recusou `http://example.com/...` e aceitou `https://www.canva.com/...`; edição e desativação voltaram ao catálogo com confirmação acima de “Novo template”. O template temporário criado no teste foi removido junto de suas atividades. Permissão de `VIEWER` coberta por teste de service e checagem nas actions; sessão de navegador permaneceu como ADMIN.
  - Lighthouse apontou nome acessível sem o texto visível “Abrir no Canva”; `aria-label` dos links foi corrigido na lista e nas sugestões, e a auditoria passou sem falhas. Commit `1e4ce92` enviado em 2026-11-29; CI `46322996694` terminou em `success`.

**Checkpoint final:** `pnpm lint && pnpm typecheck && pnpm test && pnpm build` passaram em 2026-12-12 (101 testes); o smoke test em produção foi concluído em 2026-12-13 e a conferência no celular (iPhone 15/Safari) foi aprovada em 2026-12-13, fechando a F7.1. MVP publicado.

---

## Registro de checkpoints

| Fase | Data | Comando / validação | Resultado | Observações |
| --- | --- | --- | --- | --- |
| Design | 2026-11-27 | Guia de fundações + interações aplicados ao dashboard; `snapshot_layout` sem problemas nos 5 boards e nos 2 guias do Pencil | Concluído no Pencil; parcial no Paper | Foundations (1200×2200, 7 seções) e Interactions (1120×540) recriados nativamente no Pencil. Paper: default, empty e viewer prontos; faltam couldn't load e states sheet (limite semanal, reset em 7 dias). Boards do Pencil aprovados pela pessoa em 2026-11-28 |
| Design · login | 2026-11-28 | Três boards no Pencil (default, primeira senha e folha de estados); `snapshot_layout` sem problemas | Concluído | PNGs exportados em `%LOCALAPPDATA%\Temp\opencode\login-previews`; `comunicacao.pen` salvo pela pessoa; conferência visual do fluxo de senha aprovada em 2026-11-28 |
| Design · login → código | 2026-11-28 | `pnpm lint && pnpm typecheck && pnpm test && pnpm build`; `/login` servido no dev com cartão de 440 px centralizado, manchete de 30 px e `scrollHeight` igual ao viewport (887 px); `snapshot_layout` sem problemas nos 3 boards após o ajuste | Concluído | Cabeçalho, apresentação, cartão, alertas e progresso aplicados (D40). Só os eyebrows numerados do cartão foram removidos; selo, rodapé e rótulos restaurados, com os selos do cabeçalho sem numeração (D42). `design-sync.json` com os 78 tokens acordados. Etapa `?etapa=senha` usa o mesmo chrome e foi validada pela pessoa em 2026-11-28 |
| Design · dashboard → código | 2026-11-28 | `pnpm lint && pnpm typecheck && pnpm test && pnpm build` (10 testes); `next build` com `/dashboard` dinâmico via `await connection()`; `/dashboard` no dev sem erros de console, `scrollWidth = clientWidth` e `scrollHeight = clientHeight` (1936×887) | Concluído | Board padrão aplicado ao painel e ao chrome da sidebar; topbar mantida só no mobile (D43). Conferência visual do painel e do shell no celular aprovada pela pessoa em 2026-11-28. Dados de exemplo do board ficam em `dashboard-sample-data.ts` até a Fase 5; estados `empty`, `erro`, `viewer` e `states sheet` seguem no Pencil para implementação futura |
| Design · fases 3–6 | 2026-11-29 | 21 quadros criados no Pencil (`3.0`–`6.2`); `snapshot_layout({problemsOnly:true})` sem problemas em todos; `batch_design` com nomes explícitos e larguras fixas em cards com `fill_container` | Concluído no Pencil; aguardando conferência visual | Mesmo chrome das fases anteriores: sidebar 248 px, topbar só no mobile, tokens `$color-*`/`$font-*`, 14/16 px, alvos de 44 px, `StateScreen` nos estados de tela cheia. Cronograma em grade editorial e upload em bloco com abas no detalhe (D52). |
| F1 | 2026-11-28 | `pnpm lint && pnpm typecheck && pnpm test && pnpm build`; `prisma migrate deploy` + `db:seed` no Neon; `/login` 200, `/dashboard` 307 → `/login`, login 302 → `/dashboard`; `Activity` `PASSWORD_CHANGE`; logout no navegador; altura do shell medida; `/` 307 → `/login` no dev sem erro de validação | Concluído com ressalvas | `instant = false` na rota raiz (D39). Senha do ADMIN restaurada para `ADMIN_PASSWORD` com `mustChangePassword=true` via script pontual em 2026-11-28; fluxo `?etapa=senha` validado pela pessoa; o seed continua preservando senha existente (D36). Studio aberto e shell no celular aprovados pela pessoa em 2026-11-28. |
| F2 | 2026-11-29 | `pnpm lint && pnpm typecheck && pnpm test && pnpm build`; cadastro só com título → `SIM-2026-001`; edição com responsável, prioridade, prazo, status e observações; limpeza de responsável/prazo; filtros de status e atrasados; histórico no detalhe; sem erros de console nas rotas de solicitações | Concluído | 26 testes. Formulário em seções, lista responsiva, detalhe com `notFound()`/erro próprios. `instant = false` nas três rotas por causa de `connection()`/`new Date()`. Limpeza de campos opcionais na atualização registrada como D44. |
| F3 | 2026-11-29 | `pnpm lint && pnpm typecheck && pnpm test && pnpm build`; 10 testes de arquivos; upload/drawer revisados no Pencil | Concluído (smoke em produção pendente) | SDK isolado em `lib/storage.ts`; token restrito a `ADMIN`/`EDITOR`; registro por Server Action; download assinado de ~5 min; biblioteca com filtros. D46. |
| F4 | 2026-11-29 | `pnpm lint && pnpm typecheck && pnpm test && pnpm build`; 18 testes de eventos/alertas; `snapshot_layout` sem problemas nos 5 quadros | Concluído (validação manual pendente) | Ministérios desativados em vez de excluídos; responsáveis derivados dos pedidos por `MaterialType`; alertas puros com relógio controlado. D47/D48. |
| F5 | 2026-11-29 | `pnpm lint && pnpm typecheck && pnpm test && pnpm build`; 7 testes de cronograma e 5 de dashboard; 21 quadros sem problemas de layout | Concluído (conferência visual pendente) | Grade editorial mês/semana/lista; visão e âncora na URL; dashboard com números dos services. Aritmética UTC corrigida (D49) e protótipo removido (D50). |
| F6 | 2026-11-29 | `pnpm lint && pnpm typecheck && pnpm test && pnpm build`; 9 testes de usuários; 4 quadros no Pencil validados | Concluído (fluxo de senha pendente) | Somente `ADMIN` edita; funções não dão permissão; senha temporária e carga de trabalho no service; `ScaleAssignment` documentado sem código. D51. |
| Fase 7 · templates | 2026-11-29 | Nove quadros no Pencil (`7.0`–`7.3`), `snapshot_layout` sem problemas nos quadros inteiros e 9 PNGs exportados; `prisma generate`, `prisma validate`, `prisma migrate diff`, `migrate deploy` + `db:seed:demo` no Neon, `pnpm lint && pnpm typecheck && pnpm test && pnpm build` (88 testes), validação no navegador e Lighthouse sem falhas | Concluído no código, no banco de desenvolvimento e no Pencil; conferência visual pendente | Auto-crítica corrigiu o menu (Biblioteca permanece) e as ações da tabela (“Abrir no Canva” como botão). Catálogo, filtros, cadastro, edição, desativação, confirmação e sugestões validados no dev; seed demo com nove modelos. Lighthouse apontou e corrigiu `aria-label` dos links de Canva. PNGs em `%LOCALAPPDATA%\Temp\opencode\fase7-previews`; Ctrl+S no Pencil pendente da pessoa. D55–D57. |
| F7 | 2026-11-29 | Bateria completa passou (88 testes); build lista `/templates`, `/templates/novo` e `/templates/[id]/editar`; `migrate status` sem pendências; commits `2d164a1` e `1e4ce92` enviados; CI `46322996694` em `success` | Em andamento | Faltam deploy/smoke test em produção (usuário optou por commit/push apenas), conferência visual das fases 3-7 no celular e upload/download deployado. Offline e aviso de dados alterados seguem adiados por D53. |
| Dívidas técnicas — Rodada 3 | 2026-12-12 | `pnpm lint && pnpm typecheck && pnpm test && pnpm build`; 101 testes em 22 arquivos; build com as 23 rotas | Concluído | T09 (permissões puras + helper das actions), T10 (`server-only` + `services/credentials.ts` + `Role` do Prisma) e T13 (credenciais, troca de senha, schemas de arquivos e cronograma). D58–D60. |
| Dívidas técnicas — Rodada 4 | 2026-12-12 | `pnpm remove date-fns`; `pnpm lint && pnpm typecheck && pnpm test && pnpm build`; 101 testes; build sem `public/` | Concluído | T16–T21, T23 e T24: dependência e assets sem uso removidos, alias `@/hooks` fora, `pnpm-workspace.yaml` documentado, `.agents/`/`skills-lock.json` fora do Git e README com shadcn e design system corrigidos. D61. |
| F7 · deploy e smoke test | 2026-12-13 | Deploy Git na Vercel (Node 22, `pnpm build`) em https://comunicacao-ten.vercel.app; `migrate status` sem pendências; rotas sem sessão 307 → `/login`; `/api/files/upload` sem sessão 401; login inválido 302 `CredentialsSignin` (sem 500); smoke test com ADMIN: solicitação `SIM-2026-919`, prazo 30/12/2026, upload de PDF de 7,28 MB e download, evento criado/editado, usuário criado e desativado | Concluído | Banco Neon do desenvolvimento reaproveitado, sem novo seed; `BLOB_READ_WRITE_TOKEN` adicionado à conexão OIDC; logins demo (`ana.lima`, `rafael.souza`, `pedro.henrique`, `camila.nunes`) desativados antes do teste e confirmados bloqueados; arquivo de teste (passaporte) entrou na biblioteca privada e aguarda limpeza. D62. |
| F7 · responsividade mobile | 2026-12-13 | `pnpm lint && pnpm typecheck && pnpm test && pnpm build`; medição com Chromium headless a 320/360/390 px em `/solicitacoes`, detalhe, `/solicitacoes/nova`, `/eventos/[id]/editar` e `/cronograma` (sem `scrollWidth` extra, datas e botões dentro do card); conferência no aparelho em iPhone 15/Safari; usuário temporário de QA removido do Neon | Concluído | Correções no commit `2fa57f7` (deploy Ready): regra iOS para `input[type=date/time]`, botão "Adicionar" curto no mobile, contador+botão na mesma linha, controles do cronograma em duas linhas intencionais e aviso de deslize no mês. Grade do mês continua com rolagem horizontal (980 px), aceita como limitação do celular. |

## Riscos e mitigação

| Risco | Mitigação |
| --- | --- |
| Blob gratuito tem 1 GB/mês; vídeos podem estourar | Limite por arquivo, monitoramento de uso e política de retenção |
| Callback de upload não funciona em localhost | Registro do `File` via Server Action, sem depender de webhook |
| Credentials + JWT não revoga sessões na hora | Aceitável no MVP; papel é checado também nos services |
| Design visual definido no Pencil precisa chegar ao código sem perder tokens | Implementar com tokens CSS/shadcn, sem hex fixo nos componentes |
| Ferramenta de design atinge limite ou desconecta | Especificação persistida em `docs/DASHBOARD_REBUILD.md`; retomar sem redesenhar |
| Duplicação de responsáveis entre evento e pedido | Responsáveis do evento são derivados dos pedidos |

## Fora do escopo

WhatsApp, IA, Google Drive, Holyrics, automações externas, bot, escala avançada e qualquer recurso com custo obrigatório.
