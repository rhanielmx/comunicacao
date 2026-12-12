# DESIGN.md · Central de Comunicação

> Se este arquivo e o código divergirem, o código prevalece até a pessoa decidir. Note o conflito em Open questions.

**Design system source:** `src/app/globals.css`; os guias e quadros do Pencil (`comunicacao.pen`) espelham os tokens e o layout acordado. O último sincronismo está em `design-sync.json`.

## Product
Sistema web da 1ª Igreja Presbiteriana de Itapipoca para centralizar solicitações, eventos, produção de materiais, equipe e arquivos. Usado internamente pela equipe de comunicação, no desktop (sidebar) e no celular (drawer). **Trabalho único da tela principal:** acompanhar e criar solicitações — a home é um dashboard de pendências com acesso rápido ao cadastro.

## Audience and voice
Equipe pequena e interna da área de comunicação, com mais conhecimento de mídias sociais do que de programação. Evitar jargão técnico. Tom misto: saudação humana no topo (“Boa tarde, equipe.”) e rótulos enxutos na operação (“Nova solicitação”, “Atrasado”, “Sem responsável”). Português (Brasil); datas `27/11`, horários `19h30`, prazos date-only, fuso fixo `America/Fortaleza`.

## Mood
Words: **editorial, sóbrio, confiável**. Never like: dashboard SaaS genérico; site de igreja “clip art”; neon / alto impacto.

## Brand
Cores fornecidas pelo usuário: `#05321F` (verde profundo), `#146844` (verde secundário), `#CE9768` (acento quente), `#D9D9D9` (filetes), preto e branco. Usar como tokens — nunca fixar hex direto nos componentes.
Logo: **pendente** — o usuário vai localizar o arquivo; destino sugerido `public/brand/logo.svg` (ou `public/brand/logo.png` com fundo transparente). Até lá, monograma “1I” do artboard de teste fica **(assumido)**.
Fonte: **o ministério não tem fonte oficial**. Inter (corpo) e Inter Tight (manchetes/números) seguem como escolha de design **(assumida)**, conforme o teste no Paper.

## References
- Boletim / ordem de culto impressa — take: seções numeradas, filetes finos, papel claro; avoid: clip art, fotos stock, tipografia decorativa.
- The Economist (editorial) — take: manchete forte, colunas alinhadas, uma única cor de acento; avoid: densidade de revista, tom comercial, anúncios.
- Stripe Docs — take: espaço em branco, tabelas e rótulos enxutos, sem sombras; avoid: gradientes roxos e visual SaaS.

## Constraints
Web responsiva: sidebar no desktop, drawer no celular. WCAG AA e alvos de toque ≥ 44 px. Corpo 14 px no desktop e 16 px no mobile. Movimento mínimo: animação só para confirmação/erro. Tokens CSS/shadcn; ícones outline de um único conjunto. Fuso `America/Fortaleza`; prazos date-only. Sem integrações externas no MVP. **Tema claro é o padrão; tema escuro é permitido, mas não é prioridade** — os tokens devem deixar essa porta aberta sem exigir telas escuras agora.

## Estados de tela

Toda rota com busca de dados tem um fallback de carregamento; toda falha de renderização cai num `ErrorState`; todo `[id]` inexistente cai num `not-found`. O padrão é único para não inventar um estado por tela:

- **Carregando** — `src/app/(app)/loading.tsx` usa `LoadingState` (indicador + frase curta) e cobre as rotas internas. A biblioteca mantém um esqueleto próprio em `biblioteca/loading.tsx` por ter tabela e filtros.
- **Erro** — cada `error.tsx` chama `ErrorState` (`components/ui/error-state.tsx`): selo de erro, `retry()` do Next 16 e um link de volta. Título e descrição ficam na rota.
- **Não encontrado** — `not-found.tsx` no segmento `[id]` correspondente, mais um `src/app/not-found.tsx` para endereços desconhecidos, todos com `StateScreen` (`tone="danger"`) e uma única ação primária.

## Decisions log
- 2026-11-27 — Home focada em acompanhar/criar solicitações — alinhada ao MVP (Fase 2 do plano).
- 2026-11-27 — Voz mista (saudação humana, rótulos enxutos) — equipe interna, tarefas operacionais.
- 2026-11-27 — Mood editorial/sóbrio/confiável e três “nunca” — aprovados pelo usuário.
- 2026-11-27 — Equipe conhece mídias sociais, não programação — evitar jargão técnico nos rótulos.
- 2026-11-27 — Logo pendente em `public/brand/` — usuário ainda vai localizar o arquivo.
- 2026-11-27 — Ministério não tem fonte oficial — Inter/Inter Tight seguem como escolha de design assumida.
- 2026-11-27 — Tema escuro permitido, mas fora da prioridade — padrão claro no MVP.
- 2026-11-27 — AA + toque 44 px, corpo 14/16 px — leitura confortável no celular.
- 2026-11-27 — Movimento mínimo — foco na operação, não em decoração.
- 2026-11-27 — 78 tokens registrados no Paper, nomeados por papel — um valor muda em um só lugar e chega a todos os quadros.
- 2026-11-27 — Quadros `Guide · Foundations` e `Guide · Interactions` criados antes de qualquer componente — evita que cada tela invente seu próprio estado.
- 2026-11-27 — Sombras documentadas como valores, sem token — o Paper não tem tipo `shadow`; só aparecem em elementos flutuantes.
- 2026-11-27 — Dashboard reconstruído a partir dos dois guias: tokens por papel, 14/16 px, alvos de 44 px e cores só em alerta/atraso.
- 2026-11-27 — Item ativo da sidebar escura usa indicador `on-dark` em vez de `primary` — o verde primário sobre a própria sidebar teria contraste insuficiente.
- 2026-11-27 — Links usam `--color-focus`, sem criar token novo — o mesmo verde do anel de foco já cumpre o papel.
- 2026-11-27 — Reconstrução executada no Pencil (`comunicacao.pen`), não no Paper — limite semanal do Paper MCP interrompeu a sessão; a especificação foi preservada e aplicada sem redesenho.
- 2026-11-27 — Valores numéricos literais no Pencil — `batch_design` resolveu `$space-*` como `0`; os tokens seguem registrados como variáveis e continuam obrigatórios no código.
- 2026-11-27 — Ícones `lucide` nativos do Pencil — evita SVG com `currentColor` normalizado para preto no Paper; `clock` foi substituído por `clock-3`.
- 2026-11-27 — `Guide · Foundations` recriado nativamente no Pencil a partir de `DESIGN.md` e dos 78 tokens — não há ponte de export/import entre Paper e Pencil; o guia do Paper continua como origem.
- 2026-11-27 — `Guide · Interactions` recriado nativamente no Pencil com a matriz normal/hover/seleto/foco, as cinco regras de interação e o movimento — reconstruído a partir da folha de estados e da especificação, já que o Paper segue bloqueado pelo limite semanal.
- 2026-11-28 — 78 tokens transportados para `src/app/globals.css` (`--app-*`) na Fase 1; o botão shadcn e o shell usam só aliases semânticos, sem hex nos componentes.
- 2026-11-28 — Login desenhado no Pencil a partir de `Guide · Foundations`, `Guide · Interactions` e da folha de estados do dashboard: três boards desktop (`0.1 · Login · default`, `primeira senha`, `estados`). Cores por token, números literais (limitação do `batch_design`), alvos de 44 px e uma ação primária por tela. O estado "Entrando…" mantém o rótulo "Entrar", conforme a regra 3 do guia. Manchete e descrição usam `textAlign: center` para que o texto — e não só a caixa de 520 px — fique alinhado ao centro do cartão; ajuste aplicado aos dois quadros de login.
- 2026-11-28 — Login exportado dos quadros do Pencil para o código (`src/app/(auth)/login/page.tsx`, `sign-in-form.tsx`, `change-password-form.tsx`): cabeçalho editorial, apresentação centralizada, cartão de 440 px, acento quente, alertas e progresso de carregamento. O rótulo do botão permanece "Entrar" durante o envio, com "Entrando…" fora dele — conflito resolvido a favor do guia. `design-sync.json` registra os 78 tokens acordados entre `src/app/globals.css` e as variáveis do Pencil.
- 2026-11-28 — Corrigido o `cn` para reconhecer os tamanhos de texto como `font-size` (D41); o botão de login voltou a ter texto branco e peso 600, e os links ativos da sidebar recuperaram o contraste sobre o fundo escuro.
- 2026-11-28 — Removidos somente os eyebrows numerados do cartão (“01 · ACESSO” e “02 · SEGURANÇA”). Identidade da igreja, selo, rodapé, rótulos de campo e notas da folha de estados permanecem nos quadros e no código (D42).
- 2026-11-28 — Dashboard padrão aplicado ao código com o chrome do board: sidebar de 248 px, eyebrow “MENU”, indicador no item ativo, conteúdo com 48 px no desktop e sem topbar global nesse breakpoint. A topbar continua só no celular para preservar o drawer aprovado (D43).
- 2026-11-28 — Tabela de solicitações no mobile resolvida: as células viram linhas empilhadas dentro do mesmo cartão, mantendo código/título, responsável, prazo e status sem rolagem horizontal.
- 2026-11-28 — Conferência visual do painel e do shell no celular aprovada pela pessoa, incluindo a marca em duas linhas, o eyebrow “MENU” e o indicador do item ativo.
- 2026-11-29 — Fase 2 implementada sem novo quadro: lista, cadastro e detalhe reaproveitam o shell aprovado, os tokens de `globals.css` e o vocabulário visual do dashboard (eyebrow, cabeçalho, tabela, cartões no mobile e badges). Nenhuma cor hex foi adicionada.
- 2026-11-29 — Formulário de solicitações dividido em origem, evento/ministério, produção e prazos. Título é o único campo obrigatório; o status inicial aparece como texto fixo “Recebido (inicial)”. A confirmação de salvamento fica acima do botão, fora dele, seguindo o padrão de login.
- 2026-11-29 — Lista mantém a tabela no desktop e cartões empilhados no celular, sem rolagem horizontal. Atraso é comunicado por prazo em `danger-text` e badge “Atrasado”; a regra continua no service.
- 2026-11-29 — Fase 2 desenhada no Pencil (`comunicacao.pen`): 10 quadros — abertura “como ler”, lista/cadastro/detalhe em desktop e mobile e uma folha de estados por tela. Nenhuma direção visual nova: sidebar de 248 px, topbar no celular, tokens `$color-*`/`$font-*`, corpo 14/16 px e alvos de 44 px reaproveitados do dashboard. Dados de exemplo deliberadamente “sujos” (títulos longos, nomes extensos, status/prioridades misturados, atrasos, opcionais vazios).
- 2026-11-29 — Folhas de estados da Fase 2 cobrem apenas mudanças parciais da tela (filtro vazio, filtros ativos, limite de 200, erro/salvando/sucesso, edição aberta, campos vazios e diff longo). Estados de tela cheia (erro, vazio, somente leitura) ficaram de fora desta rodada, por decisão do usuário.
- 2026-11-29 — Estados de tela cheia desenhados em três quadros novos (`2.1/2.2/2.3 · ... · estados de tela cheia`), um por fluxo, com três telas completas empilhadas em cada um: erro, vazio e somente leitura. Seguem a Regra 6 do guia Web App (todo dado precisa de loading, vazio, erro, sucesso e permissão visíveis), com uma única ação primária por estado. A tela de cadastro usa Visitante no papel “Somente leitura” para deixar explícita a recusa; a de detalhe mantém o chrome e suprime o botão “Editar solicitação”. Nenhum token ou cor nova.
- 2026-11-29 — Os estados de tela cheia passaram para o código em `StateScreen` (`components/ui/state-screen.tsx`) e `RequestErrorState`: hero centralizado com selo de 64 px, manchete `text-headline`, descrição `text-body`, uma ação primária e link secundário. `error.tsx` por rota usa `retry()` do Next 16; a lista mostra badge/banner de somente leitura e o detalhe remove o painel de edição. O estado “sem opções” do cadastro ganhou `?continuar=1` para liberar o formulário com selects vazios; o pedido só com título usa `?editar=1` para abrir o formulário de complementação. `not-found.tsx` e o vazio filtrado da lista adotaram o mesmo componente.

- 2026-11-29 — Fases 3–6 desenhadas no Pencil (`comunicacao.pen`): 21 quadros (`3.0`–`6.2`) cobrindo arquivos no detalhe, biblioteca, eventos, alertas, ministérios, cronograma mês/semana/lista, dashboard com números reais e equipe. Nenhuma direção visual nova: sidebar de 248 px no desktop, topbar só no mobile, tokens `$color-*`/`$font-*`, corpo 14/16 px e alvos de 44 px. Cronograma em grade editorial (mês em filetes, semana em colunas, lista em linhas) e upload em bloco “Arquivos” com abas `ANEXO`/`FINAL` e progresso por item. Estados de tela cheia reaproveitam `StateScreen` (D52).
- 2026-11-29 — Fases 3–6 passaram para o código com o mesmo vocabulário dos quadros; o dashboard trocou os dados de exemplo por services, e o cronograma passou a usar aritmética date-only em UTC para preservar prazos em `America/Fortaleza` (D49/D50). Nenhuma cor hex foi adicionada aos componentes.
- 2026-11-29 — Fase 7 · templates desenhada no Pencil em nove quadros (`7.0`–`7.3`): abertura, catálogo desktop/mobile, estados de tela cheia, folha de estados, formulário e atalho no detalhe com estados. Catálogo é link-only (sem miniatura ou prévia), mantém **Biblioteca** no menu ao lado de **Templates**, usa rolagem simples e traz “Abrir no Canva” como botão de verdade na linha, com “Editar” como ação secundária. O atalho sugere até três modelos por `MaterialType` e palavras do título, com “Ver todos os templates”. Nenhum token ou cor nova; sidebar de 248 px, topbar só no mobile, corpo 14/16 px e alvos de 44 px reaproveitados.
- 2026-11-29 — Auto-crítica dos quadros `7.0`–`7.3`: corrigidos o menu (Biblioteca não foi substituída por Templates) e as ações da tabela (texto simples trocado por botão “Abrir no Canva” e link “Editar”). Os PNGs foram exportados para `%LOCALAPPDATA%\Temp\opencode\fase7-previews`; este modelo não consegue ler imagens, então a conferência visual final depende da pessoa.
- 2026-12-12 — Estados de tela unificados: `ErrorState` substitui os cinco `*-error-state` por rota, cada `error.tsx` fica só com título/descrição/link; `LoadingState` + `loading.tsx` no segmento `(app)` cobrem as rotas com fetch (a biblioteca mantém o esqueleto próprio); `src/app/not-found.tsx` cobre endereços desconhecidos e os `not-found.tsx` de `[id]` continuam por segmento. Classes de tabela e filtro saem para `lib/ui.ts`.

## Open questions
- Arquivo da logo: nome/caminho final.
- Paleta exata do tema escuro — definir quando ele virar prioridade.
- O monograma “1I” permanece até a logo chegar? (assumido).
- **Boards aprovados:** login e dashboard aprovados pela pessoa em 2026-11-28; PNGs exportados em `%LOCALAPPDATA%\Temp\opencode\login-previews` e `dashboard-previews`.
- **Paper parcial:** o limite semanal voltou a ser atingido com reset em 7 dias; faltam os estados `couldn't load` e `states sheet` no Paper. O plano está em `docs/DASHBOARD_REBUILD.md`.
- Banner offline: exibir quando não houver conexão, separado da falha de carregamento? **Adiado para F7 (D53)**; no MVP só existe `error.tsx` com `retry()`.
- Aviso “Atualizar” quando os dados mudarem enquanto a pessoa vê a tela: automático ou por ação? **Adiado para F7 (D53)**; sem polling ou refresh automático no MVP.
- **Fase 2 no Pencil:** rever os 13 quadros e salvar o arquivo no editor (Ctrl+S); PNGs em `%LOCALAPPDATA%\Temp\opencode\fase2-previews`. Os estados de tela cheia já têm quadros próprios e estão implementados; falta só a conferência visual no navegador com cada papel.
- **Fases 3–6 no Pencil:** salvar o arquivo no editor (Ctrl+S) e conferir visualmente os 21 quadros novos; `snapshot_layout` já passou sem problemas, mas este modelo não consegue ler as imagens exportadas. Conferência no navegador fica para F7.
- **Fase 7 no Pencil:** salvar `comunicacao.pen` (Ctrl+S) e conferir os nove quadros `7.0`–`7.3`; PNGs em `%LOCALAPPDATA%\Temp\opencode\fase7-previews`. `snapshot_layout` passou nos quadros inteiros; alertas pontuais em filhos aninhados dos cartões de sugestão são artefato de coordenadas do snapshot, não estouro confirmado.
