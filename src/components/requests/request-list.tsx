import { FilePlus, Plus } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import {
  ReadOnlyBadge,
  ReadOnlyBanner,
  StateScreen,
} from "@/components/ui/state-screen";
import { formatDate } from "@/lib/dates";
import {
  materialTypeLabels,
  priorityLabels,
  requestStatusLabels,
} from "@/lib/labels";
import type { ListRequestsFilters } from "@/lib/schemas/requests";
import type {
  RequestListItem,
  RequestFormOptions,
} from "@/lib/services/requests";

import { OverdueBadge, PriorityBadge, StatusBadge } from "./request-badges";

type RequestListProps = {
  requests: RequestListItem[];
  filters: ListRequestsFilters;
  options: RequestFormOptions;
  canMutate: boolean;
};

const headerClassName =
  "h-10 px-3 text-left text-caption font-semibold uppercase tracking-caption text-text-muted";
const cellClassName =
  "min-w-0 px-3 py-3 text-small text-text align-middle";
const filterLabelClassName =
  "mb-1.5 block text-caption font-semibold uppercase tracking-caption text-text-muted";
const filterInputClassName =
  "h-11 w-full min-w-0 rounded-md border border-border bg-surface px-3 text-small text-text placeholder:text-text-placeholder focus-visible:border-focus";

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

export function RequestList({
  requests,
  filters,
  options,
  canMutate,
}: RequestListProps) {
  const hasFilters = Boolean(
    filters.search ||
      filters.status ||
      filters.priority ||
      filters.ministryId ||
      filters.assigneeId ||
      filters.overdue ||
      filters.dueDateFrom ||
      filters.dueDateTo,
  );

  return (
    <div className="flex flex-col gap-6">
      {canMutate ? null : (
        <ReadOnlyBanner>
          Acesso somente leitura — você pode acompanhar as solicitações, mas não
          criar ou editar. Peça permissão à administração.
        </ReadOnlyBanner>
      )}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-2">
          <p className="text-caption font-semibold uppercase tracking-caption text-text-muted">
            Fluxo de produção
          </p>
          <h1 className="font-display text-headline font-bold tracking-headline text-primary">
            Solicitações
          </h1>
          <p className="text-small text-text-muted">
            {requests.length} {requests.length === 1 ? "solicitação" : "solicitações"}
            {hasFilters ? " encontrada(s) com os filtros atuais" : " no sistema"}
          </p>
        </div>
        {canMutate ? (
          <Button asChild>
            <Link href="/solicitacoes/nova">
              <Plus size={16} strokeWidth={1.75} aria-hidden="true" />
              Nova solicitação
            </Link>
          </Button>
        ) : (
          <ReadOnlyBadge />
        )}
      </header>

      <form
        method="get"
        className="grid grid-cols-1 gap-3 rounded-md border border-divider bg-surface p-4 sm:grid-cols-2 xl:grid-cols-8"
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
            placeholder="Código, título ou solicitante"
            className={filterInputClassName}
          />
        </div>
        <SelectFilter
          label="Status"
          name="status"
          value={filters.status ?? ""}
          options={Object.entries(requestStatusLabels).map(([value, label]) => ({
            value,
            label,
          }))}
        />
        <SelectFilter
          label="Prioridade"
          name="priority"
          value={filters.priority ?? ""}
          options={Object.entries(priorityLabels).map(([value, label]) => ({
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
          label="Responsável"
          name="assigneeId"
          value={filters.assigneeId ?? ""}
          options={options.users.map((user) => ({
            value: user.id,
            label: user.name,
          }))}
        />
        <div className="min-w-0">
          <label htmlFor="dueDateFrom" className={filterLabelClassName}>
            Prazo de
          </label>
          <input
            id="dueDateFrom"
            name="dueDateFrom"
            type="date"
            defaultValue={filters.dueDateFrom ?? ""}
            className={filterInputClassName}
          />
        </div>
        <div className="min-w-0">
          <label htmlFor="dueDateTo" className={filterLabelClassName}>
            Prazo até
          </label>
          <input
            id="dueDateTo"
            name="dueDateTo"
            type="date"
            defaultValue={filters.dueDateTo ?? ""}
            className={filterInputClassName}
          />
        </div>
        <div className="flex items-end gap-2 sm:col-span-2 xl:col-span-2">
          <label className="flex h-11 min-w-0 flex-1 items-center gap-2 text-small text-text">
            <input
              type="checkbox"
              name="overdue"
              value="true"
              defaultChecked={filters.overdue === "true"}
              className="h-4 w-4 shrink-0 accent-[var(--app-color-focus)]"
            />
            Atrasados
          </label>
          <Button type="submit" size="sm" className="shrink-0">
            Filtrar
          </Button>
          {hasFilters ? (
            <Link
              href="/solicitacoes"
              className="flex h-11 shrink-0 items-center text-small font-semibold text-focus hover:underline"
            >
              Limpar
            </Link>
          ) : null}
        </div>
      </form>

      {requests.length === 0 ? (
        <StateScreen
          icon={FilePlus}
          tone="empty"
          title={
            hasFilters
              ? "Nenhuma solicitação com esses filtros"
              : "Nenhuma solicitação ainda"
          }
          description={
            hasFilters
              ? "Ajuste a busca ou limpe os filtros para ver outras solicitações."
              : "Quando a equipe registrar um pedido, ele aparece aqui com responsável, prazo e status."
          }
          primary={
            hasFilters ? (
              <Button asChild>
                <Link href="/solicitacoes">Limpar filtros</Link>
              </Button>
            ) : canMutate ? (
              <Button asChild>
                <Link href="/solicitacoes/nova">Criar primeira solicitação</Link>
              </Button>
            ) : undefined
          }
          secondary={
            hasFilters && canMutate
              ? { href: "/solicitacoes/nova", label: "Criar nova solicitação" }
              : { href: "/dashboard", label: "Voltar ao dashboard" }
          }
        />
      ) : (
        <>
          <div className="hidden overflow-hidden rounded-md border border-divider bg-surface lg:block">
            <table className="w-full table-fixed border-collapse">
              <colgroup>
                <col className="w-[38%]" />
                <col className="w-[16%]" />
                <col className="w-[12%]" />
                <col className="w-[14%]" />
                <col className="w-[20%]" />
              </colgroup>
              <thead className="border-b border-divider">
                <tr>
                  <th scope="col" className={headerClassName}>
                    Solicitação
                  </th>
                  <th scope="col" className={headerClassName}>
                    Responsável
                  </th>
                  <th scope="col" className={headerClassName}>
                    Prazo
                  </th>
                  <th scope="col" className={headerClassName}>
                    Prioridade
                  </th>
                  <th scope="col" className={headerClassName}>
                    Status
                  </th>
                </tr>
              </thead>
              <tbody>
                {requests.map((request) => (
                  <tr key={request.id} className="border-b border-divider last:border-b-0">
                    <td className={cellClassName}>
                      <div className="flex min-w-0 flex-col gap-1">
                        <span className="truncate text-caption font-semibold text-text-muted">
                          {request.code}
                        </span>
                        <Link
                          href={`/solicitacoes/${request.id}`}
                          className="truncate font-semibold text-primary hover:underline"
                        >
                          {request.title}
                        </Link>
                        <span className="truncate text-caption text-text-muted">
                          {materialTypeLabels[request.materialType]}
                          {request.ministry ? ` · ${request.ministry.name}` : ""}
                        </span>
                      </div>
                    </td>
                    <td className={cellClassName}>
                      <span className="block truncate">
                        {request.assignee?.name ?? "Sem responsável"}
                      </span>
                    </td>
                    <td className={cellClassName}>
                      {request.dueDate ? (
                        <span
                          className={
                            request.overdue
                              ? "font-semibold text-danger-text"
                              : undefined
                          }
                        >
                          {formatDate(request.dueDate)}
                        </span>
                      ) : (
                        <span className="text-text-muted">Sem prazo</span>
                      )}
                    </td>
                    <td className={cellClassName}>
                      <PriorityBadge priority={request.priority} />
                    </td>
                    <td className={cellClassName}>
                      <div className="flex flex-wrap items-center gap-2">
                        <StatusBadge status={request.status} />
                        {request.overdue ? <OverdueBadge /> : null}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <ul className="flex flex-col gap-2 lg:hidden">
            {requests.map((request) => (
              <li
                key={request.id}
                className="flex flex-col gap-3 rounded-md border border-divider bg-surface p-4"
              >
                <div className="flex min-w-0 flex-col gap-1">
                  <span className="text-caption font-semibold text-text-muted">
                    {request.code}
                  </span>
                  <Link
                    href={`/solicitacoes/${request.id}`}
                    className="truncate text-small font-semibold text-primary hover:underline"
                  >
                    {request.title}
                  </Link>
                  <span className="truncate text-caption text-text-muted">
                    {materialTypeLabels[request.materialType]}
                    {request.ministry ? ` · ${request.ministry.name}` : ""}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="min-w-0">
                    <p className="text-caption uppercase tracking-caption text-text-muted">
                      Responsável
                    </p>
                    <p className="truncate text-small text-text">
                      {request.assignee?.name ?? "Sem responsável"}
                    </p>
                  </div>
                  <div className="min-w-0">
                    <p className="text-caption uppercase tracking-caption text-text-muted">
                      Prazo
                    </p>
                    <p
                      className={
                        request.overdue
                          ? "truncate text-small font-semibold text-danger-text"
                          : "truncate text-small text-text"
                      }
                    >
                      {request.dueDate ? formatDate(request.dueDate) : "Sem prazo"}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <PriorityBadge priority={request.priority} />
                  <StatusBadge status={request.status} />
                  {request.overdue ? <OverdueBadge /> : null}
                </div>
              </li>
            ))}
          </ul>

          {requests.length === 200 ? (
            <p className="text-caption text-text-muted">
              Mostrando as 200 solicitações mais recentes. Use os filtros para
              encontrar outras.
            </p>
          ) : null}
        </>
      )}
    </div>
  );
}
