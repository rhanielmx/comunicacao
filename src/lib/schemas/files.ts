import { FileKind } from "@prisma/client";
import { z } from "zod";

/** Tipos aceitos no MVP: documentos, imagens e vídeos usados pela comunicação. */
export const ALLOWED_FILE_MIME_TYPES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "video/mp4",
  "video/webm",
  "video/quicktime",
] as const;

export type AllowedFileMimeType = (typeof ALLOWED_FILE_MIME_TYPES)[number];

/** Limite por arquivo; o generate-client-token usa o mesmo valor (D14). */
export const MAX_FILE_SIZE_BYTES = 100 * 1024 * 1024;

/** Acima disso o upload client-side usa multipart para não Passar pelo body da Function. */
export const MULTIPART_THRESHOLD_BYTES = Math.ceil(4.5 * 1024 * 1024);

export const DOWNLOAD_URL_EXPIRATION_SECONDS = 5 * 60;

const allowedMimeTypeSchema = z.enum(ALLOWED_FILE_MIME_TYPES);

export function isAllowedFileMimeType(
  value: string,
): value is AllowedFileMimeType {
  return (ALLOWED_FILE_MIME_TYPES as readonly string[]).includes(value);
}

export function sanitizeFilename(filename: string): string {
  const base = filename.split(/[\\/]/).pop() ?? filename;
  const safe = base
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9._-]/g, "_")
    .replace(/_{2,}/g, "_")
    .replace(/^[._-]+/, "")
    .slice(-120);
  return safe || "arquivo";
}

/** O prefixo fixo por solicitação/tipo impede registro em outro pedido. */
export function buildUploadPathname(
  requestId: string,
  kind: FileKind,
  filename: string,
): string {
  return `requests/${requestId}/${kind}/${sanitizeFilename(filename)}`;
}

export const blobPathnameSchema = z
  .string()
  .regex(
    /^requests\/[A-Za-z0-9_-]+\/(ANEXO|FINAL)\/[A-Za-z0-9._-]+$/,
    "Caminho de arquivo inválido.",
  );

/** Payload enviado pelo navegador ao /api/files/upload. */
export const uploadClientPayloadSchema = z.object({
  requestId: z.string().min(1).max(100),
  kind: z.enum(FileKind),
  filename: z.string().trim().min(1).max(200),
  mimeType: allowedMimeTypeSchema,
  size: z.number().int().positive().max(MAX_FILE_SIZE_BYTES),
});

export type UploadClientPayload = z.infer<typeof uploadClientPayloadSchema>;

/** O pathname recebido no token deve ser exatamente o esperado para o pedido/tipo. */
export function isPathnameForUpload(
  pathname: string,
  payload: UploadClientPayload,
): boolean {
  return (
    blobPathnameSchema.safeParse(pathname).success &&
    pathname === buildUploadPathname(payload.requestId, payload.kind, payload.filename)
  );
}

/** Registro feito pelo cliente após o upload direto ao Blob (D15). */
export const registerFileSchema = z.object({
  requestId: z.string().min(1).max(100),
  kind: z.enum(FileKind),
  pathname: blobPathnameSchema,
  filename: z.string().trim().min(1).max(200),
  mimeType: allowedMimeTypeSchema,
  size: z.number().int().positive().max(MAX_FILE_SIZE_BYTES),
});

/** Confere que o pathname registrado pertence ao pedido, ao tipo e ao arquivo. */
export function isPathnameForRegistration(
  input: Pick<RegisterFileInput, "requestId" | "kind" | "filename" | "pathname">,
): boolean {
  if (!blobPathnameSchema.safeParse(input.pathname).success) return false;
  const prefix = `requests/${input.requestId}/${input.kind}/`;
  if (!input.pathname.startsWith(prefix)) return false;

  const stored = input.pathname.slice(prefix.length);
  const expected = sanitizeFilename(input.filename);
  const dot = expected.lastIndexOf(".");
  const stem = dot > 0 ? expected.slice(0, dot) : expected;
  const extension = dot > 0 ? expected.slice(dot) : "";
  // O Blob pode acrescentar sufixo aleatório antes da extensão (addRandomSuffix).
  return (
    stored === expected ||
    (stored.startsWith(stem) &&
      stored.endsWith(extension) &&
      stored.length > stem.length + extension.length)
  );
}

export type RegisterFileInput = z.infer<typeof registerFileSchema>;

export const deleteFileSchema = z.object({
  id: z.string().min(1),
});

export type DeleteFileInput = z.infer<typeof deleteFileSchema>;

function paramValue(value: unknown): unknown {
  return Array.isArray(value) ? value[0] : value;
}

function normalized(value: unknown): unknown {
  const first = paramValue(value);
  if (first === null || first === undefined) return undefined;
  return typeof first === "string" && first.trim() === "" ? undefined : first;
}

function filterEnum<S extends z.ZodType>(schema: S) {
  return z.preprocess(
    (value) => {
      const first = paramValue(value);
      return schema.safeParse(first).success ? first : undefined;
    },
    schema.optional(),
  );
}

export const listFilesSchema = z.object({
  search: z.preprocess(normalized, z.string().trim().max(200).optional()),
  kind: filterEnum(z.enum(FileKind)),
  materialType: filterEnum(
    z.enum([
      "ARTE",
      "APRESENTACAO",
      "VIDEO",
      "AVISO",
      "FOTOGRAFIA",
      "PROJECAO",
      "COBERTURA_MIDIA",
      "OUTROS",
    ]),
  ),
  ministryId: z.preprocess(normalized, z.string().max(100).optional()),
  eventId: z.preprocess(normalized, z.string().max(100).optional()),
});

export type ListFilesFilters = z.infer<typeof listFilesSchema>;

export const uploadEventSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("blob.generate-client-token"),
    payload: z
      .object({
        pathname: z.string(),
        multipart: z.boolean(),
        clientPayload: z.string().nullable(),
      })
      .passthrough(),
  }),
  z.object({
    type: z.literal("blob.upload-completed"),
    payload: z
      .object({
        blob: z
          .object({
            pathname: z.string(),
            contentType: z.string(),
            url: z.string(),
          })
          .passthrough(),
        tokenPayload: z.string().nullable().optional(),
      })
      .passthrough(),
  }),
]);

/** Visão serializável usada pelos componentes (sem URL privada). */
export type FileView = {
  id: string;
  kind: FileKind;
  filename: string;
  mimeType: string;
  size: number;
  version: number;
  createdAt: string;
  request?: {
    id: string;
    code: string;
    title: string;
    materialType: string;
    ministryName: string | null;
    eventTitle: string | null;
  };
};

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const units = ["KB", "MB", "GB"];
  let value = bytes / 1024;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  const digits = Number.isInteger(value) || value >= 10 || unit === 0 ? 0 : 1;
  return `${value.toFixed(digits)} ${units[unit]}`;
}
