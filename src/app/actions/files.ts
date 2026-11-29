"use server";

import type { Role } from "@prisma/client";
import { revalidatePath } from "next/cache";

import { auth } from "@/auth";
import {
  deleteFileSchema,
  registerFileSchema,
  type DeleteFileInput,
  type RegisterFileInput,
} from "@/lib/schemas/files";
import {
  BlobUploadNotFoundError,
  canMutateFiles,
  deleteFile,
  FileForbiddenError,
  FileMetadataMismatchError,
  FileNotFoundError,
  registerFile,
  RequestForFileNotFoundError,
} from "@/lib/services/files";

export type FileActionResult =
  | { ok: true; file: { id: string; filename: string; kind: string } }
  | { ok: false; error: string };

async function authorize(): Promise<
  { userId: string; role: Role } | { error: string }
> {
  const session = await auth();
  if (!session?.user?.id) {
    return { error: "Sua sessão expirou. Entre novamente." };
  }
  if (!canMutateFiles(session.user.role)) {
    return { error: "Você não tem permissão para alterar arquivos." };
  }
  return { userId: session.user.id, role: session.user.role };
}

function failure(error: unknown): FileActionResult {
  if (error instanceof FileForbiddenError) return { ok: false, error: error.message };
  if (error instanceof FileNotFoundError) return { ok: false, error: error.message };
  if (error instanceof RequestForFileNotFoundError) {
    return { ok: false, error: error.message };
  }
  if (error instanceof BlobUploadNotFoundError) {
    return { ok: false, error: error.message };
  }
  if (error instanceof FileMetadataMismatchError) {
    return { ok: false, error: error.message };
  }
  console.error("Falha ao salvar arquivo", error);
  return { ok: false, error: "Não foi possível salvar o arquivo. Tente novamente." };
}

export async function registerFileAction(
  input: RegisterFileInput,
): Promise<FileActionResult> {
  const actor = await authorize();
  if ("error" in actor) return { ok: false, error: actor.error };

  const parsed = registerFileSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Verifique os dados do arquivo.",
    };
  }

  try {
    const file = await registerFile(parsed.data, actor.userId, actor.role);
    revalidatePath(`/solicitacoes/${file.requestId}`);
    revalidatePath("/biblioteca");
    return {
      ok: true,
      file: { id: file.id, filename: file.filename, kind: file.kind },
    };
  } catch (error) {
    return failure(error);
  }
}

export async function deleteFileAction(
  input: DeleteFileInput,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const actor = await authorize();
  if ("error" in actor) return { ok: false, error: actor.error };

  const parsed = deleteFileSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Arquivo inválido." };
  }

  try {
    await deleteFile(parsed.data, actor.userId, actor.role);
    revalidatePath("/biblioteca");
    return { ok: true };
  } catch (error) {
    return failure(error);
  }
}
