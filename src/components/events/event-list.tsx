import { FileQuestion, Plus } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import {
  ReadOnlyBadge,
  ReadOnlyBanner,
  StateScreen,
} from "@/components/ui/state-screen";
import { formatDate, formatTime } from "@/lib/dates";
import {
  ALERT_KINDS,
  alertKindLabels,
  type AlertKind,
  type ListEventsFilters,
} from "@/lib/schemas/events";
import type { AlertItem, AlertSnapshot } from "@/lib/services/alerts";
import type {
  EventListItem,
  EventResponsibleGroup,
} from "@/lib/services/events";
import { cn } from "@/lib/utils";

type EventListProps = {
  events: EventListItem[];
  filters: ListEventsFilters;
  ministries: { id: string; name: string }[];
  alerts: AlertSnapshot;
  canMutate: boolean;
  isAdmin: boolean;
};

const headerClassName =
  "h-10 px-3 text-left text-caption font-semibold uppercase tracking-caption text-text-muted";
const cellClassName = "min-w-0 px-3 py-3 text-small text-text align-middle";
const filterLabelClassName =
  "mb-1.5 block text-caption font-semibold uppercase tracking-caption text-text-muted";
const filterInputClassName =
  "h-11 w-full min-w-0 rounded-md border border-border bg-surface px-3 text-small text-text placeholder:text-text-placeholder focus-visible:border-focus";

const alertToneClass: Record<AlertKind, string> = {
  OVERDUE: "bg-danger-bg text-danger-text",
  UPCOMING: "bg-tint-selected text-success-text",
  NO_REQUEST: "bg-warn-bg text-warn-text",
  IN_PRODUCTION: "bg-tint-selected text-success-text",
  NO_OWNER: "bg-warn-bg text-warn-text",
};

function responsibleText(groups: EventResponsibleGroup[]): string {
  if (groups.length === 0) return "Sem pedidos vinculados";
  return groups
    .map((group) => `${group.label}: ${group.names.join(", ") || "Sem responsável"}`)
    .join(" · ");
}

function AlertBadge({ item }: { item: AlertItem }) {
  return (
    <span
      className={cn(
        "inline-flex min-h-6 items-center rounded-sm px-2 py-1 text-caption font-semibold",
        alertToneClass[item.kind],
      )}
    >
      {alertKindLabels[item.kind]}
    </span>
  );
}

export function EventList({
  events,
  filters,
  ministries,
  alerts,
  canMutate,
  isAdmin,
}: EventListProps) {
  const hasFilters = Boolean(filters.from || filters.to || filters.ministryId || filters.alert);
  const alertsByEvent = new Map<string, AlertItem[]>();
  for (const item of alerts.items) {
    if (!item.eventId) continue;
    alertsByEvent.set(item.eventId, [...(alertsByEvent.get(item.eventId) ?? []), item]);
  }

  return (
    <div className="flex flex-col gap-6">
      {canMutate ? null : (
        <ReadOnlyBanner>
          Acesso somente leitura — você pode acompanhar a programação, mas não criar
          ou editar eventos. Peça permissão à administração.
        </ReadOnlyBanner>
      )}

      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-2">
          <p className="text-caption font-semibold uppercase tracking-caption text-text-muted">
            Programação da igreja
          </p>
          <h1 className="font-display text-headline font-bold tracking-headline text-primary">
            Eventos
          </h1>
          <p className="text-small text-text-muted">
            {events.length} {events.length === 1 ? "evento" : "eventos"}
            {hasFilters ? " encontrado(s) com os filtros atuais" : " na programação"}
          </p>
        </div>
        <div className="flex flex-col items-start gap-2 sm:items-end">
          {canMutate ? (
            <Button asChild>
              <Link href="/eventos/nova">
                <Plus size={16} strokeWidth={1.75} aria-hidden="true" />
                Novo evento
              </Link>
            </Button>
          ) : (
            <ReadOnlyBadge />
          )}
          {isAdmin ? (
            <Link
              href="/eventos/ministerios"
              className="inline-flex min-h-11 items-center text-small font-semibold text-focus hover:underline"
            >
              Gerenciar ministérios
            </Link>
          ) : null}
        </div>
      </header>

      <section
        aria-label="Alertas"
        className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-sm border-l-[3px] border-warn bg-warn-bg px-4 py-3"
      >
        <span className="text-caption font-semibold uppercase tracking-caption text-warn-text">
          Alertas
        </span>
        {ALERT_KINDS.map((kind) => (
          <Link
            key={kind}
            href={`/eventos?alert=${kind}`}
            className="text-small text-text hover:text-focus hover:underline"
          >
            {alertKindLabels[kind]}: {alerts.eventIdsByKind[kind].length}
          </Link>
        ))}
      </section>

      <form
        method="get"
        className="grid grid-cols-1 gap-3 rounded-md border border-divider bg-surface p-4 sm:grid-cols-2 xl:grid-cols-5"
      >
        <div className="min-w-0">
          <label htmlFor="from" className={filterLabelClassName}>
            De
          </label>
          <input
            id="from"
            name="from"
            type="date"
            defaultValue={filters.from ?? ""}
            className={filterInputClassName}
          />
        </div>
        <div className="min-w-0">
          <label htmlFor="to" className={filterLabelClassName}>
            Até
          </label>
          <input
            id="to"
            name="to"
            type="date"
            defaultValue={filters.to ?? ""}
            className={filterInputClassName}
          />
        </div>
        <div className="min-w-0">
          <label htmlFor="ministryId" className={filterLabelClassName}>
            Ministério
          </label>
          <select
            id="ministryId"
            name="ministryId"
            defaultValue={filters.ministryId ?? ""}
            className={`${filterInputClassName} cursor-pointer`}
          >
            <option value="">Todos</option>
            {ministries.map((ministry) => (
              <option key={ministry.id} value={ministry.id}>
                {ministry.name}
              </option>
            ))}
          </select>
        </div>
        <div className="min-w-0">
          <label htmlFor="alert" className={filterLabelClassName}>
            Alerta
          </label>
          <select
            id="alert"
            name="alert"
            defaultValue={filters.alert ?? ""}
            className={`${filterInputClassName} cursor-pointer`}
          >
            <option value="">Todos</option>
            {ALERT_KINDS.map((kind) => (
              <option key={kind} value={kind}>
                {alertKindLabels[kind]}
              </option>
            ))}
          </select>
        </div>
        <div className="flex items-end gap-2">
          <Button type="submit" variant="outline" size="sm" className="shrink-0">
            Filtrar
          </Button>
          {hasFilters ? (
            <Link
              href="/eventos"
              className="flex h-11 shrink-0 items-center text-small font-semibold text-focus hover:underline"
            >
              Limpar
            </Link>
          ) : null}
        </div>
      </form>

      {events.length === 0 ? (
        <StateScreen
          icon={FileQuestion}
          tone="empty"
          title={hasFilters ? "Nenhum evento com esses filtros" : "Nenhum evento ainda"}
          description={
            hasFilters
              ? "Ajuste as datas, o ministério ou o alerta para ver outros eventos."
              : "Quando a programação for registrada, cada evento aparece aqui com data, local e responsáveis derivados dos pedidos."
          }
          primary={
            hasFilters ? (
              <Button asChild>
                <Link href="/eventos">Limpar filtros</Link>
              </Button>
            ) : canMutate ? (
              <Button asChild>
                <Link href="/eventos/nova">Criar primeiro evento</Link>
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
                <col className="w-[14%]" />
                <col className="w-[30%]" />
                <col className="w-[22%]" />
              </colgroup>
              <thead className="border-b border-divider">
                <tr>
                  <th scope="col" className={headerClassName}>
                    Evento
                  </th>
                  <th scope="col" className={headerClassName}>
                    Ministério
                  </th>
                  <th scope="col" className={headerClassName}>
                    Responsáveis
                  </th>
                  <th scope="col" className={headerClassName}>
                    Alertas
                  </th>
                </tr>
              </thead>
              <tbody>
                {events.map((event) => (
                  <tr
                    key={event.id}
                    className="border-b border-divider last:border-b-0"
                  >
                    <td className={cellClassName}>
                      <div className="flex min-w-0 flex-col gap-1">
                        <span className="text-caption font-semibold text-text-muted">
                          {formatDate(event.date)}
                          {event.startsAt ? ` · ${formatTime(event.startsAt)}` : ""}
                        </span>
                        <Link
                          href={`/eventos/${event.id}`}
                          className="truncate font-semibold text-primary hover:underline"
                        >
                          {event.title}
                        </Link>
                        <span className="truncate text-caption text-text-muted">
                          {event.location || "Local a confirmar"}
                        </span>
                      </div>
                    </td>
                    <td className={cellClassName}>
                      <span className="block truncate">
                        {event.ministry?.name ?? "—"}
                      </span>
                    </td>
                    <td className={cellClassName}>
                      <span className="block break-words text-small">
                        {responsibleText(event.responsibles)}
                      </span>
                    </td>
                    <td className={cellClassName}>
                      <div className="flex flex-wrap gap-2">
                        {(alertsByEvent.get(event.id) ?? []).length === 0 ? (
                          <span className="text-caption text-text-muted">Sem alertas</span>
                        ) : (
                          (alertsByEvent.get(event.id) ?? []).map((item) => (
                            <AlertBadge key={item.id} item={item} />
                          ))
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <ul className="flex flex-col gap-2 lg:hidden">
            {events.map((event) => (
              <li
                key={event.id}
                className="flex flex-col gap-3 rounded-md border border-divider bg-surface p-4"
              >
                <div className="flex min-w-0 flex-col gap-1">
                  <span className="text-caption font-semibold text-text-muted">
                    {formatDate(event.date)}
                    {event.startsAt ? ` · ${formatTime(event.startsAt)}` : ""}
                  </span>
                  <Link
                    href={`/eventos/${event.id}`}
                    className="text-small font-semibold text-primary hover:underline"
                  >
                    {event.title}
                  </Link>
                  <span className="truncate text-caption text-text-muted">
                    {event.location || "Local a confirmar"}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="min-w-0">
                    <p className="text-caption uppercase tracking-caption text-text-muted">
                      Ministério
                    </p>
                    <p className="truncate text-small text-text">
                      {event.ministry?.name ?? "—"}
                    </p>
                  </div>
                  <div className="min-w-0">
                    <p className="text-caption uppercase tracking-caption text-text-muted">
                      Agenda
                    </p>
                    <p className="text-small text-text">
                      {event.hasRequests ? "Com pedidos" : "Sem pedidos"}
                    </p>
                  </div>
                </div>
                <div>
                  <p className="text-caption uppercase tracking-caption text-text-muted">
                    Responsáveis por tipo de material
                  </p>
                  <p className="mt-1 break-words text-small text-text">
                    {responsibleText(event.responsibles)}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {(alertsByEvent.get(event.id) ?? []).length === 0 ? (
                    <span className="text-caption text-text-muted">Sem alertas</span>
                  ) : (
                    (alertsByEvent.get(event.id) ?? []).map((item) => (
                      <AlertBadge key={item.id} item={item} />
                    ))
                  )}
                </div>
              </li>
            ))}
          </ul>

          {events.length === 200 ? (
            <p className="text-caption text-text-muted">
              Mostrando os 200 eventos mais próximos. Use os filtros para encontrar
              outros.
            </p>
          ) : null}
        </>
      )}
    </div>
  );
}
