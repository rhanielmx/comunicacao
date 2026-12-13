import { CalendarDays, ChevronLeft, ChevronRight, FileQuestion, Plus } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import {
  ReadOnlyBadge,
  ReadOnlyBanner,
  StateScreen,
} from "@/components/ui/state-screen";
import { requestStatusLabels } from "@/lib/labels";
import { statusToneFor, type DashboardTone } from "@/lib/presentation";
import type {
  ScheduleData,
  ScheduleDay,
  ScheduleRequest,
  ScheduleView,
} from "@/lib/services/schedule";
import {
  addMonthsToAnchor,
  dayCountLabel,
  weekdayLabel,
  type ScheduleRange,
} from "@/lib/services/schedule";
import { cn } from "@/lib/utils";

type ScheduleViewProps = {
  data: ScheduleData;
  range: ScheduleRange;
  canMutate: boolean;
};

const viewTabs: { view: ScheduleView; label: string }[] = [
  { view: "month", label: "Mês" },
  { view: "week", label: "Semana" },
  { view: "list", label: "Lista" },
];

const statusToneClass: Record<DashboardTone, string> = {
  danger: "bg-danger-bg text-danger-text",
  success: "bg-success-bg text-success-text",
  neutral: "bg-fill-1 text-text-muted",
  warn: "bg-warn-bg text-warn-text",
  soft: "bg-fill-2 text-text-muted",
};

function hrefFor(view: ScheduleView, target: ScheduleRange): string {
  const params = new URLSearchParams({
    view,
    y: String(target.year),
    m: String(target.month + 1),
    d: String(target.day),
  });
  return `/cronograma?${params.toString()}`;
}

function TabLink({
  view,
  label,
  range,
  active,
}: {
  view: ScheduleView;
  label: string;
  range: ScheduleRange;
  active: boolean;
}) {
  return (
    <Link
      href={hrefFor(view, range)}
      aria-current={active ? "page" : undefined}
      className={cn(
        "inline-flex min-h-11 w-full items-center justify-center rounded-sm px-4 text-small font-semibold sm:w-auto",
        active
          ? "bg-primary text-on-dark"
          : "border border-divider bg-surface text-text-muted hover:text-primary",
      )}
    >
      {label}
    </Link>
  );
}

function Chip({ children, tone }: { children: React.ReactNode; tone: "event" | "due" }) {
  return (
    <span
      className={cn(
        "block w-full truncate rounded-sm px-1.5 py-0.5 text-caption font-semibold",
        tone === "event"
          ? "bg-tint-selected text-focus"
          : "bg-success-bg text-success-text",
      )}
    >
      {children}
    </span>
  );
}

function DayCell({ day }: { day: ScheduleDay }) {
  return (
    <div
      className={cn(
        "flex min-h-24 flex-col gap-1 border-r border-b border-divider p-2 last:border-r-0",
        !day.inMonth && "bg-fill-1",
      )}
    >
      <span
        className={cn(
          "text-caption font-semibold",
          day.inMonth ? "text-primary" : "text-text-placeholder",
        )}
      >
        {String(day.day).padStart(2, "0")}
      </span>
      {day.events.map((event) => (
        <Link
          key={event.id}
          href={`/eventos/${event.id}`}
          className="rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
          title={event.title}
        >
          <Chip tone="event">{event.title}</Chip>
        </Link>
      ))}
      {day.requests.length > 0 ? (
        <Link
          href={`/solicitacoes?dueDateFrom=${day.iso}&dueDateTo=${day.iso}`}
          title={day.requests.map((request) => request.title).join(", ")}
          className="rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
        >
          <Chip tone="due">{dayCountLabel(day.requests.length)}</Chip>
        </Link>
      ) : null}
    </div>
  );
}

function MonthGrid({ data }: { data: ScheduleData }) {
  return (
    <div className="overflow-x-auto rounded-md border border-divider bg-surface">
      <div className="min-w-[980px]">
        <div className="grid grid-cols-7 border-b border-divider bg-fill-1">
          {["SEG", "TER", "QUA", "QUI", "SEX", "SÁB", "DOM"].map((label) => (
            <span
              key={label}
              className="border-r border-divider px-2 py-2 text-caption font-semibold uppercase tracking-caption text-text-muted last:border-r-0"
            >
              {label}
            </span>
          ))}
        </div>
        {data.weeks.map((week, index) => (
          <div key={`${week[0]?.iso}-${index}`} className="grid grid-cols-7">
            {week.map((day) => (
              <DayCell key={day.iso} day={day} />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

function WeekColumns({ data }: { data: ScheduleData }) {
  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-7">
      {data.days.map((day) => (
        <section
          key={day.iso}
          className="flex min-w-0 flex-col gap-2 rounded-md border border-divider bg-surface p-3"
        >
          <div className="flex items-baseline justify-between gap-2 border-b border-divider pb-2">
            <span className="font-display text-title font-semibold tracking-title text-primary">
              {String(day.day).padStart(2, "0")}
            </span>
            <span className="text-caption font-semibold uppercase tracking-caption text-text-muted">
              {weekdayLabel(day.iso)}
            </span>
          </div>
          {day.events.map((event) => (
            <Link
              key={event.id}
              href={`/eventos/${event.id}`}
              className="rounded-sm border-l-[3px] border-focus bg-tint-selected px-2 py-1.5 text-small font-semibold text-primary hover:underline"
            >
              {event.title}
            </Link>
          ))}
          {day.requests.map((request) => (
            <RequestLink key={request.id} request={request} compact />
          ))}
          {day.events.length === 0 && day.requests.length === 0 ? (
            <p className="py-2 text-caption text-text-placeholder">Sem prazos</p>
          ) : null}
        </section>
      ))}
    </div>
  );
}

function RequestLink({
  request,
  compact = false,
}: {
  request: ScheduleRequest;
  compact?: boolean;
}) {
  return (
    <Link
      href={`/solicitacoes/${request.id}`}
      className="flex min-w-0 flex-col gap-1 rounded-sm border-l-[3px] border-success bg-success-bg px-2 py-1.5 hover:underline"
    >
      <span className={cn("truncate text-small font-semibold text-primary")}>
        {request.title}
      </span>
      <span className="truncate text-caption text-text-muted">
        {request.code}
        {compact ? "" : ` · ${request.assigneeName ?? "Sem responsável"}`}
      </span>
    </Link>
  );
}

function ListView({ data }: { data: ScheduleData }) {
  return (
    <ul className="overflow-hidden rounded-md border border-divider bg-surface">
      {data.list.map((entry) => (
        <li
          key={entry.id}
          className="flex flex-col gap-2 border-b border-divider px-4 py-3 last:border-b-0 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex min-w-0 flex-col gap-1">
            <span className="text-caption font-semibold text-text-muted">
              {entry.iso.split("-").reverse().join("/")} · {entry.meta}
            </span>
            <Link
              href={
                entry.kind === "request"
                  ? `/solicitacoes/${entry.id.replace("request-", "")}`
                  : `/eventos/${entry.id.replace("event-", "")}`
              }
              className="truncate text-small font-semibold text-primary hover:underline"
            >
              {entry.title}
            </Link>
          </div>
          {entry.status ? (
            <span
              className={cn(
                "w-fit rounded-sm px-2 py-1 text-caption font-semibold",
                statusToneClass[statusToneFor(entry.status)],
              )}
            >
              {requestStatusLabels[entry.status]}
            </span>
          ) : (
            <span className="w-fit rounded-sm bg-tint-selected px-2 py-1 text-caption font-semibold text-focus">
              Evento
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}

export function ScheduleView({ data, range, canMutate }: ScheduleViewProps) {
  const previous = addMonthsToAnchor(range, -1);
  const next = addMonthsToAnchor(range, 1);

  return (
    <div className="flex flex-col gap-6">
      {canMutate ? null : (
        <ReadOnlyBanner>
          Acesso somente leitura — você pode consultar prazos e eventos, mas não
          criar solicitações. Peça permissão à administração.
        </ReadOnlyBanner>
      )}

      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-2">
          <p className="text-caption font-semibold uppercase tracking-caption text-text-muted">
            Produção · America/Fortaleza
          </p>
          <h1 className="font-display text-headline font-bold tracking-headline text-primary">
            Cronograma
          </h1>
          <p className="text-small text-text-muted">
            {data.periodLabel} · {data.list.length}{" "}
            {data.list.length === 1 ? "compromisso" : "compromissos"}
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

      <section aria-label="Controles do cronograma" className="flex flex-col gap-3">
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
          <div className="grid grid-cols-3 gap-2 sm:flex sm:flex-wrap">
            {viewTabs.map((tab) => (
              <TabLink
                key={tab.view}
                view={tab.view}
                label={tab.label}
                range={range}
                active={data.view === tab.view}
              />
            ))}
          </div>
          <div className="flex items-center justify-between gap-1 sm:ml-auto sm:justify-start">
            <Link
              href={hrefFor(data.view, previous)}
              aria-label="Mês anterior"
              className="inline-flex size-11 items-center justify-center rounded-sm border border-divider bg-surface text-primary hover:bg-fill-1"
            >
              <ChevronLeft size={18} strokeWidth={1.75} aria-hidden="true" />
            </Link>
            <Link
              href={`/cronograma?view=${data.view}`}
              className="inline-flex min-h-11 items-center gap-2 rounded-sm border border-divider bg-surface px-3 text-small font-semibold text-primary hover:bg-fill-1"
            >
              <CalendarDays size={16} strokeWidth={1.75} aria-hidden="true" />
              Hoje
            </Link>
            <Link
              href={hrefFor(data.view, next)}
              aria-label="Próximo mês"
              className="inline-flex size-11 items-center justify-center rounded-sm border border-divider bg-surface text-primary hover:bg-fill-1"
            >
              <ChevronRight size={18} strokeWidth={1.75} aria-hidden="true" />
            </Link>
          </div>
        </div>
        {data.view === "month" ? (
          <p className="text-caption text-text-muted sm:hidden">
            Deslize para o lado para ver a semana completa.
          </p>
        ) : null}
      </section>

      {!data.hasData ? (
        <StateScreen
          icon={FileQuestion}
          tone="empty"
          meta={data.periodLabel}
          title="Nenhum prazo neste período"
          description="Escolha outro mês ou cadastre uma solicitação com prazo para vê-la aqui."
          primary={
            canMutate ? (
              <Button asChild>
                <Link href="/solicitacoes/nova">Criar solicitação</Link>
              </Button>
            ) : undefined
          }
          secondary={{ href: "/dashboard", label: "Voltar ao painel" }}
        />
      ) : data.view === "month" ? (
        <MonthGrid data={data} />
      ) : data.view === "week" ? (
        <WeekColumns data={data} />
      ) : (
        <ListView data={data} />
      )}
    </div>
  );
}
