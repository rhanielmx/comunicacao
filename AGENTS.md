# Central de Comunicação — instruções do projeto

## Antes de qualquer alteração

Leia, nesta ordem:

1. `README.md` — visão geral, stack, setup e convenções.
2. `docs/PLANO_DE_ACAO.md` — fases, tarefas, critérios de aceite e progresso.
3. `docs/DECISOES_ARQUITETURAIS.md` — decisões já tomadas (D1–D62).

## Estado atual

Fases 1 a 7 publicadas e MVP em uso; a aplicação está em produção na Vercel (https://comunicacao-ten.vercel.app) com banco Neon e Blob privado, e o smoke test de login, solicitação, upload >4,5 MB, download, evento e usuário passou em 2026-12-13. A conferência no celular (iPhone 15/Safari) foi aprovada em 2026-12-13, fechando a F7.1. Dívidas técnicas e inconsistências ficam em `docs/PENDENCIAS.md`.

## Regras de trabalho

- Não reabra decisões já registradas sem pedido explícito do usuário.
- Interface em português (pt-BR); código, campos e enums em inglês.
- Separe camadas: interface → Server Actions → services (`lib/services/`) → Prisma. Regras de negócio e validação Zod ficam nos services, nunca nos componentes.
- Use tokens CSS/shadcn; não fixe cores hex nos componentes. O design visual será refinado depois no Pencil MCP.
- Fuso horário fixo `America/Fortaleza`; prazos são date-only.
- Um responsável por solicitação (`assigneeId`). Responsáveis do evento são derivados dos pedidos agrupados por `MaterialType` — não crie tabela de responsáveis no evento.
- `Ministry` nunca é vinculado a usuários nem usado para permissões.
- Nenhuma integração externa (WhatsApp, IA, Drive, Holyrics, automações) no MVP.
- Nunca exponha segredos no frontend; credenciais apenas em variáveis de ambiente.

## Acompanhamento

Ao concluir cada tarefa/fase:

- Marque o checkbox correspondente em `docs/PLANO_DE_ACAO.md`.
- Marque também o item em `docs/PENDENCIAS.md` quando a tarefa for de dívida técnica.
- Atualize o mapa de progresso e o registro de checkpoints com data, validação e resultado.
- Registre qualquer decisão arquitetural nova em `docs/DECISOES_ARQUITETURAIS.md`.

## Verificação obrigatória

```bash
pnpm lint && pnpm typecheck && pnpm test && pnpm build
```

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
