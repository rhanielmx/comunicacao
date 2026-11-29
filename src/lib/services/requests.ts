import {
  ActivityAction,
  MaterialType,
  OriginChannel,
  Priority,
  Prisma,
  RequestStatus,
  Role,
} from "@prisma/client";

import { toDateOnly, todayISODate } from "@/lib/dates";
import { prisma } from "@/lib/db";
import {
  materialTypeLabels,
  originChannelLabels,
  priorityLabels,
  requestStatusLabels,
} from "@/lib/labels";
import {
  createRequestSchema,
  updateRequestSchema,
  type CreateRequestInput,
  type ListRequestsFilters,
  type UpdateRequestInput,
} from "@/lib/schemas/requests";

import { allocateRequestSequence } from "./request-numbering";

export class RequestNotFoundError extends Error {
  constructor() {
    super("Solicitação não encontrada.");
    this.name = "RequestNotFoundError";
  }
}

export class AssigneeNotFoundError extends Error {
  constructor() {
    super("Responsável não encontrado.");
    this.name = "AssigneeNotFoundError";
  }
}

/** Status que encerram a pendência: não contam como atraso (D17). */
export const FINAL_REQUEST_STATUSES: RequestStatus[] = [
  RequestStatus.PRONTO,
  RequestStatus.PUBLICADO,
  RequestStatus.CANCELADO,
];

export function canMutateRequests(role: Role): boolean {
  return role === "ADMIN" || role === "EDITOR";
}

export function isRequestOverdue(
  request: { dueDate: Date | null; status: RequestStatus },
  now: Date = new Date(),
): boolean {
  if (!request.dueDate) return false;
  if (FINAL_REQUEST_STATUSES.includes(request.status)) return false;
  return request.dueDate.toISOString().slice(0, 10) < todayISODate(now);
}

export type RequestChange = {
  field: string;
  label: string;
  from: string | null;
  to: string | null;
};

/** Quais registros de Activity uma mudança deve gerar (D11, D12). */
export function activityActionsForChanges(changes: RequestChange[]): ActivityAction[] {
  const actions: ActivityAction[] = [];
  if (changes.some((change) => change.field === "status")) {
    actions.push(ActivityAction.STATUS_CHANGE);
  }
  if (changes.some((change) => change.field === "assigneeId")) {
    actions.push(ActivityAction.ASSIGN);
  }
  if (
    changes.some(
      (change) =>
        change.field !== "status" && change.field !== "assigneeId",
    )
  ) {
    actions.push(ActivityAction.UPDATE);
  }
  return actions;
}

export function changesForActivity(
  changes: RequestChange[],
  action: ActivityAction,
): RequestChange[] {
  if (action === ActivityAction.STATUS_CHANGE) {
    return changes.filter((change) => change.field === "status");
  }
  if (action === ActivityAction.ASSIGN) {
    return changes.filter((change) => change.field === "assigneeId");
  }
  return changes.filter(
    (change) => change.field !== "status" && change.field !== "assigneeId",
  );
}

function nullableText(value: string | null | undefined): string | null {
  return value && value.trim() !== "" ? value : null;
}

function dateOnlyValue(value: Date | string | null | undefined): string | null {
  if (!value) return null;
  return typeof value === "string" ? value : value.toISOString().slice(0, 10);
}

/** Cria solicitação incompleta: título é obrigatório, o resto tem padrão (F2.4). */
export async function createRequest(
  input: CreateRequestInput,
  actorId?: string,
) {
  const parsed = createRequestSchema.parse(input);

  return prisma.$transaction(async (tx) => {
    const { code, year } = await allocateRequestSequence(tx);
    const request = await tx.request.create({
      data: {
        code,
        year,
        title: parsed.title,
        description: parsed.description ?? null,
        requesterName: parsed.requesterName ?? "Não informado",
        requesterContact: parsed.requesterContact ?? null,
        originChannel: parsed.originChannel ?? OriginChannel.OUTROS,
        ministryId: parsed.ministryId ?? null,
        eventId: parsed.eventId ?? null,
        materialType: parsed.materialType ?? MaterialType.OUTROS,
        priority: parsed.priority ?? Priority.MEDIA,
        status: RequestStatus.RECEBIDO,
        dueDate: parsed.dueDate ? toDateOnly(parsed.dueDate) : null,
        notes: parsed.notes ?? null,
        assigneeId: parsed.assigneeId ?? null,
        createdById: actorId ?? null,
      },
    });

    await tx.activity.create({
      data: {
        action: ActivityAction.CREATE,
        entityType: "Request",
        entityId: request.id,
        requestId: request.id,
        actorId: actorId ?? null,
        metadata: { code: request.code, title: request.title },
      },
    });

    return request;
  });
}

/** Atualiza campos presentes e grava um Activity por tipo de mudança. */
export async function updateRequest(
  id: string,
  input: UpdateRequestInput,
  actorId?: string,
) {
  const parsed = updateRequestSchema.parse(input);

  return prisma.$transaction(async (tx) => {
    const current = await tx.request.findUnique({
      where: { id },
      include: { assignee: { select: { name: true } } },
    });
    if (!current) throw new RequestNotFoundError();

    const data: Prisma.RequestUpdateInput = {};
    const changes: RequestChange[] = [];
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
    if (parsed.description !== undefined) {
      const next = parsed.description;
      if (next !== nullableText(current.description)) {
        data.description = next;
        compare("description", "Descrição", nullableText(current.description), next);
      }
    }
    if (parsed.requesterName !== undefined) {
      const next = parsed.requesterName ?? "Não informado";
      if (next !== current.requesterName) {
        data.requesterName = next;
        compare("requesterName", "Solicitante", current.requesterName, next);
      }
    }
    if (parsed.requesterContact !== undefined) {
      const next = parsed.requesterContact;
      if (next !== nullableText(current.requesterContact)) {
        data.requesterContact = next;
        compare(
          "requesterContact",
          "Contato",
          nullableText(current.requesterContact),
          next,
        );
      }
    }
    if (parsed.originChannel !== undefined) {
      const next = parsed.originChannel ?? OriginChannel.OUTROS;
      if (next !== current.originChannel) {
        data.originChannel = next;
        compare(
          "originChannel",
          "Canal de origem",
          originChannelLabels[current.originChannel],
          originChannelLabels[next],
        );
      }
    }
    if (parsed.ministryId !== undefined) {
      const next = parsed.ministryId;
      if (next !== current.ministryId) {
        data.ministry = next
          ? { connect: { id: next } }
          : { disconnect: true };
        compare("ministryId", "Ministério", current.ministryId, next);
      }
    }
    if (parsed.eventId !== undefined) {
      const next = parsed.eventId;
      if (next !== current.eventId) {
        data.event = next ? { connect: { id: next } } : { disconnect: true };
        compare("eventId", "Evento", current.eventId, next);
      }
    }
    if (parsed.materialType !== undefined) {
      const next = parsed.materialType ?? MaterialType.OUTROS;
      if (next !== current.materialType) {
        data.materialType = next;
        compare(
          "materialType",
          "Tipo de material",
          materialTypeLabels[current.materialType],
          materialTypeLabels[next],
        );
      }
    }
    if (parsed.priority !== undefined) {
      const next = parsed.priority ?? Priority.MEDIA;
      if (next !== current.priority) {
        data.priority = next;
        compare(
          "priority",
          "Prioridade",
          priorityLabels[current.priority],
          priorityLabels[next],
        );
      }
    }
    if (parsed.dueDate !== undefined) {
      const nextDueDate =
        parsed.dueDate === null ? null : dateOnlyValue(parsed.dueDate);
      if (nextDueDate !== dateOnlyValue(current.dueDate)) {
        data.dueDate = parsed.dueDate === null ? null : toDateOnly(parsed.dueDate);
        compare("dueDate", "Prazo", dateOnlyValue(current.dueDate), nextDueDate);
      }
    }
    if (parsed.notes !== undefined) {
      const next = parsed.notes;
      if (next !== nullableText(current.notes)) {
        data.notes = next;
        compare("notes", "Observações internas", nullableText(current.notes), next);
      }
    }
    if (parsed.assigneeId !== undefined) {
      const next = parsed.assigneeId;
      if (next !== current.assigneeId) {
        let assigneeName: string | null = null;
        if (next) {
          const assignee = await tx.user.findUnique({
            where: { id: next },
            select: { name: true },
          });
          if (!assignee) throw new AssigneeNotFoundError();
          data.assignee = { connect: { id: next } };
          assigneeName = assignee.name;
        } else {
          data.assignee = { disconnect: true };
        }
        compare("assigneeId", "Responsável", current.assignee?.name ?? null, assigneeName);
      }
    }
    if (parsed.status !== undefined && parsed.status !== current.status) {
      data.status = parsed.status;
      compare(
        "status",
        "Status",
        requestStatusLabels[current.status],
        requestStatusLabels[parsed.status],
      );
    }

    if (Object.keys(data).length === 0) return current;

    const updated = await tx.request.update({ where: { id }, data });

    for (const action of activityActionsForChanges(changes)) {
      await tx.activity.create({
        data: {
          action,
          entityType: "Request",
          entityId: id,
          requestId: id,
          actorId: actorId ?? null,
          metadata: {
            code: updated.code,
            changes: changesForActivity(changes, action),
          },
        },
      });
    }

    return updated;
  });
}

const requestListItemInclude = {
  assignee: { select: { id: true, name: true } },
  ministry: { select: { id: true, name: true } },
  event: { select: { id: true, title: true } },
} satisfies Prisma.RequestInclude;

export type RequestListItem = Prisma.RequestGetPayload<{
  include: typeof requestListItemInclude;
}> & { overdue: boolean };

export async function listRequests(
  filters: ListRequestsFilters = {},
): Promise<RequestListItem[]> {
  const now = new Date();
  const where: Prisma.RequestWhereInput = {};

  if (filters.search) {
    where.OR = [
      { code: { contains: filters.search, mode: "insensitive" } },
      { title: { contains: filters.search, mode: "insensitive" } },
      { requesterName: { contains: filters.search, mode: "insensitive" } },
    ];
  }
  if (filters.status || filters.overdue === "true") {
    where.status = {
      equals: filters.status,
      notIn: filters.overdue === "true" ? FINAL_REQUEST_STATUSES : undefined,
    };
  }
  if (filters.priority) where.priority = filters.priority;
  if (filters.ministryId) where.ministryId = filters.ministryId;
  if (filters.assigneeId) where.assigneeId = filters.assigneeId;
  if (filters.overdue === "true") {
    where.dueDate = { lt: toDateOnly(todayISODate(now)) };
  }
  if (filters.dueDateFrom || filters.dueDateTo) {
    where.dueDate = {
      ...(typeof where.dueDate === "object" ? where.dueDate : {}),
      ...(filters.dueDateFrom
        ? { gte: toDateOnly(filters.dueDateFrom) }
        : {}),
      ...(filters.dueDateTo
        ? { lte: toDateOnly(filters.dueDateTo) }
        : {}),
    };
  }

  const rows = await prisma.request.findMany({
    where,
    include: requestListItemInclude,
    orderBy: [{ createdAt: "desc" }],
    take: 200,
  });

  return rows.map((row) => ({ ...row, overdue: isRequestOverdue(row, now) }));
}

export async function getRequest(id: string) {
  return prisma.request.findUnique({
    where: { id },
    include: {
      assignee: { select: { id: true, name: true, email: true, functions: true } },
      createdBy: { select: { id: true, name: true } },
      ministry: { select: { id: true, name: true } },
      event: { select: { id: true, title: true, date: true } },
      activities: {
        orderBy: { createdAt: "desc" },
        include: { actor: { select: { name: true } } },
      },
      files: {
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          kind: true,
          filename: true,
          mimeType: true,
          size: true,
          version: true,
          createdAt: true,
        },
      },
      _count: { select: { files: true } },
    },
  });
}

export async function listRequestFormOptions() {
  const [ministries, users, events] = await Promise.all([
    prisma.ministry.findMany({
      where: { active: true },
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
    prisma.user.findMany({
      where: { active: true },
      orderBy: { name: "asc" },
      select: { id: true, name: true, functions: true },
    }),
    prisma.event.findMany({
      orderBy: { date: "desc" },
      take: 50,
      select: { id: true, title: true, date: true },
    }),
  ]);

  return { ministries, users, events };
}

export type RequestFormOptions = Awaited<
  ReturnType<typeof listRequestFormOptions>
>;

/** O cadastro continua possível mesmo sem ministérios, eventos ou responsáveis. */
export function hasRequestFormOptions(options: RequestFormOptions): boolean {
  return (
    options.ministries.length > 0 ||
    options.users.length > 0 ||
    options.events.length > 0
  );
}

/** Cadastro com só o título: todos os opcionais seguem com o padrão de criação. */
export function isRequestOnlyTitle(request: {
  description: string | null;
  requesterName: string;
  requesterContact: string | null;
  originChannel: OriginChannel;
  ministryId: string | null;
  eventId: string | null;
  materialType: MaterialType;
  priority: Priority;
  dueDate: Date | null;
  notes: string | null;
  assigneeId: string | null;
  status: RequestStatus;
}): boolean {
  return (
    request.status === RequestStatus.RECEBIDO &&
    request.description === null &&
    request.requesterName === "Não informado" &&
    request.requesterContact === null &&
    request.originChannel === OriginChannel.OUTROS &&
    request.ministryId === null &&
    request.eventId === null &&
    request.materialType === MaterialType.OUTROS &&
    request.priority === Priority.MEDIA &&
    request.dueDate === null &&
    request.notes === null &&
    request.assigneeId === null
  );
}
