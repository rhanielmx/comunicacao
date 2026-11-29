import { FileQuestion, Pencil } from "lucide-react";
import Link from "next/link";

import { OverdueBadge, StatusBadge } from "@/components/requests/request-badges";
import { Button } from "@/components/ui/button";
import { ReadOnlyBanner, StateScreen } from "@/components/ui/state-screen";
import { formatDate, formatTime } from "@/lib/dates";
import { materialTypeLabels } from "@/lib/labels";
import { alertKindLabels } from "@/lib/schemas/events";
import type { AlertItem } from "@/lib/services/alerts";
import { isRequestOverdue } from "@/lib/services/requests";
import type {
  EventDetail as EventDetailData,
  EventResponsibleGroup,
} from "@/lib/services/events";
import { cn } from "@/lib/utils";

type EventDetailProps = {
  event: EventDetailData;
  responsibles: EventResponsibleGroup[];
  alerts: AlertItem[];
  canMutate: boolean;
};

const alertToneClass: Record<AlertItem["kind"], string> = {
  OVERDUE: "bg-danger-bg text-danger-text",
  UPCOMING: "bg-tint-selected text-success-text",
  NO_REQUEST: "bg-warn-bg text-warn-text",
  IN_PRODUCTION: "bg-tint-selected text-success-text",
  NO_OWNER: "bg-warn-bg text-warn-text",
};

function DetailItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-caption font-semibold uppercase tracking-caption text-text-muted">
        {label}
      </dt>
      <dd className="mt-1 break-words text-small text-text">{value}</dd>
    </div>
  );
}

export function EventDetail({
  event,
  responsibles,
  alerts,
  canMutate,
}: EventDetailProps) {
  const hasRequests = event.requests.length > 0;

  return (
    <div className="flex flex-col gap-6">
      {canMutate ? null : (
        <ReadOnlyBanner>
          Somente leitura — você pode consultar esta programação, mas não alterar
          eventos nem ministérios.
        </ReadOnlyBanner>
      )}

      <header className="flex flex-col gap-4">
        <Link
          href="/eventos"
          className="w-fit text-small font-semibold text-focus hover:underline"
        >
          ← Todos os eventos
        </Link>
        <div className="flex flex-col gap-2">
          <p className="text-caption font-semibold uppercase tracking-caption text-text-muted">
            {formatDate(event.date)}
            {event.startsAt ? ` · ${formatTime(event.startsAt)}` : ""}
          </p>
          <h1 className="font-display text-headline font-bold tracking-headline text-primary">
            {event.title}
          </h1>
          <div className="flex flex-wrap gap-2">
            {alerts.length === 0 ? (
              <span className="text-caption text-text-muted">Sem alertas</span>
            ) : (
              alerts.map((item) => (
                <span
                  key={item.id}
                  className={cn(
                    "inline-flex min-h-6 items-center rounded-sm px-2 py-1 text-caption font-semibold",
                    alertToneClass[item.kind],
                  )}
                >
                  {alertKindLabels[item.kind]}
                </span>
              ))
            )}
          </div>
        </div>
        {canMutate ? (
          <div>
            <Button asChild>
              <Link href={`/eventos/${event.id}/editar`}>
                <Pencil size={16} strokeWidth={1.75} aria-hidden="true" />
                Editar evento
              </Link>
            </Button>
          </div>
        ) : null}
      </header>

      <div className="flex min-w-0 flex-col gap-6">
        <section className="rounded-md border border-divider bg-surface p-5">
          <h2 className="font-display text-title font-semibold tracking-title text-primary">
            Detalhes
          </h2>
          <p className="mt-3 whitespace-pre-wrap text-body text-text">
            {event.description || "Sem descrição."}
          </p>
          <dl className="mt-6 grid grid-cols-1 gap-5 border-t border-divider pt-5 sm:grid-cols-2">
            <DetailItem label="Data" value={formatDate(event.date)} />
            <DetailItem
              label="Horário"
              value={event.startsAt ? formatTime(event.startsAt) : "Não informado"}
            />
            <DetailItem label="Local" value={event.location || "A confirmar"} />
            <DetailItem
              label="Ministério"
              value={event.ministry?.name || "Não informado"}
            />
            <DetailItem
              label="Coordenação"
              value={event.coordination || "Não informada"}
            />
          </dl>
        </section>

        <section className="rounded-md border border-divider bg-surface p-5">
          <h2 className="font-display text-title font-semibold tracking-title text-primary">
            Responsáveis por tipo de material
          </h2>
          <p className="mt-2 text-small text-text-muted">
            Derivados dos pedidos vinculados; o evento não guarda uma lista duplicada.
          </p>
          {responsibles.length === 0 ? (
            <p className="mt-4 text-small text-text-muted">
              Ainda não há pedidos vinculados a este evento.
            </p>
          ) : (
            <ul className="mt-4 flex flex-col divide-y divide-divider">
              {responsibles.map((group) => (
                <li
                  key={group.materialType}
                  className="flex flex-col gap-1 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-baseline sm:justify-between"
                >
                  <span className="text-small font-semibold text-primary">
                    {group.label}
                  </span>
                  <span className="text-small text-text">
                    {group.names.length > 0
                      ? group.names.join(", ")
                      : "Sem responsável"}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="flex flex-col gap-3">
          <h2 className="font-display text-title font-semibold tracking-title text-primary">
            Pedidos vinculados
          </h2>
          {hasRequests ? (
            <>
              <div className="hidden overflow-hidden rounded-md border border-divider bg-surface lg:block">
                <table className="w-full table-fixed border-collapse">
                  <colgroup>
                    <col className="w-[34%]" />
                    <col className="w-[18%]" />
                    <col className="w-[20%]" />
                    <col className="w-[14%]" />
                    <col className="w-[14%]" />
                  </colgroup>
                  <thead className="border-b border-divider">
                    <tr>
                      {["Pedido", "Tipo", "Responsável", "Prazo", "Status"].map(
                        (header) => (
                          <th
                            key={header}
                            scope="col"
                            className="h-10 px-3 text-left text-caption font-semibold uppercase tracking-caption text-text-muted"
                          >
                            {header}
                          </th>
                        ),
                      )}
                    </tr>
                  </thead>
                  <tbody>
                    {event.requests.map((request) => (
                      <tr
                        key={request.id}
                        className="border-b border-divider last:border-b-0"
                      >
                        <td className="min-w-0 px-3 py-3 align-middle">
                          <span className="block truncate text-caption font-semibold text-text-muted">
                            {request.code}
                          </span>
                          <Link
                            href={`/solicitacoes/${request.id}`}
                            className="block truncate text-small font-semibold text-primary hover:underline"
                          >
                            {request.title}
                          </Link>
                        </td>
                        <td className="px-3 py-3 text-small text-text align-middle">
                          {materialTypeLabels[request.materialType]}
                        </td>
                        <td className="px-3 py-3 text-small text-text align-middle">
                          {request.assignee?.name ?? "Sem responsável"}
                        </td>
                        <td className="px-3 py-3 text-small text-text align-middle">
                          {request.dueDate ? formatDate(request.dueDate) : "Sem prazo"}
                        </td>
                        <td className="px-3 py-3 align-middle">
                          <div className="flex flex-wrap items-center gap-2">
                            <StatusBadge status={request.status} />
                            {isRequestOverdue(request) ? <OverdueBadge /> : null}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <ul className="flex flex-col gap-2 lg:hidden">
                {event.requests.map((request) => (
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
                        className="text-small font-semibold text-primary hover:underline"
                      >
                        {request.title}
                      </Link>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div className="min-w-0">
                        <p className="text-caption uppercase tracking-caption text-text-muted">
                          Tipo
                        </p>
                        <p className="text-small text-text">
                          {materialTypeLabels[request.materialType]}
                        </p>
                      </div>
                      <div className="min-w-0">
                        <p className="text-caption uppercase tracking-caption text-text-muted">
                          Responsável
                        </p>
                        <p className="truncate text-small text-text">
                          {request.assignee?.name ?? "Sem responsável"}
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge status={request.status} />
                      {isRequestOverdue(request) ? <OverdueBadge /> : null}
                      <span className="text-caption text-text-muted">
                        {request.dueDate
                          ? `Prazo: ${formatDate(request.dueDate)}`
                          : "Sem prazo"}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <StateScreen
              icon={FileQuestion}
              tone="empty"
              title="Nenhuma solicitação vinculada"
              description="Este evento existe sem pedido de comunicação. Quando um pedido for criado e vinculado, o responsável aparece agrupado pelo tipo de material."
              secondary={{
                href: canMutate ? "/solicitacoes/nova" : "/solicitacoes",
                label: canMutate ? "Registrar solicitação" : "Ver solicitações",
              }}
            />
          )}
        </section>
      </div>
    </div>
  );
}
