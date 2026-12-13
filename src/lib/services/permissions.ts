import type { Role } from "@prisma/client";

/**
 * Regras de permissão do app, puras e sem Prisma.
 * Fonte única para páginas, rotas de API, Server Actions e services.
 */

function isEditor(role: Role): boolean {
  return role === "ADMIN" || role === "EDITOR";
}

export function canMutateRequests(role: Role): boolean {
  return isEditor(role);
}

export function canMutateEvents(role: Role): boolean {
  return isEditor(role);
}

/** Ministérios nunca concedem acesso; só a administração os mantém. */
export function canMutateMinistries(role: Role): boolean {
  return role === "ADMIN";
}

export function canMutateTemplates(role: Role): boolean {
  return isEditor(role);
}

export function canMutateFiles(role: Role): boolean {
  return isEditor(role);
}

/** Todos os papéis autenticados podem baixar; anônimo é barrado na rota. */
export function canDownloadFiles(role: Role): boolean {
  return role === "ADMIN" || role === "EDITOR" || role === "VIEWER";
}

/** D2: papel é global; só ADMIN altera a equipe. */
export function canManageUsers(role: Role): boolean {
  return role === "ADMIN";
}
