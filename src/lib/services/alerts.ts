import "server-only";

import { Prisma, RequestStatus } from "@prisma/client";

import { prisma } from "@/lib/db";
import { formatDate, toDateOnly, todayISODate } from "@/lib/dates";
import type { AlertKind } from "@/lib/schemas/events";

import { isRequestOverdue } from "./requests";

const DAY_IN_MS = 86_400_000;

/** Fronteira inclusiva: hoje até o sétimo dia em America/Fortaleza (D17). */
export const UPCOMING_WINDOW_DAYS = 7;

export type AlertRequest = {
  id: string;
  title: string;
  dueDate: Date | null;
  status: RequestStatus;
  assigneeId: string | null;
  eventId: string | null;
};

export type AlertEvent = {
  id: string;
  title: string;
  date: Date;
  requests: readonly AlertRequest[];
};

export type AlertItem = {
  id: string;
  kind: AlertKind;
  title: string;
  detail: string;
  eventId?: string;
  requestId?: string;
};

export type AlertSnapshot = {
  items: AlertItem[];
  byKind: Record<AlertKind, AlertItem[]>;
  eventIdsByKind: Record<AlertKind, string[]>;
};

const alertKinds: AlertKind[] = [
  "OVERDUE",
  "UPCOMING",
  "NO_REQUEST",
  "IN_PRODUCTION",
  "NO_OWNER",
];

function emptyByKind<T>(create: () => T): Record<AlertKind, T> {
  return {
    OVERDUE: create(),
    UPCOMING: create(),
    NO_REQUEST: create(),
    IN_PRODUCTION: create(),
    NO_OWNER: create(),
  };
}

export function isUpcomingEvent(
  event: { date: Date },
  now: Date = new Date(),
): boolean {
  const today = Date.parse(`${todayISODate(now)}T00:00:00.000Z`);
  const day = Date.parse(`${event.date.toISOString().slice(0, 10)}T00:00:00.000Z`);
  return (
    !Number.isNaN(day) &&
    day >= today &&
    day <= today + UPCOMING_WINDOW_DAYS * DAY_IN_MS
  );
}

/**
 * Regras puras de alerta. `standaloneRequests` são pedidos sem evento;
 * eventos e pedidos já vinculados vêm em `events`.
 */
export function buildAlerts(
  events: readonly AlertEvent[],
  standaloneRequests: readonly AlertRequest[] = [],
  now: Date = new Date(),
): AlertSnapshot {
  const byKind = emptyByKind<AlertItem[]>(() => []);
  const eventIdSets = emptyByKind<Set<string>>(() => new Set<string>());

  const add = (item: AlertItem) => {
    byKind[item.kind].push(item);
    if (item.eventId) eventIdSets[item.kind].add(item.eventId);
  };

  for (const event of events) {
    if (isUpcomingEvent(event, now)) {
      add({
        id: `UPCOMING-event-${event.id}`,
        kind: "UPCOMING",
        title: event.title,
        detail: `Data: ${formatDate(event.date)}`,
        eventId: event.id,
      });
    }
    if (event.requests.length === 0) {
      add({
        id: `NO_REQUEST-event-${event.id}`,
        kind: "NO_REQUEST",
        title: event.title,
        detail: "Nenhuma solicitação de comunicação vinculada.",
        eventId: event.id,
      });
    } else if (!event.requests.some((request) => Boolean(request.assigneeId))) {
      add({
        id: `NO_OWNER-event-${event.id}`,
        kind: "NO_OWNER",
        title: event.title,
        detail: `${event.requests.length} ${
          event.requests.length === 1 ? "pedido vinculado" : "pedidos vinculados"
        }, nenhum com responsável de comunicação.`,
        eventId: event.id,
      });
    }
  }

  const seenRequests = new Set<string>();
  const allRequests = [
    ...events.flatMap((event) => event.requests),
    ...standaloneRequests,
  ];
  for (const request of allRequests) {
    if (seenRequests.has(request.id)) continue;
    seenRequests.add(request.id);

    if (isRequestOverdue(request, now)) {
      add({
        id: `OVERDUE-request-${request.id}`,
        kind: "OVERDUE",
        title: request.title,
        detail: request.dueDate
          ? `Prazo vencido em ${formatDate(request.dueDate)}.`
          : "Prazo vencido.",
        eventId: request.eventId ?? undefined,
        requestId: request.id,
      });
    }
    if (request.status === RequestStatus.EM_PRODUCAO) {
      add({
        id: `IN_PRODUCTION-request-${request.id}`,
        kind: "IN_PRODUCTION",
        title: request.title,
        detail: "Em produção.",
        eventId: request.eventId ?? undefined,
        requestId: request.id,
      });
    }
  }

  return {
    items: alertKinds.flatMap((kind) => byKind[kind]),
    byKind,
    eventIdsByKind: Object.fromEntries(
      alertKinds.map((kind) => [kind, [...eventIdSets[kind]]]),
    ) as Record<AlertKind, string[]>,
  };
}

const alertRequestSelect = {
  id: true,
  title: true,
  dueDate: true,
  status: true,
  assigneeId: true,
  eventId: true,
} satisfies Prisma.RequestSelect;

/** Alimenta o dashboard e o filtro de alertas da lista de eventos. */
export async function getAlerts(now: Date = new Date()): Promise<AlertSnapshot> {
  const today = toDateOnly(todayISODate(now));
  const [events, standaloneRequests] = await Promise.all([
    prisma.event.findMany({
      include: { requests: { select: alertRequestSelect } },
      orderBy: [{ date: "asc" }, { title: "asc" }],
    }),
    prisma.request.findMany({
      where: {
        eventId: null,
        OR: [{ dueDate: { lt: today } }, { status: RequestStatus.EM_PRODUCAO }],
      },
      select: alertRequestSelect,
    }),
  ]);

  return buildAlerts(events, standaloneRequests, now);
}
