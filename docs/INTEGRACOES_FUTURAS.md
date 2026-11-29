# Integrações futuras — somente planejamento

Nenhuma integração externa faz parte do MVP. Este documento registra os pontos de extensão já previstos no código para que uma mudança futura não precise reestruturar o domínio. Não há código de WhatsApp, IA, Google Drive, Holyrics, automações ou webhooks nesta versão.

| Integração | Ponto de extensão existente | O que seria adicionado depois |
| --- | --- | --- |
| WhatsApp | `Request.originChannel` (`WHATSAPP`) e `Request.requesterName`/`requesterContact` em texto livre | Parser de mensagens criando `Request` pelo service; identificação de remetente sem criar outra entidade de pessoa (D1/D5). |
| IA | Dados estruturados em `Request`, `Event` e `Template`; regra de sugestão pura em `lib/services/templates.ts` (D56) | Classificação opcional de tipo/prioridade ou ranking semântico, sempre após a regra determinística e fora do caminho crítico. |
| Google Drive | `lib/storage.ts` concentra upload, leitura, exclusão e URL assinada (D46) | Novo adaptador de storage implementando as mesmas funções; services e componentes não importam SDK externo. |
| Holyrics | `File.kind` separa `ANEXO` de `FINAL` (D13) | Publicação do material final para projeção a partir de `kind=FINAL`, sem duplicar arquivos no banco. |
| Webhooks/automações | `Activity` é append-only com ator, ação, entidade e `metadata` JSON (D12) | Publicação de eventos de domínio a partir de `Activity`; filtro por `action`/`entityType` e reenvio controlado. |
| Escala | Esboço de `ScaleAssignment` em `docs/DECISOES_ARQUITETURAIS.md` (F6.3/D51) | Tabela com `userId`, `eventId` e `UserFunction`, distinta de `Request.assigneeId`; papel e ministério não entram na escala. |

## Limites do MVP

- `Template` é link-only: o sistema valida a URL do Canva e abre o link; não pede permissão, não edita arquivo, não gera miniatura e não consulta API do Canva (D55).
- `Ministry` nunca define permissão nem vínculo com `User` (D4).
- Fuso fixo `America/Fortaleza`; prazos continuam `date-only` (D18/D31).
- Nenhuma automação dispara mensagens, publicações ou alterações externas sem decisão explícita e autorização da equipe.
