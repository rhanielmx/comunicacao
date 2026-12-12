# Pendências técnicas — checklist

> Backlog de dívidas técnicas e inconsistências levantadas na análise de
> 2026-12-12. Não substitui o [plano de ação](PLANO_DE_ACAO.md), que cobre as
> fases do MVP: aqui ficam ajustes de organização, documentação e qualidade.
>
> **Como usar:** uma tarefa por commit; marcar `[x]` somente depois do critério
> de aceite e de `pnpm lint && pnpm typecheck && pnpm test && pnpm build`.
>
> **Rodada 1:** T01–T05 concluídos em 2026-12-12.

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

- [ ] **T07 · Unificar os componentes de erro** (M)
  - Existem 5 `*-error-state.tsx` quase idênticos (`requests`, `events`, `team`, `schedule`, `templates`) e 9 `error.tsx` que só repetem título/descrição/rota.
  - Aceite: um `components/ui/error-state.tsx` parametrizado; os 5 arquivos e os wrappers redundantes removidos; mensagens preservadas.

- [ ] **T08 · Compartilhar estilos de tabela e filtro** (M)
  - `headerClassName`, `cellClassName` e classes de input/filtro estão copiados em `request-list.tsx`, `team-list.tsx`, `event-list.tsx`, `template-list.tsx` e `library-view.tsx`.
  - Aceite: constantes/componentes únicos em `components/ui/` (ou `lib/ui.ts`), sem classes hex e com os tokens do `DESIGN.md`.

- [ ] **T09 · Centralizar permissões e o boilerplate das actions** (M)
  - `canMutateRequests/Events/Templates/Files` e `canManageUsers` vivem em services diferentes; os 6 arquivos de `app/actions/` repetem `authorize()`, `failure()` e o tipo de estado.
  - Aceite: `lib/services/permissions.ts` (regras puras + testes) e um helper de action reaproveitado; assinaturas públicas das actions inalteradas.

- [ ] **T10 · `server-only` e nomes de auth** (M)
  - Só `lib/storage.ts` usa `import "server-only"`; `src/auth.ts` (NextAuth) convive com `src/lib/services/auth.ts` (credenciais); `AuthenticatedUser` redeclara `role` em vez de usar `Role` do Prisma.
  - Aceite: `server-only` em `db.ts` e nos services com Prisma; service renomeado (ex.: `credentials.ts`); tipo `Role` reaproveitado.

- [ ] **T11 · Tirar `statusToneFor` do service de dados** (S)
  - `services/dashboard.ts` é importado por `schedule-view.tsx` só para uma função de apresentação.
  - Aceite: função em `lib/labels.ts`/`lib/presentation.ts`; `schedule-view` não importa mais `services/dashboard`.

- [ ] **T12 · Nomear o schema de download corretamente** (S)
  - `download/route.ts` valida `{ id }` com `deleteFileSchema`.
  - Aceite: `fileIdSchema` (ou equivalente) usado por download e delete.

- [ ] **T13 · Cobrir os pontos sem teste** (M)
  - Sem teste: `services/auth.ts`, `services/change-password.ts`, `services/files-rules.ts` (só indireto), `schemas/files.ts`, `schemas/schedule.ts`.
  - Aceite: regras de autenticação/troca de senha e validações cobertas; total sobe de 88 e a suíte segue sem banco.

- [ ] **T14 · Padronizar estados de tela** (M)
  - 19 páginas, mas 2 `loading.tsx`, 4 `not-found.tsx` e 9 `error.tsx`.
  - Aceite: `loading.tsx` nas rotas com fetch e `not-found.tsx` em todo `[id]`; padrão documentado no `DESIGN.md`.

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
