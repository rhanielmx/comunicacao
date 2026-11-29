import { Prisma, RequestStatus } from "@prisma/client";

import { prisma } from "@/lib/db";
import {
  APP_TIME_ZONE,
  formatDate,
  formatShortDate,
  toDateOnly,
  todayISODate,
} from "@/lib/dates";
import {
  activityActionLabels,
  materialTypeLabels,
  requestStatusLabels,
} from "@/lib/labels";

import { getAlerts, UPCOMING_WINDOW_DAYS } from "./alerts";
import { FINAL_REQUEST_STATUSES, isRequestOverdue } from "./requests";

export type DashboardTone = "danger" | "success" | "neutral" | "warn" | "soft";
export type DueTone = "warn" | "primary" | "muted";

export type DashboardMetric = {
  label: string;
  value: string;
  highlight?: boolean;
};

export type DashboardRequestRow = {
  id: string;
  code: string;
  title: string;
  assignee: string;
  due: string;
  dueTone: DueTone;
  status: string;
  statusTone: DashboardTone;
};

export type DashboardEventRow = {
  id: string;
  day: string;
  month: string;
  title: string;
  meta: string;
  responsible?: string;
  notice?: string;
};

export type DashboardActivityRow = {
  id: string;
  description: string;
  when: string;
  tone: "success" | "warn";
};

export type DashboardData = {
  dateLabel: string;
  salutation: string;
  alerts: {
    overdueRequests: number;
    eventsWithoutRequest: number;
    activeRequests: number;
  };
  metrics: DashboardMetric[];
  requests: DashboardRequestRow[];
  events: DashboardEventRow[];
  activities: DashboardActivityRow[];
};

const statusToneMap: Record<RequestStatus, DashboardTone> = {
  RECEBIDO: "soft",
  AGUARDANDO_INFORMACOES: "warn",
  PLANEJADO: "neutral",
  EM_PRODUCAO: "success",
  EM_REVISAO: "neutral",
  AJUSTES_SOLICITADOS: "warn",
  PRONTO: "soft",
  PUBLICADO: "soft",
  CANCELADO: "neutral",
};

export function statusToneFor(status: RequestStatus): DashboardTone {
  return statusToneMap[status];
}

export function dueToneFor(
  dueDate: Date | null,
  status: RequestStatus,
  now: Date = new Date(),
): DueTone {
  if (!dueDate) return "muted";
  if (isRequestOverdue({ dueDate, status }, now)) return "warn";
  return "primary";
}

export function buildMetrics(
  counts: Partial<Record<RequestStatus, number>>,
  overdue: number,
): DashboardMetric[] {
  const value = (...statuses: RequestStatus[]) =>
    String(statuses.reduce((total, status) => total + (counts[status] ?? 0), 0)).padStart(2, "0");

  return [
    { label: "Pendentes", value: value(RequestStatus.RECEBIDO, RequestStatus.PLANEJADO) },
    { label: "Em produção", value: value(RequestStatus.EM_PRODUCAO) },
    {
      label: "Em revisão",
      value: value(RequestStatus.EM_REVISAO, RequestStatus.AJUSTES_SOLICITADOS),
    },
    { label: "Prontos", value: value(RequestStatus.PRONTO, RequestStatus.PUBLICADO) },
    { label: "Atrasados", value: String(overdue).padStart(2, "0"), highlight: overdue > 0 },
  ];
}

export function relativeTime(value: Date, now: Date = new Date()): string {
  const minutes = Math.max(0, Math.floor((now.getTime() - value.getTime()) / 60_000));
  if (minutes < 1) return "agora";
  if (minutes < 60) return `há ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `há ${hours} h`;
  const days = Math.floor(hours / 24);
  return days === 1 ? "ontem" : `há ${days} dias`;
}

function greeting(now: Date) {
  const dateLabel = new Intl.DateTimeFormat("pt-BR", {
    timeZone: APP_TIME_ZONE,
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(now);
  const hour = Number(
    new Intl.DateTimeFormat("pt-BR", {
      timeZone: APP_TIME_ZONE,
      hour: "numeric",
      hour12: false,
    }).format(now),
  );
  const salutation = hour < 12 ? "Bom dia" : hour < 18 ? "Boa tarde" : "Boa noite";
  return { dateLabel, salutation };
}

const requestSelect = {
  id: true,
  code: true,
  title: true,
  dueDate: true,
  status: true,
  assignee: { select: { name: true } },
} satisfies Prisma.RequestSelect;

function monthLabel(date: Date): string {
  return new Intl.DateTimeFormat("pt-BR", { month: "short", timeZone: "UTC" })
    .format(date)
    .replace(".", "")
    .toUpperCase();
}

export async function getDashboardData(now: Date = new Date()): Promise<DashboardData> {
  const today = toDateOnly(todayISODate(now));
  const windowEnd = new Date(today.getTime() + UPCOMING_WINDOW_DAYS * 86_400_000);

  const [counts, requests, events, alerts, activities] = await Promise.all([
    prisma.request.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.request.findMany({
      select: requestSelect,
      where: { status: { notIn: FINAL_REQUEST_STATUSES } },
      orderBy: [{ updatedAt: "desc" }],
      take: 5,
    }),
    prisma.event.findMany({
      where: { date: { gte: today, lte: windowEnd } },
      select: {
        id: true,
        title: true,
        date: true,
        location: true,
        requests: {
          select: {
            materialType: true,
            assignee: { select: { name: true } },
          },
        },
      },
      orderBy: [{ date: "asc" }, { title: "asc" }],
      take: 3,
    }),
    getAlerts(now),
    prisma.activity.findMany({
      select: {
        id: true,
        action: true,
        entityType: true,
        metadata: true,
        createdAt: true,
        actor: { select: { name: true } },
      },
      orderBy: [{ createdAt: "desc" }],
      take: 3,
    }),
  ]);

  const statusCounts = Object.fromEntries(
    counts.map((item) => [item.status, item._count._all]),
  ) as Partial<Record<RequestStatus, number>>;
  const overdue = alerts.byKind.OVERDUE.length;
  const activeRequests = Object.entries(statusCounts).reduce(
    (total, [status, count]) =>
      FINAL_REQUEST_STATUSES.includes(status as RequestStatus) ? total : total + count,
    0,
  );

  const eventRows: DashboardEventRow[] = events.map((event) => {
    const owners = new Map<string, Set<string>>();
    for (const request of event.requests) {
      const type = materialTypeLabels[request.materialType];
      const name = request.assignee?.name ?? "Sem responsável";
      if (!owners.has(type)) owners.set(type, new Set());
      owners.get(type)?.add(name);
    }
    const responsible = [...owners.entries()]
      .map(([type, names]) => `${type}: ${[...names].join(", ")}`)
      .join(" · ");
    const notice =
      event.requests.length === 0
        ? "Sem solicitação"
        : event.requests.every((request) => !request.assignee)
          ? "Sem responsável de comunicação"
          : undefined;

    return {
      id: event.id,
      day: new Intl.DateTimeFormat("pt-BR", { day: "2-digit", timeZone: "UTC" }).format(
        event.date,
      ),
      month: monthLabel(event.date),
      title: event.title,
      meta: [event.location, formatDate(event.date)]
        .filter(Boolean)
        .join(" · "),
      responsible: responsible || undefined,
      notice,
    };
  });

  const activityRows: DashboardActivityRow[] = activities.map((activity) => {
    const metadata =
      activity.metadata && typeof activity.metadata === "object" && !Array.isArray(activity.metadata)
        ? (activity.metadata as Record<string, unknown>)
        : {};
    const subject =
      typeof metadata.title === "string"
        ? metadata.title
        : typeof metadata.code === "string"
          ? metadata.code
          : activity.entityType;
    const actor = activity.actor?.name ?? "Equipe";
    return {
      id: activity.id,
      description: `${actor} ${activityActionLabels[activity.action]} ${subject}`,
      when: relativeTime(activity.createdAt, now),
      tone: activity.action === "UPLOAD" || activity.action === "PASSWORD_CHANGE" ? "warn" : "success",
    };
  });

  return {
    ...greeting(now),
    alerts: {
      overdueRequests: overdue,
      eventsWithoutRequest: alerts.byKind.NO_REQUEST.length,
      activeRequests,
    },
    metrics: buildMetrics(statusCounts, overdue),
    requests: requests.map((request) => ({
      id: request.id,
      code: request.code,
      title: request.title,
      assignee: request.assignee?.name ?? "Sem responsável",
      due: request.dueDate ? formatShortDate(request.dueDate) : "Sem prazo",
      dueTone: dueToneFor(request.dueDate, request.status, now),
      status: isRequestOverdue(request, now)
        ? "Atrasado"
        : requestStatusLabels[request.status],
      statusTone: isRequestOverdue(request, now)
        ? ("danger" as DashboardTone)
        : statusToneFor(request.status),
    })),
    events: eventRows,
    activities: activityRows,
  };
}
