import { ActivityAction, type Prisma, type Role } from "@prisma/client";

import { prisma } from "@/lib/db";
import {
  deleteFileSchema,
  isAllowedFileMimeType,
  isPathnameForRegistration,
  listFilesSchema,
  registerFileSchema,
  type DeleteFileInput,
  type ListFilesFilters,
  type RegisterFileInput,
} from "@/lib/schemas/files";
import {
  createPrivateDownloadUrl,
  deleteBlob,
  getBlobMetadata,
} from "@/lib/storage";

import { canMutateFiles } from "./files-rules";

export { canMutateFiles, canDownloadFiles } from "./files-rules";

export class FileForbiddenError extends Error {
  constructor() {
    super("Você não tem permissão para alterar arquivos.");
    this.name = "FileForbiddenError";
  }
}

export class FileNotFoundError extends Error {
  constructor() {
    super("Arquivo não encontrado.");
    this.name = "FileNotFoundError";
  }
}

export class RequestForFileNotFoundError extends Error {
  constructor() {
    super("Solicitação não encontrada.");
    this.name = "RequestForFileNotFoundError";
  }
}

export class BlobUploadNotFoundError extends Error {
  constructor() {
    super("O arquivo enviado não foi encontrado no armazenamento.");
    this.name = "BlobUploadNotFoundError";
  }
}

export class FileMetadataMismatchError extends Error {
  constructor() {
    super("Os dados do arquivo não conferem com o envio.");
    this.name = "FileMetadataMismatchError";
  }
}

function assertCanMutate(role: Role): void {
  if (!canMutateFiles(role)) throw new FileForbiddenError();
}

/** Registra o File depois do upload direto, usando metadados reais do Blob. */
export async function registerFile(
  input: RegisterFileInput,
  actorId: string,
  role: Role,
) {
  assertCanMutate(role);
  const parsed = registerFileSchema.parse(input);
  if (!isPathnameForRegistration(parsed)) {
    throw new FileMetadataMismatchError();
  }

  const request = await prisma.request.findUnique({
    where: { id: parsed.requestId },
    select: { id: true },
  });
  if (!request) throw new RequestForFileNotFoundError();

  const blob = await getBlobMetadata(parsed.pathname);
  if (!blob) throw new BlobUploadNotFoundError();
  if (
    blob.size !== parsed.size ||
    blob.contentType !== parsed.mimeType ||
    !isAllowedFileMimeType(blob.contentType)
  ) {
    throw new FileMetadataMismatchError();
  }

  return prisma.$transaction(async (tx) => {
    const file = await tx.file.create({
      data: {
        requestId: parsed.requestId,
        kind: parsed.kind,
        pathname: parsed.pathname,
        filename: parsed.filename,
        mimeType: blob.contentType,
        size: blob.size,
        version: 1,
        uploadedById: actorId,
      },
    });

    await tx.activity.create({
      data: {
        action: ActivityAction.UPLOAD,
        entityType: "File",
        entityId: file.id,
        requestId: file.requestId,
        actorId,
        metadata: {
          filename: file.filename,
          kind: file.kind,
          size: file.size,
          pathname: file.pathname,
        },
      },
    });

    return file;
  });
}

const fileListInclude = {
  request: {
    select: {
      id: true,
      code: true,
      title: true,
      materialType: true,
      ministry: { select: { name: true } },
      event: { select: { title: true } },
    },
  },
  uploadedBy: { select: { name: true } },
} satisfies Prisma.FileInclude;

export type FileListItem = Prisma.FileGetPayload<{
  include: typeof fileListInclude;
}>;

export async function listFiles(
  filters: ListFilesFilters = {},
): Promise<FileListItem[]> {
  const parsed = listFilesSchema.parse(filters);
  const where: Prisma.FileWhereInput = {};
  const requestWhere: Prisma.RequestWhereInput = {};

  if (parsed.search) {
    where.OR = [
      { filename: { contains: parsed.search, mode: "insensitive" } },
      { request: { code: { contains: parsed.search, mode: "insensitive" } } },
      { request: { title: { contains: parsed.search, mode: "insensitive" } } },
    ];
  }
  if (parsed.kind) where.kind = parsed.kind;
  if (parsed.materialType) requestWhere.materialType = parsed.materialType;
  if (parsed.ministryId) requestWhere.ministryId = parsed.ministryId;
  if (parsed.eventId) requestWhere.eventId = parsed.eventId;
  if (Object.keys(requestWhere).length > 0) where.request = requestWhere;

  return prisma.file.findMany({
    where,
    include: fileListInclude,
    orderBy: { createdAt: "desc" },
    take: 200,
  });
}

export async function getFileForDownload(id: string) {
  return prisma.file.findUnique({
    where: { id },
    select: { id: true, pathname: true, filename: true, mimeType: true },
  });
}

export async function downloadUrlForFile(
  id: string,
  expiresInSeconds: number,
): Promise<string | null> {
  const file = await getFileForDownload(id);
  if (!file) return null;
  return createPrivateDownloadUrl(file.pathname, expiresInSeconds);
}

/** Remove no Blob antes de apagar o registro; nunca deixa URL privada no banco. */
export async function deleteFile(
  input: DeleteFileInput,
  actorId: string,
  role: Role,
): Promise<void> {
  assertCanMutate(role);
  const { id } = deleteFileSchema.parse(input);

  const file = await prisma.file.findUnique({
    where: { id },
    select: { id: true, pathname: true, filename: true, requestId: true },
  });
  if (!file) throw new FileNotFoundError();

  await deleteBlob(file.pathname);

  await prisma.$transaction(async (tx) => {
    await tx.file.delete({ where: { id: file.id } });
    await tx.activity.create({
      data: {
        action: ActivityAction.DELETE,
        entityType: "File",
        entityId: file.id,
        requestId: file.requestId,
        actorId,
        metadata: { filename: file.filename, pathname: file.pathname },
      },
    });
  });
}
