import "server-only";

import { prisma } from "@/lib/db";

import { hashPassword, verifyPassword } from "./password";

export class InvalidCurrentPasswordError extends Error {
  constructor() {
    super("Senha atual incorreta.");
    this.name = "InvalidCurrentPasswordError";
  }
}

export class UserNotFoundError extends Error {
  constructor() {
    super("Usuário não encontrado.");
    this.name = "UserNotFoundError";
  }
}

/** Troca a senha e registra a ação no log append-only (D12). */
export async function changePassword(input: {
  userId: string;
  currentPassword: string;
  newPassword: string;
}): Promise<void> {
  const user = await prisma.user.findUnique({
    where: { id: input.userId },
    select: { passwordHash: true },
  });

  if (!user) throw new UserNotFoundError();

  const isCurrentPasswordValid = await verifyPassword(
    input.currentPassword,
    user.passwordHash,
  );
  if (!isCurrentPasswordValid) throw new InvalidCurrentPasswordError();

  const passwordHash = await hashPassword(input.newPassword);

  await prisma.$transaction([
    prisma.user.update({
      where: { id: input.userId },
      data: { passwordHash, mustChangePassword: false },
    }),
    prisma.activity.create({
      data: {
        action: "PASSWORD_CHANGE",
        entityType: "User",
        entityId: input.userId,
        actorId: input.userId,
        metadata: {},
      },
    }),
  ]);
}
