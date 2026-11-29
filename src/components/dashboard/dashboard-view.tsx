import { Plus } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import type {
  DashboardData,
  DashboardTone,
  DueTone,
} from "@/lib/services/dashboard";
import { cn } from "@/lib/utils";

const statusToneClass: Record<DashboardTone, string> = {
  danger: "bg-danger-bg text-danger-text",
  success: "bg-success-bg text-success-text",
  neutral: "bg-fill-1 text-text-muted",
  warn: "bg-warn-bg text-warn-text",
  soft: "bg-fill-2 text-text-muted",
};

const dueToneClass: Record<DueTone, string> = {
  warn: "text-warn-text",
  primary: "text-primary",
  muted: "text-text-muted",
};

const activityToneClass = {
  success: "bg-success",
  warn: "bg-warn",
} as const;

/** Apresentação do painel: números e textos vêm de getDashboardData (D20). */
export function DashboardView({ data }: { data: DashboardData }) {
  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-2">
          <p className="text-caption font-semibold uppercase tracking-caption text-text-muted">
            {data.dateLabel}
          </p>
          <h1 className="font-display text-headline font-bold tracking-headline text-primary">
            {data.salutation}, equipe.
          </h1>
        </div>
        <div className="flex items-start sm:items-end">
          <Button asChild>
            <Link href="/solicitacoes/nova">
              <Plus size={16} strokeWidth={1.75} aria-hidden="true" />
              Nova solicitação
            </Link>
          </Button>
        </div>
      </header>

      <section
        aria-label="Alertas"
        className="flex flex-col gap-3 rounded-sm border-l-[3px] border-warn bg-warn-bg px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
      >
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
          <p className="text-small font-semibold text-text">
            {data.alerts.overdueRequests}{" "}
            {data.alerts.overdueRequests === 1
              ? "solicitação com prazo vencido"
              : "solicitações com prazo vencido"}
          </p>
          <span aria-hidden="true" className="hidden h-[18px] w-px bg-divider sm:block" />
          <p className="text-small text-text-muted">
            {data.alerts.eventsWithoutRequest}{" "}
            {data.alerts.eventsWithoutRequest === 1
              ? "evento próximo sem solicitação"
              : "eventos próximos sem solicitação"}
          </p>
        </div>
        <Link
          href="/eventos?alert=NO_REQUEST"
          className="shrink-0 text-small font-semibold text-focus hover:underline"
        >
          Ver alertas →
        </Link>
      </section>

      <section aria-label="Métricas" className="border-y border-divider">
        <div className="grid grid-cols-2 lg:grid-cols-5">
          {data.metrics.map((metric, index) => (
            <div
              key={metric.label}
              className={cn(
                "flex min-h-20 flex-col justify-center gap-1 px-4 py-4 lg:min-h-[88px] lg:px-6",
                index > 0 && "border-l border-divider",
                index >= 2 && "border-t border-divider lg:border-t-0",
                index === 0 && "lg:pl-0",
                index === data.metrics.length - 1 && "lg:pr-0",
              )}
            >
              <p className="font-display text-headline font-bold tracking-headline text-primary">
                {metric.value}
              </p>
              {metric.highlight ? (
                <span className="flex items-center gap-2">
                  <span aria-hidden="true" className="h-1.5 w-1.5 rounded-sm bg-warn" />
                  <span className="text-caption font-semibold uppercase tracking-caption text-text-muted">
                    {metric.label}
                  </span>
                </span>
              ) : (
                <p className="text-caption font-semibold uppercase tracking-caption text-text-muted">
                  {metric.label}
                </p>
              )}
            </div>
          ))}
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[700px_minmax(0,1fr)]">
        <section aria-labelledby="recent-requests" className="flex min-w-0 flex-col">
          <div className="flex h-11 items-center justify-between gap-3">
            <h2
              id="recent-requests"
              className="font-display text-title font-semibold tracking-title text-primary"
            >
              Solicitações recentes
            </h2>
            <Link
              href="/solicitacoes"
              className="shrink-0 text-small font-semibold text-focus hover:underline"
            >
              Ver todas →
            </Link>
          </div>

          <div className="hidden grid-cols-[274px_140px_120px_150px] border-b border-divider px-2 lg:grid">
            {["Solicitação", "Responsável", "Prazo", "Status"].map((label) => (
              <span
                key={label}
                className="flex h-[34px] items-center text-caption font-semibold uppercase tracking-caption text-text-muted"
              >
                {label}
              </span>
            ))}
          </div>

          {data.requests.length === 0 ? (
            <p className="border-b border-divider px-2 py-6 text-small text-text-muted">
              Nenhuma solicitação ativa no momento.
            </p>
          ) : (
            <ul>
              {data.requests.map((request) => (
                <li
                  key={request.id}
                  className="grid grid-cols-2 gap-x-4 gap-y-2 border-b border-divider px-2 py-4 lg:h-16 lg:grid-cols-[274px_140px_120px_150px] lg:gap-0 lg:py-0"
                >
                  <div className="col-span-2 flex min-w-0 flex-col justify-center gap-1 lg:col-span-1">
                    <span className="text-caption font-semibold text-text-muted">
                      {request.code}
                    </span>
                    <span className="truncate text-small font-semibold text-primary">
                      {request.title}
                    </span>
                  </div>
                  <div className="flex min-w-0 items-center lg:px-2">
                    <span className="truncate text-small text-text">{request.assignee}</span>
                  </div>
                  <div className="flex items-center lg:px-2">
                    <span
                      className={cn("text-small font-semibold", dueToneClass[request.dueTone])}
                    >
                      {request.due}
                    </span>
                  </div>
                  <div className="flex items-center lg:px-2">
                    <span
                      className={cn(
                        "rounded-sm px-2 py-1 text-caption font-semibold",
                        statusToneClass[request.statusTone],
                      )}
                    >
                      {request.status}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}

          <div className="flex-1" />
          <div className="flex h-11 items-center justify-between gap-3">
            <p className="text-caption text-text-muted">
              {data.alerts.activeRequests === 1
                ? "1 solicitação ativa"
                : `${data.alerts.activeRequests} solicitações ativas`}
            </p>
            <Link
              href="/solicitacoes"
              className="shrink-0 text-small font-semibold text-focus hover:underline"
            >
              Ver todas →
            </Link>
          </div>
        </section>

        <section aria-labelledby="upcoming-events" className="flex min-w-0 flex-col gap-2">
          <div className="flex h-11 items-center justify-between gap-3">
            <h2
              id="upcoming-events"
              className="font-display text-title font-semibold tracking-title text-primary"
            >
              Próximos eventos
            </h2>
            <Link
              href="/cronograma"
              className="shrink-0 text-small font-semibold text-focus hover:underline"
            >
              Ver cronograma →
            </Link>
          </div>

          {data.events.length === 0 ? (
            <p className="rounded-md border border-border bg-surface p-4 text-small text-text-muted">
              Nenhum evento nos próximos 7 dias.
            </p>
          ) : (
            <ul className="flex flex-col gap-2">
              {data.events.map((event) => (
                <li
                  key={event.id}
                  className="flex min-h-[100px] items-center gap-3 rounded-md border border-border bg-surface p-3"
                >
                  <div className="flex h-[68px] w-[46px] shrink-0 flex-col items-center justify-center gap-0.5 rounded-sm bg-fill-1">
                    <span className="font-display text-title font-bold tracking-title text-primary">
                      {event.day}
                    </span>
                    <span className="text-caption font-semibold tracking-caption text-focus">
                      {event.month}
                    </span>
                  </div>
                  <div className="flex min-w-0 flex-col gap-1.5">
                    <p className="truncate text-small font-semibold text-primary">
                      {event.title}
                    </p>
                    <p className="truncate text-small text-text-muted">{event.meta}</p>
                    {event.responsible ? (
                      <p className="line-clamp-2 text-small font-semibold text-success-text">
                        {event.responsible}
                      </p>
                    ) : null}
                    {event.notice ? (
                      <span className="w-fit rounded-sm bg-warn-bg px-2 py-1 text-caption font-semibold text-warn-text">
                        {event.notice}
                      </span>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          )}

          <div className="flex-1" />
          <section
            aria-label="Atividade recente"
            className="flex flex-col gap-1.5 border-t border-divider pt-3"
          >
            <p className="text-caption font-semibold uppercase tracking-caption text-text-muted">
              Atividade recente
            </p>
            {data.activities.length === 0 ? (
              <p className="text-small text-text-muted">Sem atividade registrada.</p>
            ) : (
              <ul className="flex flex-col gap-1.5">
                {data.activities.map((activity) => (
                  <li key={activity.id} className="flex min-h-[22px] items-center gap-2">
                    <span
                      aria-hidden="true"
                      className={cn(
                        "h-1.5 w-1.5 shrink-0 rounded-sm",
                        activityToneClass[activity.tone],
                      )}
                    />
                    <span className="min-w-0 flex-1 truncate text-small text-text">
                      {activity.description}
                    </span>
                    <span className="shrink-0 text-caption text-text-muted">
                      {activity.when}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </section>
      </div>
    </div>
  );
}
