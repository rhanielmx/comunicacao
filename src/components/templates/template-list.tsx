import { ExternalLink, Palette, Plus, Search } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import {
  ReadOnlyBadge,
  ReadOnlyBanner,
  StateScreen,
} from "@/components/ui/state-screen";
import { materialTypeLabels } from "@/lib/labels";
import type { ListTemplatesFilters } from "@/lib/schemas/templates";
import type {
  TemplateFormOptions,
  TemplateListItem,
} from "@/lib/services/templates";

import { TemplateActiveToggle } from "./template-actions";

type TemplateListProps = {
  templates: TemplateListItem[];
  filters: ListTemplatesFilters;
  options: TemplateFormOptions;
  canMutate: boolean;
  saved?: string;
};

const filterLabelClassName =
  "mb-1.5 block text-caption font-semibold uppercase tracking-caption text-text-muted";
const filterInputClassName =
  "h-11 w-full min-w-0 rounded-md border border-border bg-surface px-3 text-small text-text placeholder:text-text-placeholder focus-visible:border-focus";
const headerClassName =
  "h-10 px-3 text-left text-caption font-semibold uppercase tracking-caption text-text-muted";
const cellClassName = "min-w-0 px-3 py-3 text-small text-text align-middle";

function OpenCanvaButton({ url, name }: { url: string; name: string }) {
  return (
    <Button asChild size="sm" variant="outline">
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`Abrir no Canva: ${name} (nova aba)`}
      >
        <ExternalLink size={14} strokeWidth={1.75} aria-hidden="true" />
        Abrir no Canva
      </a>
    </Button>
  );
}

function TemplateActions({
  template,
  canMutate,
}: {
  template: TemplateListItem;
  canMutate: boolean;
}) {
  return (
    <div className="flex flex-col items-start gap-2">
      <OpenCanvaButton url={template.canvaUrl} name={template.name} />
      {canMutate ? (
        <>
          <Link
            href={`/templates/${template.id}/editar`}
            className="flex min-h-11 items-center text-caption font-semibold text-focus hover:underline"
          >
            Editar
          </Link>
          <TemplateActiveToggle
            id={template.id}
            active={template.active}
          />
        </>
      ) : null}
    </div>
  );
}

function SelectFilter({
  label,
  name,
  value,
  options,
}: {
  label: string;
  name: string;
  value: string;
  options: { value: string; label: string }[];
}) {
  return (
    <div className="min-w-0">
      <label htmlFor={name} className={filterLabelClassName}>
        {label}
      </label>
      <select
        id={name}
        name={name}
        defaultValue={value}
        className={`${filterInputClassName} cursor-pointer`}
      >
        <option value="">Todos</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}

export function TemplateList({
  templates,
  filters,
  options,
  canMutate,
  saved,
}: TemplateListProps) {
  const hasFilters = Boolean(
    filters.search ||
      filters.category ||
      filters.materialType ||
      filters.ministryId,
  );
  const categoryOptions = [
    ...new Set([
      ...(filters.category ? [filters.category] : []),
      ...options.categories,
    ]),
  ].sort((a, b) => a.localeCompare(b, "pt-BR"));

  return (
    <div className="flex flex-col gap-6">
      {saved ? (
        <p
          role="status"
          className="rounded-sm bg-success-bg p-3 text-small text-success-text"
        >
          {saved}
        </p>
      ) : null}

      {canMutate ? null : (
        <ReadOnlyBanner>
          Acesso somente leitura — você pode consultar os modelos e abrir os links,
          mas não alterar o catálogo. Peça permissão à administração.
        </ReadOnlyBanner>
      )}

      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-2">
          <p className="text-caption font-semibold uppercase tracking-caption text-text-muted">
            Modelos da equipe
          </p>
          <h1 className="font-display text-headline font-bold tracking-headline text-primary">
            Templates
          </h1>
          <p className="text-small text-text-muted">
            {templates.length} {templates.length === 1 ? "template" : "templates"}
            {hasFilters ? " com os filtros atuais" : " no catálogo"}
          </p>
        </div>
        {canMutate ? (
          <Button asChild>
            <Link href="/templates/novo">
              <Plus size={16} strokeWidth={1.75} aria-hidden="true" />
              Novo template
            </Link>
          </Button>
        ) : (
          <ReadOnlyBadge />
        )}
      </header>

      <form
        method="get"
        className="grid grid-cols-1 gap-3 rounded-md border border-divider bg-surface p-4 sm:grid-cols-2 xl:grid-cols-5"
      >
        <div className="min-w-0 sm:col-span-2">
          <label htmlFor="search" className={filterLabelClassName}>
            Busca
          </label>
          <input
            id="search"
            name="search"
            type="search"
            defaultValue={filters.search ?? ""}
            placeholder="Nome, categoria ou observação"
            className={filterInputClassName}
          />
        </div>
        <SelectFilter
          label="Categoria"
          name="category"
          value={filters.category ?? ""}
          options={categoryOptions.map((category) => ({
            value: category,
            label: category,
          }))}
        />
        <SelectFilter
          label="Tipo de material"
          name="materialType"
          value={filters.materialType ?? ""}
          options={Object.entries(materialTypeLabels).map(([value, label]) => ({
            value,
            label,
          }))}
        />
        <SelectFilter
          label="Ministério"
          name="ministryId"
          value={filters.ministryId ?? ""}
          options={options.ministries.map((ministry) => ({
            value: ministry.id,
            label: ministry.name,
          }))}
        />
        <div className="flex items-end gap-2 sm:col-span-2 xl:col-span-1">
          <Button type="submit" size="sm" className="shrink-0">
            <Search size={16} strokeWidth={1.75} aria-hidden="true" />
            Filtrar
          </Button>
          {hasFilters ? (
            <Link
              href="/templates"
              className="flex h-11 shrink-0 items-center text-small font-semibold text-focus hover:underline"
            >
              Limpar
            </Link>
          ) : null}
        </div>
      </form>

      {templates.length === 0 ? (
        <StateScreen
          icon={Palette}
          tone="empty"
          title={
            hasFilters ? "Nenhum template com esses filtros" : "Nenhum template ainda"
          }
          description={
            hasFilters
              ? "Ajuste a busca ou limpe os filtros para ver outros modelos."
              : "Cadastre os links dos modelos do Canva usados pela equipe. O sistema não gera nem edita arquivos."
          }
          primary={
            hasFilters ? (
              <Button asChild>
                <Link href="/templates">Limpar filtros</Link>
              </Button>
            ) : canMutate ? (
              <Button asChild>
                <Link href="/templates/novo">Cadastrar primeiro template</Link>
              </Button>
            ) : undefined
          }
          secondary={{ href: "/dashboard", label: "Voltar ao dashboard" }}
        />
      ) : (
        <>
          <div className="hidden overflow-hidden rounded-md border border-divider bg-surface lg:block">
            <table className="w-full table-fixed border-collapse">
              <colgroup>
                <col className="w-[34%]" />
                <col className="w-[16%]" />
                <col className="w-[16%]" />
                <col className="w-[14%]" />
                <col className="w-[20%]" />
              </colgroup>
              <thead className="border-b border-divider">
                <tr>
                  <th scope="col" className={headerClassName}>Template</th>
                  <th scope="col" className={headerClassName}>Categoria</th>
                  <th scope="col" className={headerClassName}>Tipo de material</th>
                  <th scope="col" className={headerClassName}>Ministério</th>
                  <th scope="col" className={headerClassName}>Ações</th>
                </tr>
              </thead>
              <tbody>
                {templates.map((template) => (
                  <tr
                    key={template.id}
                    className="border-b border-divider last:border-b-0"
                  >
                    <td className={cellClassName}>
                      <div className="flex min-w-0 flex-col gap-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="truncate font-semibold text-text">
                            {template.name}
                          </span>
                          {template.active ? null : (
                            <span className="rounded-sm bg-warn-bg px-2 py-0.5 text-caption text-warn-text">
                              Inativo
                            </span>
                          )}
                        </div>
                        <span className="text-caption text-text-muted">
                          {template.notes || "Sem observação"}
                        </span>
                      </div>
                    </td>
                    <td className={cellClassName}>
                      <span className="block truncate">{template.category}</span>
                    </td>
                    <td className={cellClassName}>
                      <span className="block truncate">
                        {materialTypeLabels[template.materialType]}
                      </span>
                    </td>
                    <td className={cellClassName}>
                      <span className="block truncate">
                        {template.ministry?.name ?? "Sem ministério"}
                      </span>
                    </td>
                    <td className={cellClassName}>
                      <TemplateActions template={template} canMutate={canMutate} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <ul className="flex flex-col gap-2 lg:hidden">
            {templates.map((template) => (
              <li
                key={template.id}
                className="flex flex-col gap-3 rounded-md border border-divider bg-surface p-4"
              >
                <div className="flex min-w-0 flex-col gap-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate text-small font-semibold text-text">
                      {template.name}
                    </p>
                    {template.active ? null : (
                      <span className="rounded-sm bg-warn-bg px-2 py-0.5 text-caption text-warn-text">
                        Inativo
                      </span>
                    )}
                  </div>
                  <p className="text-caption text-text-muted">
                    {template.category} · {materialTypeLabels[template.materialType]}
                    {template.ministry ? ` · ${template.ministry.name}` : ""}
                  </p>
                  <p className="text-caption text-text-muted">
                    {template.notes || "Sem observação"}
                  </p>
                </div>
                <TemplateActions template={template} canMutate={canMutate} />
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
