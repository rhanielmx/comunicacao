import "server-only";

import type { MaterialType, RequestStatus } from "@prisma/client";

import { prisma } from "@/lib/db";
import { formatShortDate, todayISODate } from "@/lib/dates";

/**
 * Cronograma é visão derivada: lê pedidos e eventos, nunca cria registros (D19).
 * Toda aritmética é feita em UTC meia-noite porque prazos são date-only;
 * funções locais do date-fns deslocariam o dia em America/Fortaleza (UTC-3).
 */
export type ScheduleView = "month" | "week" | "list";

export type ScheduleRequest = {
  id: string;
  code: string;
  title: string;
  dueDate: Date | null;
  status: RequestStatus;
  materialType: MaterialType;
  assigneeName: string | null;
  eventTitle: string | null;
};

export type ScheduleEvent = {
  id: string;
  title: string;
  date: Date;
  location: string | null;
};

export type ScheduleDay = {
  iso: string;
  day: number;
  inMonth: boolean;
  requests: ScheduleRequest[];
  events: ScheduleEvent[];
};

export type ScheduleListEntry = {
  id: string;
  iso: string;
  kind: "request" | "event";
  title: string;
  meta: string;
  status: RequestStatus | null;
};

export type ScheduleData = {
  view: ScheduleView;
  periodLabel: string;
  weeks: ScheduleDay[][];
  days: ScheduleDay[];
  list: ScheduleListEntry[];
  hasData: boolean;
};

const DAY_MS = 86_400_000;

export function toISODate(value: Date | string): string {
  return typeof value === "string" ? value : value.toISOString().slice(0, 10);
}

export function utcDate(year: number, month: number, day: number): Date {
  return new Date(Date.UTC(year, month, day));
}

export function addUtcDays(value: Date, amount: number): Date {
  return new Date(value.getTime() + amount * DAY_MS);
}

export function startOfUtcMonth(value: Date): Date {
  return utcDate(value.getUTCFullYear(), value.getUTCMonth(), 1);
}

/** Semana começa na segunda-feira, como no boletim impresso. */
export function weekStart(value: Date): Date {
  const weekday = value.getUTCDay();
  return addUtcDays(value, weekday === 0 ? -6 : 1 - weekday);
}

export function monthGridDates(year: number, month: number): Date[] {
  const first = weekStart(utcDate(year, month, 1));
  return Array.from({ length: 42 }, (_, index) => addUtcDays(first, index));
}

export function buildMonthGrid(
  year: number,
  month: number,
  requests: readonly ScheduleRequest[],
  events: readonly ScheduleEvent[],
): ScheduleDay[][] {
  const byDate = new Map<string, ScheduleDay>();
  for (const date of monthGridDates(year, month)) {
    const iso = toISODate(date);
    byDate.set(iso, {
      iso,
      day: date.getUTCDate(),
      inMonth: date.getUTCMonth() === month,
      requests: [],
      events: [],
    });
  }

  for (const request of requests) {
    if (!request.dueDate) continue;
    byDate.get(toISODate(request.dueDate))?.requests.push(request);
  }
  for (const event of events) {
    byDate.get(toISODate(event.date))?.events.push(event);
  }

  const days = [...byDate.values()];
  const weeks: ScheduleDay[][] = [];
  for (let index = 0; index < days.length; index += 7) {
    weeks.push(days.slice(index, index + 7));
  }
  return weeks;
}

export function buildWeekDays(
  anchor: Date,
  requests: readonly ScheduleRequest[],
  events: readonly ScheduleEvent[],
): ScheduleDay[] {
  const monday = weekStart(anchor);
  return Array.from({ length: 7 }, (_, index) => {
    const date = addUtcDays(monday, index);
    const iso = toISODate(date);
    return {
      iso,
      day: date.getUTCDate(),
      inMonth: date.getUTCMonth() === anchor.getUTCMonth(),
      requests: requests.filter((request) => request.dueDate
        ? toISODate(request.dueDate) === iso
        : false),
      events: events.filter((event) => toISODate(event.date) === iso),
    };
  });
}

export function buildScheduleList(
  requests: readonly ScheduleRequest[],
  events: readonly ScheduleEvent[],
): ScheduleListEntry[] {
  const entries: ScheduleListEntry[] = [
    ...requests
      .filter((request) => Boolean(request.dueDate))
      .map((request) => ({
        id: `request-${request.id}`,
        iso: toISODate(request.dueDate as Date),
        kind: "request" as const,
        title: request.title,
        meta: `${request.code} · ${request.assigneeName ?? "Sem responsável"}${
          request.eventTitle ? ` · ${request.eventTitle}` : ""
        }`,
        status: request.status,
      })),
    ...events.map((event) => ({
      id: `event-${event.id}`,
      iso: toISODate(event.date),
      kind: "event" as const,
      title: event.title,
      meta: `Evento${event.location ? ` · ${event.location}` : ""}`,
      status: null,
    })),
  ];

  return entries.sort((a, b) =>
    a.iso === b.iso ? a.title.localeCompare(b.title, "pt-BR") : a.iso.localeCompare(b.iso),
  );
}

const scheduleRequestSelect = {
  id: true,
  code: true,
  title: true,
  dueDate: true,
  status: true,
  materialType: true,
  event: { select: { title: true } },
  assignee: { select: { name: true } },
} as const;

function mapRequest(
  request: {
    id: string;
    code: string;
    title: string;
    dueDate: Date | null;
    status: RequestStatus;
    materialType: MaterialType;
    event: { title: string } | null;
    assignee: { name: string } | null;
  },
): ScheduleRequest {
  return {
    id: request.id,
    code: request.code,
    title: request.title,
    dueDate: request.dueDate,
    status: request.status,
    materialType: request.materialType,
    assigneeName: request.assignee?.name ?? null,
    eventTitle: request.event?.title ?? null,
  };
}

function mapEvent(event: {
  id: string;
  title: string;
  date: Date;
  location: string | null;
}): ScheduleEvent {
  return { id: event.id, title: event.title, date: event.date, location: event.location };
}

export type ScheduleRange = {
  view: ScheduleView;
  year: number;
  month: number;
  day: number;
};

function rangeFor({ view, year, month, day }: ScheduleRange) {
  if (view === "week") {
    const first = weekStart(utcDate(year, month, day));
    return { from: first, to: addUtcDays(first, 6) };
  }
  const first = startOfUtcMonth(utcDate(year, month, 1));
  return { from: first, to: addUtcDays(first, view === "list" ? 34 : 41) };
}

function periodLabelFor({ view, year, month, day }: ScheduleRange): string {
  const anchor = utcDate(year, month, day);
  if (view === "week") {
    const first = weekStart(anchor);
    return `${formatShortDate(first)} a ${formatShortDate(addUtcDays(first, 6))}`;
  }
  if (view === "list") {
    const first = startOfUtcMonth(anchor);
    return `${formatShortDate(first)} a ${formatShortDate(addUtcDays(first, 34))}`;
  }
  return new Intl.DateTimeFormat("pt-BR", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(anchor);
}

export async function getScheduleData(range: ScheduleRange): Promise<ScheduleData> {
  const { from, to } = rangeFor(range);
  const [requests, events] = await Promise.all([
    prisma.request.findMany({
      where: { dueDate: { gte: from, lte: to } },
      select: scheduleRequestSelect,
      orderBy: [{ dueDate: "asc" }, { title: "asc" }],
    }),
    prisma.event.findMany({
      where: { date: { gte: from, lte: to } },
      select: { id: true, title: true, date: true, location: true },
      orderBy: [{ date: "asc" }, { title: "asc" }],
    }),
  ]);

  const mappedRequests = requests.map(mapRequest);
  const mappedEvents = events.map(mapEvent);
  const weeks = buildMonthGrid(range.year, range.month, mappedRequests, mappedEvents);
  const anchor = utcDate(range.year, range.month, range.day);
  const days =
    range.view === "week"
      ? buildWeekDays(anchor, mappedRequests, mappedEvents)
      : weeks.flat();
  const list = buildScheduleList(mappedRequests, mappedEvents);

  return {
    view: range.view,
    periodLabel: periodLabelFor(range),
    weeks,
    days,
    list,
    hasData: mappedRequests.length > 0 || mappedEvents.length > 0,
  };
}

/** Data âncora da URL em America/Fortaleza. */
export function anchorFromToday(now: Date = new Date()): ScheduleRange {
  const [year, month, day] = todayISODate(now).split("-").map(Number);
  return { view: "month", year, month: month - 1, day };
}

export function addMonthsToAnchor(range: ScheduleRange, amount: number): ScheduleRange {
  const date = utcDate(range.year, range.month + amount, 1);
  return {
    ...range,
    year: date.getUTCFullYear(),
    month: date.getUTCMonth(),
    day: 1,
  };
}

export function dayCountLabel(count: number): string {
  if (count === 0) return "Sem prazos";
  return count === 1 ? "1 prazo" : `${count} prazos`;
}

export function weekdayLabel(value: Date | string): string {
  const date = typeof value === "string" ? utcDate(
    Number(value.slice(0, 4)),
    Number(value.slice(5, 7)) - 1,
    Number(value.slice(8, 10)),
  ) : value;
  return new Intl.DateTimeFormat("pt-BR", {
    weekday: "short",
    timeZone: "UTC",
  }).format(date);
}

export function isSameDay(value: Date | string, now: Date = new Date()): boolean {
  return toISODate(value) === todayISODate(now);
}

export function upcomingWindowEnd(now: Date = new Date()): Date {
  return new Date(Date.parse(`${todayISODate(now)}T00:00:00.000Z`) + 7 * DAY_MS);
}
