import "server-only";

import {
  BlobNotFoundError,
  del,
  head,
  issueSignedToken,
  list,
  presignUrl,
} from "@vercel/blob";
import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";

/**
 * Único ponto de contato com o Vercel Blob. Nenhuma página, action ou
 * componente importa o SDK diretamente (D14, D16, D20).
 */

export type UploadTokenConstraints = {
  allowedContentTypes?: string[];
  maximumSizeInBytes?: number;
  validUntil?: number;
  addRandomSuffix?: boolean;
};

export type UploadTokenHooks = {
  onBeforeGenerateToken?: (args: {
    pathname: string;
    clientPayload: string | null;
    multipart: boolean;
  }) => Promise<{ tokenPayload?: string | null; callbackUrl?: string }>;
  onUploadCompleted?: (payload: {
    pathname: string;
    contentType: string;
  }) => Promise<void>;
};

export type { HandleUploadBody };

/** Emite apenas um token de cliente; o read-write token nunca sai do servidor. */
export async function handleClientUpload({
  request,
  body,
  constraints,
  hooks = {},
}: {
  request: Request;
  body: HandleUploadBody;
  constraints: UploadTokenConstraints;
  hooks?: UploadTokenHooks;
}) {
  return handleUpload({
    request,
    body,
    token: process.env.BLOB_READ_WRITE_TOKEN,
    onBeforeGenerateToken: async (pathname, clientPayload, multipart) => {
      const extra = hooks.onBeforeGenerateToken
        ? await hooks.onBeforeGenerateToken({ pathname, clientPayload, multipart })
        : {};
      return { ...constraints, ...extra };
    },
    onUploadCompleted: async ({ blob }) => {
      await hooks.onUploadCompleted?.({
        pathname: blob.pathname,
        contentType: blob.contentType,
      });
    },
  });
}

export type BlobMetadata = {
  pathname: string;
  contentType: string;
  size: number;
};

/** Leitura de metadados usada para conferir o que foi realmente enviado. */
export async function getBlobMetadata(
  pathname: string,
): Promise<BlobMetadata | null> {
  try {
    const result = await head(pathname, {
      token: process.env.BLOB_READ_WRITE_TOKEN,
    });
    return {
      pathname: result.pathname,
      contentType: result.contentType,
      size: result.size,
    };
  } catch (error) {
    if (error instanceof BlobNotFoundError) return null;
    throw error;
  }
}

export type StoredBlob = {
  pathname: string;
  url: string;
  size: number;
};

export async function listBlobs(prefix?: string): Promise<StoredBlob[]> {
  const result = await list({
    prefix,
    token: process.env.BLOB_READ_WRITE_TOKEN,
  });
  return result.blobs.map((blob) => ({
    pathname: blob.pathname,
    url: blob.url,
    size: blob.size,
  }));
}

export async function deleteBlob(pathname: string): Promise<void> {
  await del(pathname, { token: process.env.BLOB_READ_WRITE_TOKEN });
}

/** URL de GET assinada e escopada ao pathname, com validade curta (D16). */
export async function createPrivateDownloadUrl(
  pathname: string,
  expiresInSeconds: number,
): Promise<string> {
  const validUntil = Date.now() + expiresInSeconds * 1000;
  const delegation = await issueSignedToken({
    pathname,
    operations: ["get"],
    validUntil,
    token: process.env.BLOB_READ_WRITE_TOKEN,
  });
  const { presignedUrl } = await presignUrl(delegation, {
    operation: "get",
    pathname,
    access: "private",
    validUntil,
  });
  return presignedUrl;
}
