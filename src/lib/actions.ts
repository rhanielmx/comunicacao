import "server-only";

import type { Role } from "@prisma/client";
import type { ZodError } from "zod";

import { auth } from "@/auth";

/** Estado devolvido pelas actions de formulário. */
export type ActionState = { error?: string; success?: string } | null;

export type ActionActor = { userId: string; role: Role };

export type AuthorizationResult = ActionActor | { error: string };

export const SESSION_EXPIRED_MESSAGE = "Sua sessão expirou. Entre novamente.";

/**
 * Autentica a sessão e aplica uma regra de `services/permissions.ts`.
 * Devolve o ator no formato comum às actions (userId + role).
 */
export async function authorize(
  can: (role: Role) => boolean,
  forbiddenMessage: string,
): Promise<AuthorizationResult> {
  const session = await auth();
  if (!session?.user?.id) return { error: SESSION_EXPIRED_MESSAGE };
  if (!can(session.user.role)) return { error: forbiddenMessage };
  return { userId: session.user.id, role: session.user.role };
}

export function isDenied(
  value: AuthorizationResult,
): value is { error: string } {
  return "error" in value;
}

/** Primeira mensagem de validação do Zod, com um fallback humano. */
export function validationError(
  error: ZodError,
  fallback = "Verifique os dados informados.",
): { error: string } {
  return { error: error.issues[0]?.message ?? fallback };
}

/** Lê o `id` de um formulário e devolve `null` quando ausente. */
export function readFormId(formData: FormData): string | null {
  const value = formData.get("id");
  return typeof value === "string" && value !== "" ? value : null;
}
