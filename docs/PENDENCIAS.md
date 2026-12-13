# Pendências técnicas — checklist

> Backlog de dívidas técnicas e inconsistências levantadas na análise de
> 2026-12-12. Não substitui o [plano de ação](PLANO_DE_ACAO.md), que cobre as
> fases do MVP: aqui ficam ajustes de organização, documentação e qualidade.
>
> **Como usar:** uma tarefa por commit; marcar `[x]` somente depois do critério
> de aceite e de `pnpm lint && pnpm typecheck && pnpm test && pnpm build`.
>
> **Rodada 1:** T01–T05 concluídos em 2026-12-12.
> **Rodada 2:** T07, T08, T11, T12 e T14 concluídos em 2026-12-12.
> **Rodada 3:** T09, T10 e T13 concluídos em 2026-12-12.

| Prioridade | Significado |
| --- | --- |
| **P0** | Evita erro, perda de trabalho ou documentação enganosa |
| **P1** | Duplicação ou fronteira de camada que já gera divergência |
| **P2** | Higiene: arquivos, dependências e consistência |

Tamanho: **S** ≤ 30 min · **M** ≤ 2 h · **G** > 2 h.

## Concluído

- [x] **Remover `docs/teste.md`** — arquivo de teste da integração com o T3 Code, sem relação com o produto. (S)
- [x] **`.gitattributes` + Git LFS** — `*.pen` via LFS, binários comuns e normalização de linha. (S)
- [x] **Renomear `comunicacao` → `comunicacao.pen`** — alinha com as 8 referências nos docs. (S)
- [x] **README: pré-requisito de LFS e `git lfs pull`** — clone sem LFS recebe apenas o ponteiro. (S)
- [x] **README: link para esta checklist** na seção Documentação. (S)

---

## P0 — risco imediato

- [x] **T01 · Commitar o design via LFS** (S) — concluído em 2026-12-12 (`5a2bc3e`).
  - O arquivo atual foi commitado como ponteiro LFS; `git lfs ls-files` lista `comunicacao.pen`.
  - Aceite: um clone limpo + `git lfs pull` abre o arquivo no Pencil.

- [x] **T02 · Corrigir estrutura e rotas no README** (S) — concluído em 2026-12-12.
  - A árvore agora parte de `src/`, sem `tests/`, `lib/auth.ts` ou `lib/services/activity.ts`, e a tabela cobre as 19 rotas (incluindo `/eventos/nova`, `/eventos/ministerios` e `/equipe/[id]`).

- [x] **T03 · Alinhar `AGENTS.md` com o registro de decisões** (S) — concluído em 2026-12-12.
  - Intervalo corrigido para D1–D57 e "Estado atual" atualizado (Fases 1–6 concluídas, Fase 7 em andamento), com ponteiro para esta checklist.

- [x] **T04 · `next-env.d.ts` e ordem do typecheck no CI** (M) — concluído em 2026-12-12 (`307bd56`).
  - `pnpm typecheck` agora roda `next typegen && tsc --noEmit`; `next-env.d.ts` continua ignorado, como recomenda a documentação do Next 16.
  - Validado removendo `next-env.d.ts` e `.next/types`: o comando regenera ambos e passa.

- [x] **T05 · Tirar o repositório da sincronização do OneDrive** (S) — concluído em 2026-12-12.
  - Projeto movido de `C:\Users\rhani\OneDrive\Documentos\Igreja\Comunicação` para `C:\Projetos\comunicacao`; `node_modules` foi recriado no novo caminho e `.next` regenerado.
  - Aceite: `pnpm lint && pnpm typecheck && pnpm test && pnpm build` passam fora do OneDrive, sem lock e sem enviar `.env`/`node_modules` para a nuvem.

- [ ] **T06 · Migrar o histórico do design para LFS (opcional)** (M)
  - O blob de 2 MB anterior ao LFS continua no histórico.
  - Requer `git lfs migrate import --include="*.pen"` e `git push --force`; só vale se o tamanho do clone incomodar.
  - Aceite: `git lfs migrate info` sem arquivos fora do LFS e clone menor; combinar com quem mais usa o remoto.

## P1 — duplicação e camadas

- [x] **T07 · Unificar os componentes de erro** (M) — concluído em 2026-12-12.
  - Criado `components/ui/error-state.tsx`; os 5 `*-error-state.tsx` foram removidos e os 9 `error.tsx` agora só passam título, descrição e link de volta. `retry()` do Next 16 preservado.

- [x] **T08 · Compartilhar estilos de tabela e filtro** (M) — concluído em 2026-12-12.
  - `lib/ui.ts` concentra `tableHeaderClassName`, `tableCellClassName`, `filterLabelClassName` e `filterInputClassName`; as 5 listas e a tabela do detalhe de evento importam de lá. Nenhuma classe hex.

- [x] **T09 · Centralizar permissões e o boilerplate das actions** (M) — concluído em 2026-12-12.
  - `lib/services/permissions.ts` passou a ser a fonte única das 7 regras puras (com `permissions.test.ts`); os services e as páginas importam de lá, e `files-rules.ts` foi removido.
  - `lib/actions.ts` (server-only) concentra `ActionState`, `authorize(can, mensagem)`, `isDenied`, `validationError` e `readFormId`; as 6 actions usam o helper e mantêm as assinaturas públicas.

- [x] **T10 · `server-only` e nomes de auth** (M) — concluído em 2026-12-12.
  - `import "server-only"` entrou em `db.ts` e nos 11 services que usam Prisma; o Vitest mapeia o marcador para o `empty.js` do Next, então a suíte segue rodando sem banco.
  - `services/auth.ts` virou `services/credentials.ts` (só credenciais), e `AuthenticatedUser` reutiliza `Role` do Prisma. `src/auth.ts` continua sendo a configuração do NextAuth.

- [x] **T11 · Tirar `statusToneFor` do service de dados** (S) — concluído em 2026-12-12.
  - `DashboardTone` e `statusToneFor` foram para `lib/presentation.ts`; `dashboard.ts` importa (e reexporta o tipo) e `schedule-view.tsx` não importa mais `services/dashboard`.

- [x] **T12 · Nomear o schema de download corretamente** (S) — concluído em 2026-12-12.
  - `deleteFileSchema`/`DeleteFileInput` viraram `fileIdSchema`/`FileIdInput`, usados por download, action e service.

- [x] **T13 · Cobrir os pontos sem teste** (M) — concluído em 2026-12-12.
  - Novos testes: `credentials.test.ts` (normalização de e-mail, usuário ausente/inativo, senha errada e projeção pública), `change-password.test.ts` (usuário inexistente, senha atual errada sem escrita, transação de hash + `PASSWORD_CHANGE`) e `schemas/schedule.test.ts` (visões, coerção da URL, repetição de parâmetro e faixas inválidas).
  - `schemas/files.ts` ganhou `files.test.ts` para o payload de upload e a sanitização de nome; a suíte passou de 84 para **101 testes** em 22 arquivos, sem banco.

- [x] **T14 · Padronizar estados de tela** (M) — concluído em 2026-12-12.
  - `components/ui/loading-state.tsx` + `app/(app)/loading.tsx` cobrem as rotas internas (a biblioteca mantém o esqueleto próprio); `app/not-found.tsx` cobre endereços desconhecidos e os 4 `not-found.tsx` de `[id]` seguem por segmento. Padrão documentado em `DESIGN.md`.

- [ ] **T15 · Dividir `services/events.ts` e `services/requests.ts`** (G)
  - 15,9 KB e 14,7 KB misturando queries, mutations, regras puras e formatação.
  - Aceite: módulos por responsabilidade (ex.: `events/queries.ts`, `events/mutations.ts`) sem mudança de comportamento e com testes verdes.

## P2 — higiene

- [ ] **T16 · Remover `date-fns`** (S) — dependência instalada e não importada em nenhum lugar; datas usam `Intl` em `lib/dates.ts`.
- [ ] **T17 · Limpar `public/`** (S) — `next.svg`, `vercel.svg`, `globe.svg`, `window.svg`, `file.svg` e `logo.png` sem referência no código.
- [ ] **T18 · Remover a pasta `scripts/` vazia** (S).
- [ ] **T19 · Resolver o alias `@/hooks`** (S) — `components.json` aponta para pasta inexistente; remover o alias ou criar `src/hooks`.
- [ ] **T20 · Esclarecer `pnpm-workspace.yaml`** (S) — arquivo sem `packages:` em repositório único; documentar que serve ao `allowBuilds` do pnpm 11 ou remover.
- [ ] **T21 · Decidir sobre `.agents/` e `skills-lock.json`** (M) — ~60 arquivos de skills do agente versionados no repositório do produto; manter com nota no README ou remover do Git.
- [x] **T22 · Ajustar `docs/DASHBOARD_REBUILD.md`** (S) — concluído em 2026-12-12: caminho absoluto trocado por referência relativa e documento linkado no README.
- [ ] **T23 · Corrigir a menção a shadcn/ui** (S) — o README anuncia shadcn/ui, mas só `Button` vem da lib; `state-screen.tsx` é caseiro.
- [ ] **T24 · Documentar o design system no README** (S) — dizer que `src/app/globals.css` é a fonte dos tokens e que `design-sync.json` é um espelho manual (pode divergir).

## Ordem sugerida

1. **Rodada 1 (P0 documentação/infra):** T02 → T03 → T04 → T01 → T05.
2. **Rodada 2 (P1 UI):** T07 → T08 → T11 → T12 → T14.
3. **Rodada 3 (P1 camadas/testes):** T09 → T10 → T13.
4. **Rodada 4 (P2 higiene):** T16 → T17 → T18 → T19 → T20 → T22 → T23 → T24 → T21.
5. **Opcional:** T15 (refatoração maior) e T06 (reescrita de histórico).

> T15 e T06 ficam por último de propósito: mexem em muito código/histórico e não
> desbloqueiam nenhuma outra tarefa.
