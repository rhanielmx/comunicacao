"use client";

import { upload } from "@vercel/blob/client";

/** Wrapper client-side do upload direto; os componentes não importam o SDK. */

export type ClientUploadOptions = {
  handleUploadUrl: string;
  clientPayload: string;
  contentType: string;
  multipart: boolean;
  onUploadProgress?: (progress: { percentage: number }) => void;
};

export type ClientUploadResult = {
  pathname: string;
  contentType: string;
};

export async function uploadBlob(
  pathname: string,
  file: File,
  options: ClientUploadOptions,
): Promise<ClientUploadResult> {
  const blob = await upload(pathname, file, {
    access: "private",
    handleUploadUrl: options.handleUploadUrl,
    clientPayload: options.clientPayload,
    contentType: options.contentType,
    multipart: options.multipart,
    onUploadProgress: options.onUploadProgress
      ? ({ percentage }) => options.onUploadProgress?.({ percentage })
      : undefined,
  });

  return { pathname: blob.pathname, contentType: blob.contentType };
}
