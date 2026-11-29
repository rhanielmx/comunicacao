import {
  ActivityAction,
  MaterialType,
  Prisma,
  Role,
} from "@prisma/client";

import { APP_TIME_ZONE, toDateOnly } from "@/lib/dates";
import { prisma } from "@/lib/db";
import { materialTypeLabels } from "@/lib/labels";
import {
  createEventSchema,
  createMinistrySchema,
  listEventsSchema,
  updateEventSchema,
  updateMinistrySchema,
  type CreateEventInput,
  type CreateMinistryInput,
  type ListEventsFilters,
  type UpdateEventInput,
  type UpdateMinistryInput,
} from "@/lib/schemas/events";

export class EventForbiddenError extends Error {
  constructor() {
    super("Você não tem permissão para alterar eventos.");
    this.name = "EventForbiddenError";
  }
}

export class MinistryForbiddenError extends Error {
  constructor() {
    super("Somente a administração pode alterar ministérios.");
    this.name = "MinistryForbiddenError";
  }
}

export class EventNotFoundError extends Error {
  constructor() {
    super("Evento não encontrado.");
    this.name = "EventNotFoundError";
  }
}

export class MinistryNotFoundError extends Error {
  constructor() {
    super("Ministério não encontrado.");
    this.name = "MinistryNotFoundError";
  }
}

export class MinistryConflictError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "MinistryConflictError";
  }
}

export type MutationActor = { id?: string; role: Role };

export function canMutateEvents(role: Role): boolean {
  return role === "ADMIN" || role === "EDITOR";
}

export function canMutateMinistries(role: Role): boolean {
  return role === "ADMIN";
}

function assertEventRole(actor: MutationActor): void {
  if (!canMutateEvents(actor.role)) throw new EventForbiddenError();
}

function assertMinistryRole(actor: MutationActor): void {
  if (!canMutateMinistries(actor.role)) throw new MinistryForbiddenError();
}

/** Slug previsível a partir do nome, sem acentos e sem depender de locale. */
export function slugify(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 120);
}

/** Fortaleza não tem DST; o deslocamento é lido com Intl e não fixado à mão. */
function appOffsetMinutes(at: Date): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: APP_TIME_ZONE,
    timeZoneName: "shortOffset",
  }).formatToParts(at);
  const name = parts.find((part) => part.type === "timeZoneName")?.value ?? "GMT-3";
  const match = /^GMT([+-])(\d{1,2})(?::?(\d{2}))?$/.exec(name);
  if (!match) return -180;
  const sign = match[1] === "-" ? -1 : 1;
  return sign * (Number(match[2]) * 60 + Number(match[3] ?? 0));
}

/** Horário canônico do evento: data date-only + hora local em America/Fortaleza. */
export function eventStartsAt(date: string, time?: string | null): Date | null {
  if (!time) return null;
  const [year, month, day] = date.split("-").map(Number);
  const [hour, minute] = time.split(":").map(Number);
  const wallClock = Date.UTC(year, month - 1, day, hour, minute);
  const offset = appOffsetMinutes(new Date(wallClock));
  return new Date(wallClock - offset * 60_000);
}

function dateOnlyValue(value: Date): string {
  return value.toISOString().slice(0, 10);
}

function nullableText(value: string | null | undefined): string | null {
  return value && value.trim() !== "" ? value : null;
}

export type ResponsibleSource = {
  materialType: MaterialType;
  assignee: { name: string } | null;
};

export type EventResponsibleGroup = {
  materialType: MaterialType;
  label: string;
  names: string[];
};

/** Responsáveis do evento são derivados dos pedidos, agrupados por MaterialType (D7). */
export function groupEventResponsibles(
  requests: readonly ResponsibleSource[],
): EventResponsibleGroup[] {
  const grouped = new Map<MaterialType, Set<string>>();
  for (const request of requests) {
    const names = grouped.get(request.materialType) ?? new Set<string>();
    // Pedido sem responsável continua na área: a interface mostra "Sem responsável".
    if (request.assignee) names.add(request.assignee.name);
    grouped.set(request.materialType, names);
  }
  return [...grouped.entries()]
    .map(([materialType, names]) => ({
      materialType,
      label: materialTypeLabels[materialType],
      names: [...names].sort((a, b) => a.localeCompare(b, "pt-BR")),
    }))
    .sort((a, b) => a.label.localeCompare(b.label, "pt-BR"));
}

export function eventHasResponsible(
  requests: readonly { assigneeId: string | null }[],
): boolean {
  return requests.some((request) => Boolean(request.assigneeId));
}

export async function createMinistry(
  input: CreateMinistryInput,
  actor: MutationActor,
) {
  assertMinistryRole(actor);
  const parsed = createMinistrySchema.parse(input);
  const slug = parsed.slug ?? slugify(parsed.name);
  if (!slug) {
    throw new MinistryConflictError("Não foi possível gerar um slug para o nome informado.");
  }

  return prisma.$transaction(async (tx) => {
    const duplicate = await tx.ministry.findFirst({
      where: { OR: [{ name: parsed.name }, { slug }] },
      select: { name: true, slug: true },
    });
    if (duplicate) {
      throw new MinistryConflictError(
        duplicate.name === parsed.name
          ? "Já existe um ministério com esse nome."
          : "Já existe um ministério com esse slug.",
      );
    }

    const ministry = await tx.ministry.create({ data: { name: parsed.name, slug } });
    await tx.activity.create({
      data: {
        action: ActivityAction.CREATE,
        entityType: "Ministry",
        entityId: ministry.id,
        actorId: actor.id ?? null,
        metadata: { name: ministry.name, slug: ministry.slug },
      },
    });
    return ministry;
  });
}

export async function updateMinistry(
  id: string,
  input: UpdateMinistryInput,
  actor: MutationActor,
) {
  assertMinistryRole(actor);
  const parsed = updateMinistrySchema.parse({ ...input, id });

  return prisma.$transaction(async (tx) => {
    const current = await tx.ministry.findUnique({ where: { id } });
    if (!current) throw new MinistryNotFoundError();

    if (
      parsed.name !== undefined &&
      parsed.name !== current.name
    ) {
      const duplicate = await tx.ministry.findUnique({
        where: { name: parsed.name },
        select: { id: true },
      });
      if (duplicate && duplicate.id !== id) {
        throw new MinistryConflictError("Já existe um ministério com esse nome.");
      }
    }
    const nextSlug = parsed.slug ?? current.slug;
    if (nextSlug !== current.slug) {
      const duplicate = await tx.ministry.findUnique({
        where: { slug: nextSlug },
        select: { id: true },
      });
      if (duplicate && duplicate.id !== id) {
        throw new MinistryConflictError("Já existe um ministério com esse slug.");
      }
    }

    const data: Prisma.MinistryUpdateInput = {};
    const changes: { field: string; label: string; from: string | null; to: string | null }[] = [];
    const compare = (
      field: string,
      label: string,
      from: string | null,
      to: string | null,
    ) => {
      if (from !== to) changes.push({ field, label, from, to });
    };

    if (parsed.name !== undefined && parsed.name !== current.name) {
      data.name = parsed.name;
      compare("name", "Nome", current.name, parsed.name);
    }
    if (nextSlug !== current.slug) {
      data.slug = nextSlug;
      compare("slug", "Slug", current.slug, nextSlug);
    }
    if (parsed.active !== undefined && parsed.active !== current.active) {
      data.active = parsed.active;
      compare("active", "Situação", current.active ? "Ativo" : "Inativo", parsed.active ? "Ativo" : "Inativo");
    }
    if (Object.keys(data).length === 0) return current;

    const ministry = await tx.ministry.update({ where: { id }, data });
    await tx.activity.create({
      data: {
        action: ActivityAction.UPDATE,
        entityType: "Ministry",
        entityId: id,
        actorId: actor.id ?? null,
        metadata: { name: ministry.name, changes },
      },
    });
    return ministry;
  });
}

/** "Exclusão" preserva o seed e o histórico: o ministério é desativado. */
export async function deleteMinistry(id: string, actor: MutationActor) {
  assertMinistryRole(actor);

  return prisma.$transaction(async (tx) => {
    const current = await tx.ministry.findUnique({ where: { id } });
    if (!current) throw new MinistryNotFoundError();
    if (!current.active) return current;

    const ministry = await tx.ministry.update({
      where: { id },
      data: { active: false },
    });
    await tx.activity.create({
      data: {
        action: ActivityAction.DELETE,
        entityType: "Ministry",
        entityId: id,
        actorId: actor.id ?? null,
        metadata: { name: ministry.name, slug: ministry.slug, softDelete: true },
      },
    });
    return ministry;
  });
}

export async function listMinistries() {
  return prisma.ministry.findMany({
    orderBy: [{ active: "desc" }, { name: "asc" }],
    include: { _count: { select: { events: true, requests: true } } },
  });
}

export async function listEventFormOptions() {
  const ministries = await prisma.ministry.findMany({
    where: { active: true },
    orderBy: { name: "asc" },
    select: { id: true, name: true },
  });
  return { ministries };
}

export type EventFormOptions = Awaited<ReturnType<typeof listEventFormOptions>>;

const eventListInclude = {
  ministry: { select: { id: true, name: true } },
  requests: {
    select: {
      materialType: true,
      assignee: { select: { name: true } },
    },
  },
} satisfies Prisma.EventInclude;

export type EventListItem = Prisma.EventGetPayload<{
  include: typeof eventListInclude;
}> & { responsibles: EventResponsibleGroup[]; hasRequests: boolean };

/** `alertEventIds` vem do service de alertas quando há filtro por alerta. */
export async function listEvents(
  filters: ListEventsFilters = {},
  alertEventIds?: string[],
): Promise<EventListItem[]> {
  const parsed = listEventsSchema.parse(filters);
  const where: Prisma.EventWhereInput = {};
  if (parsed.from) where.date = { ...(where.date as object), gte: toDateOnly(parsed.from) };
  if (parsed.to) where.date = { ...(where.date as object), lte: toDateOnly(parsed.to) };
  if (parsed.ministryId) where.ministryId = parsed.ministryId;
  if (parsed.alert) where.id = { in: alertEventIds ?? [] };

  const rows = await prisma.event.findMany({
    where,
    include: eventListInclude,
    orderBy: [{ date: "asc" }, { startsAt: "asc" }, { title: "asc" }],
    take: 200,
  });

  return rows.map((event) => ({
    ...event,
    responsibles: groupEventResponsibles(event.requests),
    hasRequests: event.requests.length > 0,
  }));
}

export async function getEvent(id: string) {
  return prisma.event.findUnique({
    where: { id },
    include: {
      ministry: { select: { id: true, name: true } },
      requests: {
        orderBy: [{ dueDate: "asc" }, { title: "asc" }],
        include: { assignee: { select: { id: true, name: true } } },
      },
    },
  });
}

export type EventDetail = NonNullable<Awaited<ReturnType<typeof getEvent>>>;

export async function createEvent(
  input: CreateEventInput,
  actor: MutationActor,
) {
  assertEventRole(actor);
  const parsed = createEventSchema.parse(input);

  return prisma.$transaction(async (tx) => {
    if (parsed.ministryId) {
      const ministry = await tx.ministry.findUnique({
        where: { id: parsed.ministryId },
        select: { id: true },
      });
      if (!ministry) throw new MinistryNotFoundError();
    }

    const event = await tx.event.create({
      data: {
        title: parsed.title,
        description: parsed.description ?? null,
        date: toDateOnly(parsed.date),
        startsAt: eventStartsAt(parsed.date, parsed.time),
        location: parsed.location ?? null,
        coordination: parsed.coordination ?? null,
        ministryId: parsed.ministryId ?? null,
      },
    });
    await tx.activity.create({
      data: {
        action: ActivityAction.CREATE,
        entityType: "Event",
        entityId: event.id,
        actorId: actor.id ?? null,
        metadata: { title: event.title, date: dateOnlyValue(event.date) },
      },
    });
    return event;
  });
}

export async function updateEvent(
  id: string,
  input: UpdateEventInput,
  actor: MutationActor,
) {
  assertEventRole(actor);
  const parsed = updateEventSchema.parse({ ...input, id });

  return prisma.$transaction(async (tx) => {
    const current = await tx.event.findUnique({ where: { id } });
    if (!current) throw new EventNotFoundError();

    if (parsed.ministryId) {
      const ministry = await tx.ministry.findUnique({
        where: { id: parsed.ministryId },
        select: { id: true },
      });
      if (!ministry) throw new MinistryNotFoundError();
    }

    const data: Prisma.EventUpdateInput = {};
    const changes: { field: string; label: string; from: string | null; to: string | null }[] = [];
    const compare = (
      field: string,
      label: string,
      from: string | null,
      to: string | null,
    ) => {
      if (from !== to) changes.push({ field, label, from, to });
    };

    if (parsed.title !== undefined && parsed.title !== current.title) {
      data.title = parsed.title;
      compare("title", "Título", current.title, parsed.title);
    }
    if (parsed.date !== undefined && parsed.date !== dateOnlyValue(current.date)) {
      data.date = toDateOnly(parsed.date);
      compare("date", "Data", dateOnlyValue(current.date), parsed.date);
    }
    if (parsed.time !== undefined) {
      const next = eventStartsAt(parsed.date ?? dateOnlyValue(current.date), parsed.time);
      const previous = current.startsAt?.toISOString() ?? null;
      const nextValue = next?.toISOString() ?? null;
      if (previous !== nextValue) {
        data.startsAt = next;
        compare("startsAt", "Horário", previous, nextValue);
      }
    }
    for (const field of ["location", "coordination", "description"] as const) {
      const value = parsed[field];
      if (value === undefined) continue;
      const previous = nullableText(current[field]);
      if (value !== previous) {
        data[field] = value;
        const label =
          field === "location" ? "Local" : field === "coordination" ? "Coordenação" : "Descrição";
        compare(field, label, previous, value);
      }
    }
    if (parsed.ministryId !== undefined && parsed.ministryId !== current.ministryId) {
      if (parsed.ministryId) {
        data.ministry = { connect: { id: parsed.ministryId } };
      } else {
        data.ministry = { disconnect: true };
      }
      compare("ministryId", "Ministério", current.ministryId, parsed.ministryId);
    }

    if (Object.keys(data).length === 0) return current;

    const event = await tx.event.update({ where: { id }, data });
    await tx.activity.create({
      data: {
        action: ActivityAction.UPDATE,
        entityType: "Event",
        entityId: id,
        actorId: actor.id ?? null,
        metadata: { title: event.title, changes },
      },
    });
    return event;
  });
}

export async function deleteEvent(id: string, actor: MutationActor) {
  assertEventRole(actor);

  return prisma.$transaction(async (tx) => {
    const current = await tx.event.findUnique({ where: { id } });
    if (!current) throw new EventNotFoundError();

    // Pedidos vinculados são preservados: a FK usa onDelete: SetNull (D6).
    const event = await tx.event.delete({ where: { id } });
    await tx.activity.create({
      data: {
        action: ActivityAction.DELETE,
        entityType: "Event",
        entityId: id,
        actorId: actor.id ?? null,
        metadata: { title: event.title, date: dateOnlyValue(event.date) },
      },
    });
    return event;
  });
}
