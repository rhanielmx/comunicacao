import type { Role } from "@prisma/client";

/** Regras puras de permissão de arquivos, testáveis sem Prisma nem Blob. */
export function canMutateFiles(role: Role): boolean {
  return role === "ADMIN" || role === "EDITOR";
}

/** Todos os papéis autenticados podem baixar; anônimo é barrado na rota. */
export function canDownloadFiles(role: Role): boolean {
  return role === "ADMIN" || role === "EDITOR" || role === "VIEWER";
}
