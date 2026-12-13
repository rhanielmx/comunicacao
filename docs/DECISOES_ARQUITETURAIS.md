# Decisões Arquiteturais

Registro das decisões tomadas na entrevista de planejamento. Serve como referência para implementação e para futuras revisões.

## Contexto e premissas

- Projeto greenfield para a equipe de comunicação da 1ª Igreja Presbiteriana de Itapipoca.
- Prioridades: simplicidade, baixo custo, manutenção fácil e possibilidade de expansão.
- Apostas tecnológicas: Next.js App Router, TypeScript, PostgreSQL/Neon, Prisma, Auth.js, Tailwind, shadcn/ui, Vercel.
- Nenhuma integração externa (WhatsApp, IA, Drive, Holyrics, automações) é necessária para o funcionamento básico.

## Decisões

### D1 — Identidade única
`User` é a única entidade de pessoa do sistema: serve para login, atribuição de responsáveis e futura escala. Evita duas tabelas de pessoas e sincronização entre elas.

### D2 — Permissões globais
Papéis `ADMIN`, `EDITOR` e `VIEWER`, sem escopo por ministério. Como apenas a equipe de comunicação acessa o sistema, ACL por ministério seria complexidade sem benefício.

### D3 — Autenticação
Auth.js com provider Credentials (e-mail/senha), senha hashed e sessão JWT. ADMIN inicial criado por seed com `ADMIN_EMAIL`/`ADMIN_PASSWORD` e `mustChangePassword=true`; o ADMIN cadastra os demais usuários. Google OAuth pode ser adicionado depois como outro provider sem alterar o modelo.

### D4 — Ministérios
`Ministry` é uma tabela com seed, referenciada por `Event` e `Request`. Ministérios representam origem/responsabilidade de programações e pedidos. **Nunca** são vinculados a `User` nem a permissões.

### D5 — Solicitante
O solicitante é texto livre (nome, contato e canal de origem) na própria solicitação. Ele normalmente é de outro ministério e não terá login. O campo de canal prepara a futura integração com WhatsApp.

### D6 — Evento como fonte canônica
Data, horário e local pertencem ao `Event`. `Request` referencia o evento com FK opcional e só usa campos próprios quando não há evento vinculado. Evita divergência entre cadastros e preserva eventos sem solicitação.

### D7 — Responsáveis (revisado)
Cada `Request` tem **um** `assigneeId` (pode ficar vazio no cadastro incompleto). Um evento pode ter vários pedidos — arte, cobertura de mídia, projeção, vídeo-resumo — cada um com seu responsável. A tela do evento **deriva** a lista "Arte: João · Mídia: Maria · Vídeo: Pedro" dos pedidos vinculados, agrupados por `MaterialType`.

- Decisão original: many-to-many de responsáveis sem hierarquia.
- Revisão: responsável único por pedido, sem tabela `EventResponsible`, sem duplicação de atribuição.
- Responsáveis de coordenação do evento, quando externos, ficam em texto livre.

### D8 — Tipos de material
`MaterialType`: `ARTE`, `APRESENTACAO`, `VIDEO`, `AVISO`, `FOTOGRAFIA`, `PROJECAO`, `COBERTURA_MIDIA`, `OUTROS`. O tipo também é a "área" exibida no evento, por isso projeção e cobertura foram incluídas.

### D9 — Sem entidade Tarefa
A solicitação é a unidade de trabalho. Prazo, status, prioridade e responsável ficam nela. Tarefas filhas ou independentes criariam duas fontes de pendência e duplicariam histórico.

### D10 — Código legível
`Request.code` no formato `SIM-YYYY-NNN`, gerado por contador transacional na tabela `Sequence`. Facilita citar pedidos em conversas e relatórios sem usar UUID.

### D11 — Status livre e histórico
Qualquer status pode ir para qualquer outro (`RECEBIDO`, `AGUARDANDO_INFORMACOES`, `PLANEJADO`, `EM_PRODUCAO`, `EM_REVISAO`, `AJUSTES_SOLICITADOS`, `PRONTO`, `PUBLICADO`, `CANCELADO`). Não há máquina de estados: a rotina da igreja é atípica e o enunciado pede flexibilidade. Toda mudança é registrada.

### D12 — Auditoria
Tabela `Activity` append-only com ator, ação, tipo/ID da entidade e `metadata` JSON com o diff. Alimenta o histórico da solicitação, o feed "atividades recentes" do dashboard e é o ponto de saída para webhooks futuros.

### D13 — Arquivos
`File` pertence à solicitação, com `kind` (`ANEXO`/`FINAL`), `pathname`, `mimeType`, `size` e `version=1` reservada para versionamento futuro. Sem interface de versões no MVP.

### D14 — Armazenamento
Vercel Blob com store **privado**. Free tier Hobby: 1 GB/mês de armazenamento, 10 mil operações simples, 2 mil avançadas e 10 GB de transferência; sem cobrança por excesso (o serviço é bloqueado até o mês seguinte).

### D15 — Fluxo de upload
O navegador envia o arquivo direto ao Blob (necessário para arquivos >4,5 MB, limite de request body das Functions). A rota de upload apenas autentica e gera o token; uma Server Action registra o `File` com os metadados retornados. Assim não dependemos do callback `onUploadCompleted`, que não funciona em localhost sem túnel.

### D16 — Download
Rota autenticada verifica o papel, gera URL assinada de curta duração (~5 min) escopada ao pathname e redireciona. O arquivo não passa pela Function e nenhuma URL privada é exposta no frontend.

### D17 — Regras de alerta
- Atrasado: `dueDate < hoje` **e** status não está em `PRONTO`, `PUBLICADO` ou `CANCELADO`.
- Próximo: evento nos próximos 7 dias.
- Sem solicitação: zero pedidos vinculados ao evento.
- Sem responsável de comunicação: nenhum pedido vinculado com responsável.

### D18 — Datas e fuso
Fuso fixo `America/Fortaleza` embutido no código (`APP_TIME_ZONE` em `lib/dates.ts`), não lido de `process.env.TZ`. Motivo: a Vercel reserva o nome `TZ` e rejeita o cadastro; como o Brasil não tem DST e o fuso é uma constante do produto, depender da env seria frágil. Horários de evento com timezone no banco; prazos como date-only. Alertas e calendário usam a mesma função de data em `lib/dates.ts`.

### D19 — Cronograma
Calendário mensal, agenda semanal e lista cronológica implementados com `date-fns` e componentes próprios. Sem biblioteca pesada de calendário, para manter a identidade visual da igreja.

### D20 — Camadas e validação
Interface → Server Actions → services (`lib/services/`) → Prisma. Zod valida entradas. API routes ficam restritas a Auth.js, upload, download e futuros webhooks. Regras de negócio não são duplicadas em componentes.

### D21 — Navegação e idioma
Sidebar no desktop e drawer no celular. Interface em pt-BR, código em inglês. Valores de enum em inglês com tradução na apresentação.

### D22 — Design visual
O layout visual será planejado no Pencil MCP. Até lá, a UI usa tokens CSS/shadcn e nenhuma cor é fixada diretamente nos componentes. Paleta de referência: `#05321F`, `#146844`, `#CE9768`, `#D9D9D9`, preto e branco.

### D23 — Testes
Vitest nos services de regra de negócio (prazo, alertas, numeração, validações). TypeScript e ESLint no CI. Testes E2E ficam para depois.

### D24 — Ordem de implementação
Fase 1: fundação + solicitações ponta a ponta. Depois arquivos, eventos/alertas, cronograma/dashboard, equipe e finalização. Ver `PLANO_DE_ACAO.md`.

### D25 — Valores de `UserFunction`
`COORDENACAO`, `ARTE`, `MIDIA`, `PROJECAO`, `VIDEO`. Função é descrição da equipe, não permissão — papéis continuam globais (D2).

### D26 — Valores de `ActivityAction`
`CREATE`, `UPDATE`, `STATUS_CHANGE`, `ASSIGN`, `UPLOAD`, `DELETE`, `LOGIN`, `PASSWORD_CHANGE`. A tabela permanece append-only; os services nunca fazem `update` nem `delete` em `Activity`.

### D27 — Prioridade e canal de origem
`Priority`: `BAIXA`, `MEDIA`, `ALTA`, `URGENTE`. `OriginChannel`: `WHATSAPP`, `EMAIL`, `TELEFONE`, `PRESENCIAL`, `OUTROS` — o canal já prepara a integração futura sem trazer WhatsApp ao MVP.

### D28 — Stack de autenticação e runtime
Auth.js v5 (`5.0.0-beta.32`) com Credentials + JWT; senha hashed com `bcryptjs` (12 rounds). Next.js 16 usa `proxy.ts` (novo nome de `middleware.ts`); a proteção de rotas e a troca de senha ficam lá, com verificação redundante no layout do app.

### D29 — Tokens no código
Tailwind 4 com os 78 tokens em `src/app/globals.css` (`--app-*`) e aliases no estilo shadcn (`--background`, `--primary`, `--ring`, etc.). Nenhum hex em componente; mobile sobrescreve só tamanhos/entrelinhamento de texto.

### D30 — Troca de senha
Ocorre na própria `/login`, via `?etapa=senha`, logo após o primeiro login. Não há rota `/trocar-senha`: o `proxy` redireciona qualquer rota privada enquanto `mustChangePassword=true`.

### D31 — Refino de D18 (datas)
Prazos `date-only` são formatados em UTC para não deslocar o dia em `America/Fortaleza` (UTC-3). Horários de evento usam `Intl` com `APP_TIME_ZONE`; `todayISODate` também usa o fuso fixo.

### D32 — Versão do Prisma e migration
Prisma/client fixados em `6.19.3` (estável) em vez do RC `8.0.0`. O schema foi validado e o SQL da migration gerado com `prisma migrate diff --from-empty`; a aplicação em banco real fica para quando houver Neon ou Postgres local.

### D33 — Ministérios do seed
Lista fornecida pela igreja: UMP, UPA, Ministério Infantil, SAF, UPH, Adorar-Te, Junta Diaconal, APPeG e Recepção. Slugs correspondentes: `ump`, `upa`, `ministerio-infantil`, `saf`, `uph`, `adorar-te`, `junta-diaconal`, `appeg`, `recepcao`. A lista é ajustável por `slug` sem alterar código de permissão.

### D34 — Atualização do JWT após troca de senha
`changePasswordAction` chama `unstable_update({ user: { mustChangePassword: false } })` e o callback `jwt` trata `trigger === "update"`. Sem isso, o token antigo manteria `mustChangePassword=true` e o `proxy` prenderia a pessoa em `/login?etapa=senha` depois da troca.

### D35 — `AUTH_TRUST_HOST`
Obrigatório `true` em `.env` também em desenvolvimento local. Sem ele, Auth.js v5 responde 500 em `/api/auth/csrf` e o login falha com `error=Configuration`. O valor está no `.env.example` e não é segredo.

### D36 — Senha do ADMIN no seed
`ADMIN_PASSWORD` é usado somente quando o ADMIN ainda não existe. Seed idempotente preserva a senha já definida (inclusive após a troca obrigatória), registra mudanças de papel e não reverte `mustChangePassword`.

### D37 — Altura do shell
O contêiner do shell usa `min-h-dvh`, não `min-h-full`: `min-height` percentual não resolve contra um pai com altura `auto`, o que fazia sidebar e área de conteúdo ocuparem só a altura do conteúdo. Medido em desktop: 887 px de sidebar num viewport de 887 px.

### D38 — Renderização dinâmica de `/login`
`/login` chama `await connection()` de `next/server` antes de `auth()`. O Auth.js gera valores aleatórios (CSRF) e, com Cache Components ligado, isso disparava `crypto.getRandomValues()` em prerender. `instant = false` sozinho não bastava no dev.

### D39 — Validação `instant` na rota raiz
O `page.tsx` de `/` exporta `instant = false`: a rota apenas redireciona para `/dashboard` e não tem shell estático para validar. Sem o opt-out, o validation do Next.js 16 renderizava o segmento, recebia o `NEXT_REDIRECT` e exibia `Could not validate instant`. A mesma saída já era usada no layout do app e em `/login`. `/` continua respondendo 307 → `/login` pelo `proxy` quando não há sessão.

### D40 — Login conforme os quadros do Pencil
A tela de login passou a seguir os três boards aprovados: cabeçalho com monograma e filete, apresentação centralizada, cartão de 440 px com acento quente e rodapé editorial. A hierarquia tipográfica usa `text-headline` (30 px) na manchete, `text-subtitle` (16 px) na descrição e `text-small` (13 px) em rótulos; cores continuam só por tokens. Durante o envio o botão mantém o rótulo "Entrar" e a legenda "Entrando…" fica fora dele, com barra de progresso — decisão a favor do guia `Guide · Interactions`, resolvendo a divergência antiga. Erros de credencial e senha usam `danger-bg`/`danger-text`; sessão expirada usa `warn-bg`/`warn-text`, como na folha de estados. `design-sync.json` registra os 78 tokens acordados entre CSS e Pencil; `DESIGN.md` passa a indicar `src/app/globals.css` como fonte do sistema.

### D41 — `cn` conhece os tamanhos de texto locais
O `cn` usa `extendTailwindMerge` para registrar `text-caption`, `text-small`, `text-body`, `text-subtitle`, `text-title` e `text-headline` no grupo `font-size`. Sem isso, o `tailwind-merge` tratava `text-body` como cor e removia `text-on-dark` do botão — o rótulo ficava escuro sobre o fundo primário. A correção também preserva `text-on-dark`/`text-on-dark-muted` nos links ativos da sidebar. O botão de login usa `font-semibold`, conforme o quadro: 14 px, 600, branco, 44 px de altura e raio de 6 px.

### D42 — Eyebrows removidos só do cartão de login
A remoção ampla de rótulos pequenos foi desfeita. Voltaram a constar nos três boards e no código: o eyebrow “PRIMEIRA IGREJA PRESBITERIANA DE ITAPIPOCA”, os selos “ACESSO INTERNO” / “TROCA DE SENHA”, o rodapé “USO INTERNO · EQUIPE DE COMUNICAÇÃO”, os rótulos de campo e as notas da folha de estados. A única exclusão mantida é a dos eyebrows numerados dentro do cartão (“01 · ACESSO” e “02 · SEGURANÇA”): eles não identificam o projeto e só repetiam o título. `snapshot_layout` dos três boards voltou a `No layout problems`.

### D43 — Visual do dashboard e chrome do board
O board `1.1 · Dashboard · default` aprovado no Pencil foi aplicado ao código: sidebar de 248 px com marca em duas linhas, eyebrow “MENU”, indicador de 2 px no item ativo e bloco do usuário; conteúdo com padding de 48 px no desktop e sem topbar global nesse breakpoint. A topbar permanece **só no celular** para manter o acesso ao drawer aprovado na Fase 1. A ordem da navegação segue o board (Painel, Solicitações, Cronograma, Eventos, Equipe, Biblioteca). O painel usa os dados de exemplo do board em `src/components/dashboard/dashboard-sample-data.ts`: é um protótipo visual, sem services, que a Fase 5 substituirá por dados reais. A saudação e a data usam `Intl` com `America/Fortaleza`; como `new Date()` não é permitido em prerender com Cache Components (mesmo com `instant = false`), `/dashboard` chama `await connection()` antes de renderizar. Nenhuma cor hex foi introduzida nos componentes.

### D44 — Limpeza e remontagem no formulário de solicitações
No **cadastro**, um campo opcional vazio (`""`) continua significando valor ausente e recebe o padrão do domínio. Na **atualização**, `""` significa limpar: o service grava `null`, usa `disconnect` em `ministry`/`event`/`assignee` e restaura os padrões de `requesterName`, `originChannel`, `materialType` e `priority`. Campo ausente segue sem efeito, e `status` vazio mantém o status atual. O preprocess é idempotente para que o `null` sobreviva à validação feita duas vezes (action e service). Como os campos do formulário são `defaultValue` (uncontrolled), o `<form>` é remontado quando `values` muda após a revalidação; o `useActionState` fica no componente pai e preserva a mensagem “Alterações salvas.”

### D45 — Estados de tela cheia compartilhados
Os nove estados desenhados no Pencil (erro, vazio e somente leitura para lista, cadastro e detalhe) usam um único `StateScreen` em `components/ui/state-screen.tsx`: selo com ícone, manchete, descrição, no máximo uma ação primária e um link secundário. Tons vêm só de `danger-bg`/`danger-text`, `tint-selected`/`focus` e `warn-bg`/`warn-text`. Cada rota de solicitação tem `error.tsx` próprio que usa `retry()` do Next 16 (não `reset`) para refetch do segmento; `not-found.tsx` usa o mesmo componente. O acesso `VIEWER` troca o botão de criar por um badge “Somente leitura”, mostra `ReadOnlyBanner` no topo e suprime “Editar solicitação” no detalhe. Quando não há ministérios, eventos nem responsáveis, `/solicitacoes/nova?continuar=1` libera o formulário com os selects vazios; a checagem `hasRequestFormOptions()` fica no service e é coberta por teste. O pedido registrado só com título é reconhecido por `isRequestOnlyTitle()` (todos os opcionais com o padrão de criação) e abre o estado “Completar solicitação”; `?editar=1` abre o formulário já expandido no detalhe. Nenhum token ou cor nova.

### D46 — Storage e upload (Fase 3)
`src/lib/storage.ts` é o único módulo que importa `@vercel/blob`: token de cliente, `head`, `list`, `del` e URL assinada GET de ~5 minutos. Pré-requisito de runtime: existe um store do Vercel Blob e `BLOB_READ_WRITE_TOKEN` está definido; `handleUpload` usa esse token (não OIDC) para derivar o token do cliente. O navegador envia o arquivo direto ao Blob; a rota `/api/files/upload` só autentica e emite token para `ADMIN`/`EDITOR`, validando mime e limite de 100 MB. `registerFile` roda depois do upload como Server Action e grava `File` (`kind`, `version=1`, `pathname`, `mimeType`, `size`) mais `Activity UPLOAD`. `/api/files/[id]/download` autentica e redireciona para a URL assinada: nenhuma URL privada é renderizada no frontend. Pathname é sempre escopado por solicitação/tipo/arquivo.

### D47 — Eventos e ministérios (Fase 4)
`Event` continua a fonte canônica de data/horário/local; `startsAt` é derivado de `date + HH:mm` com o offset de `America/Fortaleza`, sem gravar horário fora do campo canônico. Ministério é excluído por desativação (`active=false`) com `Activity DELETE`, preservando seed, vínculos e histórico; slug é gerado do nome e checado quanto à unicidade. Responsáveis do evento são **sempre derivados** dos pedidos vinculados, agrupados por `MaterialType` — não existe campo de responsável no evento. Papéis são validados também nos services (`ADMIN`/`EDITOR` para eventos, `ADMIN` para ministérios).

### D48 — Alertas (Fase 4)
Regras puras em `lib/services/alerts.ts`: janela de próximos inclusiva (hoje até +7 dias em `America/Fortaleza`), atraso reusa `isRequestOverdue`, e `NO_REQUEST` e `NO_OWNER` são mutuamente exclusivos. `IN_PRODUCTION` é por pedido. O mesmo `AlertSnapshot` alimenta o filtro da lista de eventos e o resumo do dashboard; a interface nunca recomputa as regras.

### D49 — Cronograma em UTC (refino de D19)
D19 permanece quanto à grade editorial e à ausência de biblioteca pesada, mas a aritmética de datas date-only usa UTC meia-noite com helpers próprios (`utcDate`, `addUtcDays`, `startOfUtcMonth`, `weekStart`), não `startOfMonth`/`startOfWeek` do date-fns: em `America/Fortaleza` (UTC-3) essas funções locais deslocavam um dia e deixavam fora da grade os prazos da fronteira. A formatação continua centralizada em `lib/dates.ts`. A visão (`month`/`week`/`list`) e a âncora vivem na URL, sem rotas paralelas.

### D50 — Dashboard com dados reais (Fase 5)
`getDashboardData` agrega `groupBy` de status, `getAlerts`, eventos da janela e últimas atividades; métricas, próximos prazos e responsáveis derivados dos pedidos são calculados no service. `dashboard-sample-data.ts` foi removido. `/dashboard` mantém `await connection()` porque saudação e janela de alertas dependem da data atual.

### D51 — Equipe (Fase 6)
`canManageUsers` só retorna `true` para `ADMIN`, com checagem repetida nas actions, páginas e services. Papel global e `UserFunction[]` são campos independentes; funções nunca concedem permissão (D2/D25). Todo usuário criado recebe `mustChangePassword=true`; `updateUser` só rehasha a senha quando `temporaryPassword` é informado explicitamente. `passwordHash` nunca sai do service nem entra em `Activity`. Carga de trabalho vem de pedidos ativos agrupados por `assigneeId` (excluindo `PRONTO`/`PUBLICADO`/`CANCELADO`), com sobrecarga a partir de 5 pedidos.

### D52 — Quadros das fases 3–6
Os 21 quadros adicionados ao Pencil (`3.0`–`6.2`) reaproveitam o chrome aprovado: sidebar de 248 px no desktop, topbar só no mobile, tokens `$color-*`/`$font-*`, corpo 14/16 px, alvos de 44 px e `StateScreen` (D45) nos estados de tela cheia. Cronograma usa grade editorial (mês em filetes, semana em colunas, lista em linhas); upload aparece no detalhe da solicitação em bloco “Arquivos” com abas `ANEXO`/`FINAL` e progresso por item. Marca: monograma “1I” e tema claro até a logo definitiva chegar.

### D53 — Offline e dados alterados em segundo plano
O banner offline e o aviso “dados alterados enquanto a pessoa vê a tela” ficam adiados para a Fase 7. No MVP, falha de carregamento é tratada por `error.tsx` com `retry()` do Next 16; não há polling, refresh automático nem indicação de dados stale.

### D54 — Drill-down do cronograma para solicitações
O link do dia no cronograma usa `?dueDateFrom=YYYY-MM-DD&dueDateTo=YYYY-MM-DD`, e não um parâmetro `prazo` separado: a lista de solicitações passa a aceitar intervalo de prazo date-only em `listRequestsSchema` e combina `gte`/`lte` com o filtro de atrasados no mesmo `where` do Prisma. Assim o cronograma e a lista compartilham exatamente o mesmo domínio de datas (D19/D31/D49), sem uma segunda noção de prazo na URL.

### D55 — Catálogo de templates do Canva
`/templates` é um catálogo link-only: o sistema guarda nome, categoria, `MaterialType`, ministério opcional, URL do Canva e nota curta do que costuma mudar. Não há integração com a API do Canva, concessão de permissão, geração de arte nem miniatura/prévia na primeira versão. A lista usa rolagem simples (sem paginação) com busca por nome e filtros por categoria, tipo de material e ministério. O modelo `Template` tem `active` para desativação preservando histórico; `Ministry` continua fora de permissões (D4/D33). A URL é validada como `https://www.canva.com/...` ou `https://canva.com/...` e nunca é exposta como segredo — é apenas um link que o navegador abre.

### D56 — Sugestões de templates no detalhe da solicitação
O bloco “Templates sugeridos” aparece no detalhe do pedido com **no máximo três** modelos ativos. O critério é puramente determinístico: primeiro o mesmo `MaterialType` do pedido, depois correspondência de palavras do `title` com nome/categoria/nota do template; a ordem é estável por nome. Cada sugestão traz um botão “Abrir no Canva” e o link “Ver todos os templates →” leva ao catálogo com o tipo já filtrado. Sem sugestão, o bloco explica isso e oferece o mesmo link. A regra fica em `lib/services/templates.ts`, não no componente; nenhuma IA é consultada.

### D57 — Permissões e confirmação do catálogo
`ADMIN` e `EDITOR` cadastram, editam e desativam templates; `VIEWER` consulta e abre links, sem ações de escrita. A checagem é repetida nas Server Actions e nos services, seguindo D2/D51. Depois de salvar, a pessoa volta ao catálogo com confirmação **acima do botão**, fora dele, no mesmo padrão de login e solicitações (D40/D45). O estado vazio usa `StateScreen`; filtro vazio, erro, salvando e somente leitura seguem a folha de estados do Pencil. Nenhuma cor ou componente novo é introduzido.

### D58 - Permissões puras e helper das actions
As sete regras de papel (`canMutateRequests`, `canMutateEvents`, `canMutateMinistries`, `canMutateTemplates`, `canMutateFiles`, `canDownloadFiles`, `canManageUsers`) ficam em `lib/services/permissions.ts`, sem Prisma, e são a única fonte consultada por páginas, rotas de API, Server Actions e services. `lib/actions.ts` (com `server-only`) concentra o contrato das actions: `ActionState`, `authorize(can, mensagem)` que devolve `{ userId, role }` ou `{ error }`, `isDenied`, `validationError` e `readFormId`. As actions mantêm as assinaturas públicas e só declaram o próprio `failure()` para erros de domínio.

### D59 - Fronteira server-only e credenciais
`db.ts` e todo service que importa Prisma declaram `import "server-only"`, garantindo que um componente cliente não arraste o banco para o bundle. O serviço de autenticação passou a se chamar `services/credentials.ts` (só valida e-mail/senha) para não competir com `src/auth.ts`, que é a configuração do NextAuth. `AuthenticatedUser.role` usa o `Role` do Prisma em vez de repetir a união `ADMIN | EDITOR | VIEWER`. Como o Vitest não resolve os condition exports do `server-only`, `vitest.config.ts` aponta o marcador para o `empty.js` vendorizado pelo Next; a suíte continua sem banco.

### D60 - Testes de services com Prisma mockado
Os testes de `credentials.ts` e `change-password.ts` mockam `@/lib/db` e `./password` com `vi.mock`, verificando normalização de e-mail, recusas, transação de troca de senha e registro de `Activity` sem tocar no Neon. Regras puras e schemas seguem testados de forma direta. A suíte permanece sem banco e sem rede; qualquer teste que precise de banco fica para o smoke test de produção.

### D61 - Higiene do repositório
`date-fns` foi removido (datas usam `Intl`), `public/` ficou sem os SVGs/logo sem referência e a pasta `scripts/` vazia saiu. O alias `@/hooks` deixou de existir em `components.json`, já que não há hooks e o campo é opcional no schema do shadcn. `pnpm-workspace.yaml` permanece só para o `allowBuilds` do pnpm 11, não indica monorepo. `.agents/` e `skills-lock.json` são ferramentas do agente, não do produto: saíram do Git e entraram no `.gitignore`, continuando disponíveis no disco local. O README passa a tratar `globals.css` como fonte dos tokens e `design-sync.json` como espelho manual que pode divergir.

### D62 - Ambiente de produção
O deploy da Vercel (`rhanielmx/comunicacao`, branch `main`, Node 22) usa o **mesmo banco Neon do desenvolvimento**, sem branch separada e sem novo seed: o schema já estava migrado e o ADMIN existente foi reaproveitado. Isso é aceitável enquanto o produto tem um único ambiente real, mas qualquer dado de teste convive com o de produção — por isso os quatro logins demo do `seed-demo` foram desativados (`active = false`) antes do smoke test, mantendo eventos e pedidos fictícios como vitrine. As variáveis ficam só na Vercel: `DATABASE_URL`, `DIRECT_URL`, `AUTH_SECRET` (distinto do local), `AUTH_TRUST_HOST=true`, `BLOB_READ_WRITE_TOKEN`, `BLOB_STORE_ID` e `BLOB_WEBHOOK_PUBLIC_KEY`; `ADMIN_*` e `TZ` não são cadastrados (seed não roda e o fuso é constante no código). A conexão do Blob nasceu OIDC-only e recebeu o token estático via `vercel storage update comunicacao --add-rw-token`, porque `handleUpload` precisa dele para emitir o token de cliente; o fluxo presigned/OIDC fica registrado em `PENDENCIAS.md` como evolução.

## Extensões futuras previstas (sem código no MVP)

- **WhatsApp:** canal de origem já registrado; Activity como gatilho de notificações.
- **IA:** opcional, atuando sobre dados já estruturados; nunca no caminho crítico.
- **Google Drive:** `lib/storage.ts` concentra as operações de arquivos, permitindo trocar o backend sem mexer nos módulos.
- **Webhooks/automações:** eventos de domínio podem ser publicados a partir do `Activity`.
- **Holyrics:** separação entre `ANEXO` e `FINAL` organiza o que é destinado à projeção.
- **Escala (F6.3):** esboço de `ScaleAssignment(userId, eventId, function)` — um `User` (D1) por `Event` (D6) e `UserFunction` (D25), com unicidade por trio e auditoria em `Activity`. É distinta de `Request.assigneeId`, que responde pela **produção** do pedido, enquanto a escala responde pela **presença/ escala** no evento. Papel e ministério não entram nessa tabela: escala não concede permissão. Nenhuma tabela, migration ou código de escala no MVP.
