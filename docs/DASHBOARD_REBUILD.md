# Reconstrução do dashboard — especificação aplicada

> Em 2026-11-28 o board padrão foi aplicado ao código (`src/components/dashboard/dashboard-view.tsx` e `src/components/shell/app-shell.tsx`) com dados de exemplo aprovados; os demais estados seguem pendentes de implementação (D43).
>
> Estado em 2026-11-27: **concluído no Pencil; parcial no Paper**. O Paper MCP atingiu o limite semanal duas vezes (a segunda com reset em 7 dias). Este arquivo registra o que foi aplicado em cada ferramenta e serve de referência para a implementação em código.

## Estado atual no Pencil

Arquivo `C:\Users\rhani\OneDrive\Documentos\Igreja\Comunicação\comunicacao.pen`, com as 78 variáveis registradas.

Boards 1440×900:

- `1.1 · Dashboard · default` — sidebar, cabeçalho, alerta, métricas, solicitações, eventos e atividade.
- `1.1 · Dashboard · empty first time`
- `1.1 · Dashboard · couldn't load`
- `1.1 · Dashboard · viewer`
- `1.1 · Dashboard · states sheet`
- `Guide · Foundations` — 1200×2200, recriado nativamente a partir de `DESIGN.md` e dos 78 tokens, com sete seções: cabeçalho, cores, tipografia, espaçamento, raios, larguras e movimento/interação.
- `Guide · Interactions` — 1120×540, recriado nativamente com matriz normal/hover/seleto/foco, cinco regras de interação e movimento.

Validação: `snapshot_layout` sem problemas nos cinco boards e nos dois guias. PNGs exportados para `%LOCALAPPDATA%\Temp\opencode\dashboard-previews`, incluindo `06-foundations.png` e `07-interactions.png`. A validação visual final depende da pessoa — este modelo não lê imagens.

## Estado atual no Paper

Arquivo `01M8DJW5ZJKXBR4EVAJT4Z0T4P`, página `p-1-0`.

- Artboard `1-0` (`1.1 · Dashboard · default`) reconstruído: sidebar, cabeçalho, alerta, métricas, tabela (colunas 274/140/120/150), eventos (cards de 100 px) e atividade.
- Ícones da sidebar corrigidos: `stroke:var(--color-on-dark)` / `var(--color-on-dark-muted)` em `style`; o Paper preserva a variável no atributo `stroke` (o `currentColor` era normalizado para preto).
- Artboard vazio `TEST svg` (`FY-0`) removido. Guias `59-0` e `5A-0` intactos.
- Duplicatas renomeadas: `KV-0` = `empty first time` (aplicado: alerta e linhas/eventos removidos, métricas zeradas, textos de estado vazio), `QF-0` = `couldn't load` (renomeado; **alterações de conteúdo não aplicadas**), `VZ-0` = `viewer` (aplicado: CTA `fill-2`, texto “Somente leitura”, links de ação removidos).
- `11J-0` ainda é uma cópia sem nome alterado — destino reservado para o `states sheet`.

**Bloqueio:** o Paper MCP voltou a atingir o limite semanal, com reset em 7 dias. Não insistir em chamadas até liberar. Ao retomar: aplicar em `QF-0` as alterações da especificação abaixo; renomear `11J-0` para `1.1 · Dashboard · states sheet` e montar os espécimes; validar com `get_screenshot` e chamar `finish_working_on_nodes`.

## Diferenças em relação ao Paper

- Cores, tipografia, pesos, tracking e leading usam variáveis do Pencil (`$color-*`, `$font-*`, `$text-*`, `$weight-*`).
- Números (espaçamento, raios, larguras) são literais: `batch_design` resolveu `$space-*` como `0` em `width`, então os valores dos tokens foram escritos diretamente (48, 24, 16, 12, 8, 4, 6, 248 etc.). No código, continuam sendo tokens CSS/shadcn.
- Ícones da sidebar usam `lucide` nativo do Pencil; `clock` não existe no conjunto e foi trocado por `clock-3`. Isso evita o problema do SVG com `currentColor` normalizado para preto no Paper.
- Coluna de status com 150 px e de solicitações com 274 px (somam 684 px com o padding de 8 px em cada lado); o badge “Aguardando informação” quebra em duas linhas.
- Cards de evento com 100 px de altura para acomodar o aviso sem corte.
- Guias do Paper (`59-0` e `5A-0`) permanecem intactos. Ambos os guias foram recriados nativamente no Pencil — não são importações do Paper; o conteúdo veio de `DESIGN.md`, da especificação e da folha de estados.

## Regras que o dashboard segue

- **Só tokens:** nenhuma cor literal; no Pencil, tamanhos numéricos literais são exceção técnica registrada acima.
- Tipografia desktop: `caption 12/16`, `small 13/18`, `body 14/20`, `subtitle 16/24`, `title 20/28`, `headline 30/36`. Corpo do app em 14 px; rótulos em 12 px.
- Alvos clicáveis com 44 px de altura (nav, CTA, links de seção).
- Cards/linhas seguem a matriz de interações: borda `var(--color-border)` no estado normal; `border-hover`, `tint-selected` e `tint-pressed` ficam para a `state sheet`.
- O acento quente (`warn`) aparece só em atraso/alerta/falta de responsável.
- Larguras: sidebar 248 (`--layout-sidebar`), conteúdo 1192 com padding 48 → área útil 1096; colunas 700 + 372 com gap 24.

## Blocos aplicados — registrados aqui para referência de implementação

### 1. Frame `Conteudo`

```html
<div layer-name="Conteudo" style="display:flex;flex-direction:column;gap:var(--space-6);width:1192px;height:900px;flex-shrink:0;background-color:var(--color-surface);padding:var(--space-12);box-sizing:border-box;overflow:hidden;"></div>
```

Os blocos abaixo foram inseridos como filhos deste frame, um por vez, com captura de tela após cada um.

### 2. Cabeçalho

```html
<div layer-name="Cabecalho" style="display:flex;flex-direction:row;align-items:center;justify-content:space-between;width:1096px;height:64px;flex-shrink:0;">
  <div style="display:flex;flex-direction:column;gap:var(--space-2);">
    <span style="font-family:var(--font-body);font-size:var(--text-caption);line-height:var(--leading-caption);font-weight:var(--weight-semibold);letter-spacing:var(--tracking-caption);color:var(--color-text-muted);">QUINTA-FEIRA, 27 DE NOVEMBRO</span>
    <span style="font-family:var(--font-display);font-size:var(--text-headline);line-height:var(--leading-headline);font-weight:var(--weight-bold);letter-spacing:var(--tracking-headline);color:var(--color-primary);">Boa tarde, equipe.</span>
  </div>
  <div style="display:flex;flex-direction:column;align-items:flex-end;gap:var(--space-2);">
    <span style="font-family:var(--font-body);font-size:var(--text-caption);line-height:var(--leading-caption);color:var(--color-text-muted);">Atualizado há 5 min</span>
    <div style="display:flex;flex-direction:row;align-items:center;gap:var(--space-2);height:44px;padding:0 var(--space-4);border-radius:var(--radius-md);background-color:var(--color-primary);">
      <span style="font-family:var(--font-body);font-size:var(--text-subtitle);line-height:var(--leading-subtitle);color:var(--color-on-dark);">+</span>
      <span style="font-family:var(--font-body);font-size:var(--text-small);line-height:var(--leading-small);font-weight:var(--weight-semibold);color:var(--color-on-dark);">Nova solicitação</span>
    </div>
  </div>
</div>
```

### 3. Alerta

```html
<div layer-name="Alerta" style="display:flex;flex-direction:row;align-items:center;justify-content:space-between;width:1096px;height:64px;flex-shrink:0;padding:var(--space-3) var(--space-4);border-left:3px solid var(--color-warn);border-radius:var(--radius-sm);background-color:var(--color-warn-bg);box-sizing:border-box;">
  <div style="display:flex;flex-direction:row;align-items:center;gap:var(--space-3);">
    <span style="font-family:var(--font-body);font-size:var(--text-small);line-height:var(--leading-small);font-weight:var(--weight-semibold);color:var(--color-text);">3 solicitações com prazo vencido</span>
    <div style="width:1px;height:18px;background-color:var(--color-divider);"></div>
    <span style="font-family:var(--font-body);font-size:var(--text-small);line-height:var(--leading-small);color:var(--color-text-muted);">2 eventos próximos sem solicitação</span>
  </div>
  <span style="display:flex;align-items:center;height:44px;font-family:var(--font-body);font-size:var(--text-small);line-height:var(--leading-small);font-weight:var(--weight-semibold);color:var(--color-focus);">Ver alertas →</span>
</div>
```

### 4. Métricas

```html
<div layer-name="Metricas" style="display:flex;flex-direction:row;align-items:center;width:1096px;height:88px;flex-shrink:0;border-top:1px solid var(--color-divider);border-bottom:1px solid var(--color-divider);box-sizing:border-box;">
  <!-- repete o bloco abaixo 5×; o último sem border-right -->
  <div style="display:flex;flex-direction:column;justify-content:center;gap:var(--space-1);flex:1;height:56px;padding-right:var(--space-6);border-right:1px solid var(--color-divider);box-sizing:border-box;">
    <span style="font-family:var(--font-display);font-size:var(--text-headline);line-height:var(--leading-headline);font-weight:var(--weight-bold);letter-spacing:var(--tracking-headline);color:var(--color-primary);">12</span>
    <span style="font-family:var(--font-body);font-size:var(--text-caption);line-height:var(--leading-caption);font-weight:var(--weight-semibold);letter-spacing:var(--tracking-caption);color:var(--color-text-muted);">PENDENTES</span>
  </div>
  <!-- valores/labels: 08 EM PRODUÇÃO · 04 EM REVISÃO · 23 PRONTOS · 03 ATRASADOS -->
  <!-- em Atrasados, preceder o label por <div style="width:6px;height:6px;border-radius:var(--radius-sm);background-color:var(--color-warn);"></div> -->
</div>
```

### 5. Coluna de solicitações (700 px)

```html
<div layer-name="Solicitacoes" style="display:flex;flex-direction:column;width:700px;flex-shrink:0;">
  <div style="display:flex;flex-direction:row;align-items:center;justify-content:space-between;width:700px;height:44px;flex-shrink:0;">
    <span style="font-family:var(--font-display);font-size:var(--text-title);line-height:var(--leading-title);font-weight:var(--weight-semibold);letter-spacing:var(--tracking-title);color:var(--color-primary);">Solicitações recentes</span>
    <span style="display:flex;align-items:center;height:44px;font-family:var(--font-body);font-size:var(--text-small);line-height:var(--leading-small);font-weight:var(--weight-semibold);color:var(--color-focus);">Ver todas (47) →</span>
  </div>
  <div style="display:flex;flex-direction:row;align-items:center;width:700px;height:34px;flex-shrink:0;padding:0 var(--space-2);border-bottom:1px solid var(--color-divider);box-sizing:border-box;">
    <span style="width:300px;flex-shrink:0;font-family:var(--font-body);font-size:var(--text-caption);line-height:var(--leading-caption);font-weight:var(--weight-semibold);letter-spacing:var(--tracking-caption);color:var(--color-text-muted);">SOLICITAÇÃO</span>
    <span style="width:150px;flex-shrink:0; ...">RESPONSÁVEL</span>
    <span style="width:120px;flex-shrink:0; ...">PRAZO</span>
    <span style="width:130px;flex-shrink:0; ...">STATUS</span>
  </div>
  <!-- 5 linhas de 64 px, border-bottom 1px divider, padding-inline space-2; slots 300/150/120/130 -->
  <!-- linha: coluna 1 com código caption + título small semibold; colunas 2/3 small; coluna 4 badge -->
  <div style="display:flex;flex-direction:row;align-items:center;justify-content:space-between;width:700px;height:44px;margin-top:auto;">
    <span style="font-family:var(--font-body);font-size:var(--text-caption);line-height:var(--leading-caption);color:var(--color-text-muted);">Mostrando 5 de 47 solicitações ativas</span>
    <span style="display:flex;align-items:center;height:44px;font-family:var(--font-body);font-size:var(--text-small);line-height:var(--leading-small);font-weight:var(--weight-semibold);color:var(--color-focus);">Ver todas →</span>
  </div>
</div>
```

Dados das 5 linhas (código / título / responsável / prazo / badge):

| Código | Título | Responsável | Prazo | Status |
| --- | --- | --- | --- | --- |
| SIM-2026-018 | Arte — Culto da Ceia | Marina Costa | 25 nov | Atrasado · `danger-bg`/`danger-text` |
| SIM-2026-021 | Vídeo-resumo — Conferência | João Ribeiro | 02 dez | Em produção · `success-bg`/`success-text` |
| SIM-2026-023 | Cobertura — Culto da Ceia | Ana Lima | 24 nov | Em revisão · `fill-1`/`text-muted` |
| SIM-2026-027 | Convite — aniversário da congregação | Maria Fernanda de Albuquerque Santos | Sem prazo | Aguardando informação · `warn-bg`/`warn-text` |
| SIM-2026-030 | Boletim — Culto dominical | Sem responsável | 06 dez | Pendente · `fill-2`/`text-muted` |

Badges: `padding:var(--space-1) var(--space-2); border-radius:var(--radius-sm); font-size:var(--text-caption); font-weight:var(--weight-semibold)`. Nomes longos usam `overflow:hidden; text-overflow:ellipsis; white-space:nowrap`.

### 6. Coluna de eventos e atividade (372 px)

```html
<div layer-name="EventosAtividade" style="display:flex;flex-direction:column;gap:var(--space-3);width:372px;flex-shrink:0;">
  <div style="display:flex;flex-direction:row;align-items:center;justify-content:space-between;width:372px;height:44px;">
    <span style="font-family:var(--font-display);font-size:var(--text-title);line-height:var(--leading-title);font-weight:var(--weight-semibold);letter-spacing:var(--tracking-title);color:var(--color-primary);">Próximos eventos</span>
    <span style="display:flex;align-items:center;height:44px;font-family:var(--font-body);font-size:var(--text-small);line-height:var(--leading-small);font-weight:var(--weight-semibold);color:var(--color-focus);">Ver cronograma →</span>
  </div>
  <!-- 3 cards: 100px, border 1px border, radius md, padding space-3, gap space-3 -->
  <!-- bloco de data: 46×74, bg fill-1, radius sm; dia headline/primary; mês caption/focus -->
  <!-- texto: título small semibold/primary; meta small/text-muted; nota sem responsável em warn-bg/warn-text -->
  <div style="display:flex;flex-direction:column;gap:var(--space-2);width:372px;margin-top:auto;padding-top:var(--space-3);border-top:1px solid var(--color-divider);">
    <span style="font-family:var(--font-body);font-size:var(--text-caption);line-height:var(--leading-caption);font-weight:var(--weight-semibold);letter-spacing:var(--tracking-caption);color:var(--color-text-muted);">ATIVIDADE RECENTE</span>
    <!-- 3 linhas de 24px: dot 6px (success/success/warn) + texto small/text + hora caption/text-muted -->
  </div>
</div>
```

Cards: `04 DEZ · Culto da Ceia · Presbiterianismo · 19h · Salão principal · Arte: Marina · Mídia: Ana`; `06 DEZ · Culto dominical · Louvor · 09h30 · Santuário · Sem responsável de comunicação`; `13 DEZ · Retiro de jovens · Jovens · 08h · Sítio da igreja · Sem solicitação`.

Atividade: `Marina atualizou SIM-2026-018 · há 12 min`; `João concluiu SIM-2026-021 · há 1 h`; `Ana criou SIM-2026-023 · há 3 h`.

### 7. Frame `Conteudo Principal`

Envolver as colunas 5 e 6 em:

```html
<div layer-name="ConteudoPrincipal" style="display:flex;flex-direction:row;gap:var(--space-6);width:1096px;height:520px;flex-shrink:0;"></div>
```

## Boards de estado aplicados

Criados por duplicação do default, alterando só o que muda:

1. `1.1 · Dashboard · empty first time` — métricas zeradas, sem alerta, lista com “Ainda não há solicitações” + CTA, eventos com “Nenhum evento próximo”.
2. `1.1 · Dashboard · couldn't load` — banner `danger-bg`/`danger-text` “Não foi possível carregar o painel.” + “Tentar novamente”; seções em skeleton `fill-1`/`fill-2` mantendo a geometria.
3. `1.1 · Dashboard · viewer` — CTA desabilitado (`fill-2` + `text-disabled`), nota “Somente leitura”, sem links de ação.
4. `1.1 · Dashboard · states sheet` — exemplos rotulados: skeleton, “Atualizando…”, falha parcial da coluna de atividade, CTA “Salvando…”, “Ana já marcou SIM-2026-021 como pronta às 09h12”, “Aguardando informação”, toast “Status alterado · Desfazer (8 s)”, “Falha ao salvar · Tentar novamente”, nome longo com reticências, “Sem responsável”/“Sem prazo”, e os estados de interação do `Guide · Interactions`.

Perguntas em aberto deste escopo: banner offline; aviso “Atualizar” quando os dados mudam enquanto a pessoa vê a tela.
