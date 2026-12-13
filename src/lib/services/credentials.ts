import "server-only";

import type { Role } from "@prisma/client";

import { prisma } from "@/lib/db";

import { verifyPassword } from "./password";

export type AuthenticatedUser = {
  id: string;
  name: string;
  email: string;
  role: Role;
  mustChangePassword: boolean;
};

/** Valida credenciais e devolve somente dados públicos da sessão. */
export async function authenticateUser(input: {
  email: string;
  password: string;
}): Promise<AuthenticatedUser | null> {
  const user = await prisma.user.findUnique({
    where: { email: input.email.trim().toLowerCase() },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      active: true,
      passwordHash: true,
      mustChangePassword: true,
    },
  });

  if (!user || !user.active) return null;

  const isValid = await verifyPassword(input.password, user.passwordHash);
  if (!isValid) return null;

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    mustChangePassword: user.mustChangePassword,
  };
}
