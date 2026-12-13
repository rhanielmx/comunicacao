"use server";

import { revalidatePath } from "next/cache";

import {
  authorize,
  isDenied,
  validationError,
} from "@/lib/actions";
import {
  fileIdSchema,
  registerFileSchema,
  type FileIdInput,
  type RegisterFileInput,
} from "@/lib/schemas/files";
import {
  BlobUploadNotFoundError,
  deleteFile,
  FileForbiddenError,
  FileMetadataMismatchError,
  FileNotFoundError,
  registerFile,
  RequestForFileNotFoundError,
} from "@/lib/services/files";
import { canMutateFiles } from "@/lib/services/permissions";

export type FileActionResult =
  | { ok: true; file: { id: string; filename: string; kind: string } }
  | { ok: false; error: string };

const FORBIDDEN_MESSAGE = "Você não tem permissão para alterar arquivos.";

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
  const actor = await authorize(canMutateFiles, FORBIDDEN_MESSAGE);
  if (isDenied(actor)) return { ok: false, error: actor.error };

  const parsed = registerFileSchema.safeParse(input);
  if (!parsed.success) {
    const { error } = validationError(parsed.error, "Verifique os dados do arquivo.");
    return { ok: false, error };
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
  input: FileIdInput,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const actor = await authorize(canMutateFiles, FORBIDDEN_MESSAGE);
  if (isDenied(actor)) return { ok: false, error: actor.error };

  const parsed = fileIdSchema.safeParse(input);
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
