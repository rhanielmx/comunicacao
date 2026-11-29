import {
  ActivityAction,
  Prisma,
  RequestStatus,
  Role,
  UserFunction,
} from "@prisma/client";

import { prisma } from "@/lib/db";
import { roleLabels, userFunctionLabels } from "@/lib/labels";
import {
  createUserSchema,
  updateUserSchema,
  type CreateUserInput,
  type UpdateUserInput,
} from "@/lib/schemas/users";

import { hashPassword } from "./password";
import { FINAL_REQUEST_STATUSES } from "./requests";

export class UserNotFoundError extends Error {
  constructor() {
    super("Usuário não encontrado.");
    this.name = "UserNotFoundError";
  }
}

export class DuplicateUserEmailError extends Error {
  constructor() {
    super("Já existe uma pessoa com este e-mail.");
    this.name = "DuplicateUserEmailError";
  }
}

/** D2: papel é global; só ADMIN pode alterar a equipe (F6.1). */
export function canManageUsers(role: Role): boolean {
  return role === "ADMIN";
}

/** Limite de sobrecarga é regra de serviço, não decisão da interface. */
export const OVERLOAD_THRESHOLD = 5;

export function isOverloaded(activeRequestCount: number): boolean {
  return activeRequestCount >= OVERLOAD_THRESHOLD;
}

export type WorkloadGroup = {
  assigneeId: string | null;
  status: RequestStatus;
  _count: number;
};

/**
 * Carga ativa = pedidos com status não final, agrupados por assigneeId (D17).
 * Função pura para que a regra seja testada sem banco.
 */
export function activeWorkloadByAssignee(
  groups: WorkloadGroup[],
): Record<string, number> {
  const totals: Record<string, number> = {};

  for (const group of groups) {
    if (!group.assigneeId) continue;
    if (FINAL_REQUEST_STATUSES.includes(group.status)) continue;
    totals[group.assigneeId] = (totals[group.assigneeId] ?? 0) + group._count;
  }

  return totals;
}

export type UserChange = {
  field: string;
  label: string;
  from: string | null;
  to: string | null;
};

/** Nenhuma senha (nem hash) entra no metadata append-only do Activity. */
export function userChangesForActivity(changes: UserChange[]): UserChange[] {
  return changes.map((change) =>
    change.field === "password" || change.field === "passwordHash"
      ? { ...change, from: null, to: "Redefinida" }
      : change,
  );
}

const publicUserSelect = {
  id: true,
  name: true,
  email: true,
  role: true,
  functions: true,
  active: true,
  mustChangePassword: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.UserSelect;

export type TeamMember = Prisma.UserGetPayload<{
  select: typeof publicUserSelect;
}> & {
  activeRequestCount: number;
  overloaded: boolean;
};

function withWorkload<T extends { id: string }>(
  user: T,
  workload: Record<string, number>,
): T & { activeRequestCount: number; overloaded: boolean } {
  const activeRequestCount = workload[user.id] ?? 0;
  return {
    ...user,
    activeRequestCount,
    overloaded: isOverloaded(activeRequestCount),
  };
}

async function listActiveWorkload(): Promise<Record<string, number>> {
  const groups = await prisma.request.groupBy({
    by: ["assigneeId", "status"],
    where: { assigneeId: { not: null } },
    _count: { _all: true },
  });

  return activeWorkloadByAssignee(
    groups.map((group) => ({
      assigneeId: group.assigneeId,
      status: group.status,
      _count: group._count._all,
    })),
  );
}

export async function listUsers(): Promise<TeamMember[]> {
  const [users, workload] = await Promise.all([
    prisma.user.findMany({
      select: publicUserSelect,
      orderBy: [{ name: "asc" }],
    }),
    listActiveWorkload(),
  ]);

  return users.map((user) => withWorkload(user, workload));
}

export async function getUser(id: string) {
  const user = await prisma.user.findUnique({
    where: { id },
    select: publicUserSelect,
  });
  if (!user) throw new UserNotFoundError();
  return user;
}

function isUniqueViolation(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2002"
  );
}

async function assertEmailAvailable(
  tx: Prisma.TransactionClient,
  email: string,
  excludeId?: string,
): Promise<void> {
  const existing = await tx.user.findFirst({
    where: {
      email: { equals: email, mode: "insensitive" },
      ...(excludeId ? { id: { not: excludeId } } : {}),
    },
    select: { id: true },
  });
  if (existing) throw new DuplicateUserEmailError();
}

function functionLabels(values: UserFunction[]): string {
  return values.length
    ? values.map((value) => userFunctionLabels[value]).join(", ")
    : "Nenhuma";
}

/** Senha temporária é sempre hashed com o padrão do projeto (12 rounds, D28). */
export async function createUser(
  input: CreateUserInput,
  actorId?: string,
) {
  const parsed = createUserSchema.parse(input);

  try {
    return await prisma.$transaction(async (tx) => {
      await assertEmailAvailable(tx, parsed.email);
      const passwordHash = await hashPassword(parsed.password);

      const user = await tx.user.create({
        data: {
          name: parsed.name,
          email: parsed.email,
          passwordHash,
          role: parsed.role,
          functions: { set: parsed.functions },
          active: parsed.active,
          mustChangePassword: true,
        },
        select: publicUserSelect,
      });

      await tx.activity.create({
        data: {
          action: ActivityAction.CREATE,
          entityType: "User",
          entityId: user.id,
          actorId: actorId ?? null,
          metadata: {
            email: user.email,
            role: user.role,
            functions: user.functions,
            active: user.active,
          },
        },
      });

      return user;
    });
  } catch (error) {
    if (isUniqueViolation(error)) throw new DuplicateUserEmailError();
    throw error;
  }
}

/** Edição não toca na senha existente salvo redefinição explícita. */
export async function updateUser(
  id: string,
  input: UpdateUserInput,
  actorId?: string,
) {
  const parsed = updateUserSchema.parse(input);

  try {
    return await prisma.$transaction(async (tx) => {
      const current = await tx.user.findUnique({
        where: { id },
        select: publicUserSelect,
      });
      if (!current) throw new UserNotFoundError();

      const data: Prisma.UserUpdateInput = {};
      const changes: UserChange[] = [];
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

      if (parsed.email !== undefined && parsed.email !== current.email) {
        await assertEmailAvailable(tx, parsed.email, id);
        data.email = parsed.email;
        compare("email", "E-mail", current.email, parsed.email);
      }

      if (parsed.role !== undefined && parsed.role !== current.role) {
        data.role = parsed.role;
        compare("role", "Papel", roleLabels[current.role], roleLabels[parsed.role]);
      }

      if (parsed.functions !== undefined) {
        const currentKey = [...current.functions].sort().join(",");
        const nextKey = [...parsed.functions].sort().join(",");
        if (currentKey !== nextKey) {
          data.functions = { set: parsed.functions };
          compare(
            "functions",
            "Funções",
            functionLabels(current.functions),
            functionLabels(parsed.functions),
          );
        }
      }

      if (parsed.active !== undefined && parsed.active !== current.active) {
        data.active = parsed.active;
        compare(
          "active",
          "Situação",
          current.active ? "Ativo" : "Inativo",
          parsed.active ? "Ativo" : "Inativo",
        );
      }

      if (parsed.password !== undefined) {
        data.passwordHash = await hashPassword(parsed.password);
        data.mustChangePassword = true;
        changes.push({
          field: "password",
          label: "Senha",
          from: null,
          to: "Senha temporária redefinida",
        });
      }

      if (Object.keys(data).length === 0) return current;

      const updated = await tx.user.update({
        where: { id },
        data,
        select: publicUserSelect,
      });

      await tx.activity.create({
        data: {
          action: ActivityAction.UPDATE,
          entityType: "User",
          entityId: id,
          actorId: actorId ?? null,
          metadata: {
            email: updated.email,
            changes: userChangesForActivity(changes),
          },
        },
      });

      return updated;
    });
  } catch (error) {
    if (isUniqueViolation(error)) throw new DuplicateUserEmailError();
    throw error;
  }
}

export async function activateUser(id: string, actorId?: string) {
  return updateUser(id, { active: true }, actorId);
}

export async function deactivateUser(id: string, actorId?: string) {
  return updateUser(id, { active: false }, actorId);
}
