import { FolderOpen, Search } from "lucide-react";
import Link from "next/link";

import { FileActions } from "@/components/files/file-actions";
import { Button } from "@/components/ui/button";
import {
  ReadOnlyBadge,
  ReadOnlyBanner,
  StateScreen,
} from "@/components/ui/state-screen";
import { formatDateTime } from "@/lib/dates";
import { fileKindLabels, materialTypeLabels } from "@/lib/labels";
import {
  formatFileSize,
  type FileView,
  type ListFilesFilters,
} from "@/lib/schemas/files";
import type { FileListItem } from "@/lib/services/files";
import type { RequestFormOptions } from "@/lib/services/requests";

type LibraryViewProps = {
  files: FileListItem[];
  filters: ListFilesFilters;
  options: RequestFormOptions;
  canMutate: boolean;
};

const filterLabelClassName =
  "mb-1.5 block text-caption font-semibold uppercase tracking-caption text-text-muted";
const filterInputClassName =
  "h-11 w-full min-w-0 rounded-md border border-border bg-surface px-3 text-small text-text placeholder:text-text-placeholder focus-visible:border-focus";
const headerClassName =
  "h-10 px-3 text-left text-caption font-semibold uppercase tracking-caption text-text-muted";
const cellClassName = "min-w-0 px-3 py-3 text-small text-text align-middle";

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

function toFileView(file: FileListItem): FileView {
  return {
    id: file.id,
    kind: file.kind,
    filename: file.filename,
    mimeType: file.mimeType,
    size: file.size,
    version: file.version,
    createdAt: formatDateTime(file.createdAt),
    request: {
      id: file.request.id,
      code: file.request.code,
      title: file.request.title,
      materialType: file.request.materialType,
      ministryName: file.request.ministry?.name ?? null,
      eventTitle: file.request.event?.title ?? null,
    },
  };
}

export function LibraryView({
  files,
  filters,
  options,
  canMutate,
}: LibraryViewProps) {
  const rows = files.map(toFileView);
  const hasFilters = Boolean(
    filters.search ||
      filters.kind ||
      filters.materialType ||
      filters.ministryId ||
      filters.eventId,
  );

  return (
    <div className="flex flex-col gap-6">
      {canMutate ? null : (
        <ReadOnlyBanner>
          Acesso somente leitura — você pode baixar os arquivos, mas não
          excluir. Peça permissão à administração.
        </ReadOnlyBanner>
      )}

      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-2">
          <p className="text-caption font-semibold uppercase tracking-caption text-text-muted">
            Materiais da equipe
          </p>
          <h1 className="font-display text-headline font-bold tracking-headline text-primary">
            Biblioteca
          </h1>
          <p className="text-small text-text-muted">
            {rows.length} {rows.length === 1 ? "arquivo" : "arquivos"}
            {hasFilters ? " com os filtros atuais" : " no sistema"}
          </p>
        </div>
        {canMutate ? null : <ReadOnlyBadge />}
      </header>

      <form
        method="get"
        className="grid grid-cols-1 gap-3 rounded-md border border-divider bg-surface p-4 sm:grid-cols-2 xl:grid-cols-6"
      >
        <div className="min-w-0 sm:col-span-2 xl:col-span-2">
          <label htmlFor="search" className={filterLabelClassName}>
            Busca
          </label>
          <input
            id="search"
            name="search"
            type="search"
            defaultValue={filters.search ?? ""}
            placeholder="Arquivo, código ou solicitação"
            className={filterInputClassName}
          />
        </div>
        <SelectFilter
          label="Tipo de arquivo"
          name="kind"
          value={filters.kind ?? ""}
          options={Object.entries(fileKindLabels).map(([value, label]) => ({
            value,
            label,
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
        <SelectFilter
          label="Evento"
          name="eventId"
          value={filters.eventId ?? ""}
          options={options.events.map((event) => ({
            value: event.id,
            label: event.title,
          }))}
        />
        <div className="flex items-end gap-2 sm:col-span-2 xl:col-span-1">
          <Button type="submit" size="sm" className="shrink-0">
            <Search size={16} strokeWidth={1.75} aria-hidden="true" />
            Filtrar
          </Button>
          {hasFilters ? (
            <Link
              href="/biblioteca"
              className="flex h-11 shrink-0 items-center text-small font-semibold text-focus hover:underline"
            >
              Limpar
            </Link>
          ) : null}
        </div>
      </form>

      {rows.length === 0 ? (
        <StateScreen
          icon={FolderOpen}
          tone="empty"
          title={hasFilters ? "Nenhum arquivo com esses filtros" : "Nenhum arquivo ainda"}
          description={
            hasFilters
              ? "Ajuste os filtros para ver outros materiais."
              : "Os anexos e materiais finais enviados nas solicitações aparecem aqui."
          }
          primary={
            hasFilters ? (
              <Button asChild>
                <Link href="/biblioteca">Limpar filtros</Link>
              </Button>
            ) : undefined
          }
          secondary={{ href: "/solicitacoes", label: "Ver solicitações" }}
        />
      ) : (
        <>
          <div className="hidden overflow-hidden rounded-md border border-divider bg-surface lg:block">
            <table className="w-full table-fixed border-collapse">
              <colgroup>
                <col className="w-[28%]" />
                <col className="w-[20%]" />
                <col className="w-[12%]" />
                <col className="w-[14%]" />
                <col className="w-[10%]" />
                <col className="w-[16%]" />
              </colgroup>
              <thead className="border-b border-divider">
                <tr>
                  <th scope="col" className={headerClassName}>Arquivo</th>
                  <th scope="col" className={headerClassName}>Solicitação</th>
                  <th scope="col" className={headerClassName}>Tipo</th>
                  <th scope="col" className={headerClassName}>Material</th>
                  <th scope="col" className={headerClassName}>Enviado</th>
                  <th scope="col" className={headerClassName}>Ações</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((file) => (
                  <tr key={file.id} className="border-b border-divider last:border-b-0">
                    <td className={cellClassName}>
                      <p className="break-words font-semibold text-text">{file.filename}</p>
                      <p className="mt-0.5 text-caption text-text-muted">
                        {formatFileSize(file.size)}
                      </p>
                    </td>
                    <td className={cellClassName}>
                      <Link
                        href={`/solicitacoes/${file.request?.id}`}
                        className="font-semibold text-focus hover:underline"
                      >
                        {file.request?.code}
                      </Link>
                      <p className="mt-0.5 break-words text-caption text-text-muted">
                        {file.request?.title}
                      </p>
                    </td>
                    <td className={cellClassName}>
                      {fileKindLabels[file.kind]}
                    </td>
                    <td className={cellClassName}>
                      {file.request
                        ? materialTypeLabels[
                            file.request.materialType as keyof typeof materialTypeLabels
                          ]
                        : "—"}
                    </td>
                    <td className={cellClassName}>{file.createdAt}</td>
                    <td className={cellClassName}>
                      <FileActions file={file} canMutate={canMutate} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <ul className="flex flex-col gap-3 lg:hidden">
            {rows.map((file) => (
              <li
                key={file.id}
                className="flex flex-col gap-3 rounded-md border border-divider bg-surface p-4"
              >
                <div className="min-w-0">
                  <p className="break-words text-body font-semibold text-text">
                    {file.filename}
                  </p>
                  <p className="mt-1 text-small text-text-muted">
                    {fileKindLabels[file.kind]} · {formatFileSize(file.size)} ·{" "}
                    {file.createdAt}
                  </p>
                </div>
                <dl className="flex flex-col gap-1 border-t border-divider pt-3">
                  <div className="flex flex-wrap gap-x-2 text-small">
                    <dt className="font-semibold text-text-muted">Solicitação:</dt>
                    <dd className="text-text">
                      <Link
                        href={`/solicitacoes/${file.request?.id}`}
                        className="font-semibold text-focus hover:underline"
                      >
                        {file.request?.code}
                      </Link>{" "}
                      {file.request?.title}
                    </dd>
                  </div>
                  <div className="flex flex-wrap gap-x-2 text-small">
                    <dt className="font-semibold text-text-muted">Material:</dt>
                    <dd className="text-text">
                      {file.request
                        ? materialTypeLabels[
                            file.request.materialType as keyof typeof materialTypeLabels
                          ]
                        : "—"}
                    </dd>
                  </div>
                </dl>
                <FileActions file={file} canMutate={canMutate} />
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
