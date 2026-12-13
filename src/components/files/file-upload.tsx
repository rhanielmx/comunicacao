"use client";

import { FileUp, RefreshCw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

import { registerFileAction } from "@/app/actions/files";
import { Button } from "@/components/ui/button";
import { ReadOnlyBanner } from "@/components/ui/state-screen";
import { fileKindLabels } from "@/lib/labels";
import {
  ALLOWED_FILE_MIME_TYPES,
  buildUploadPathname,
  formatFileSize,
  isAllowedFileMimeType,
  MAX_FILE_SIZE_BYTES,
  MULTIPART_THRESHOLD_BYTES,
  type FileView,
} from "@/lib/schemas/files";
import { uploadBlob } from "@/lib/storage-client";

import { FileActions } from "./file-actions";

type FileUploadProps = {
  requestId: string;
  files: FileView[];
  canMutate: boolean;
};

type FailedUpload = { file: File; kind: FileKind };

type FileKind = "ANEXO" | "FINAL";
const ALLOWED_FILE_KINDS: FileKind[] = ["ANEXO", "FINAL"];

const fileInputAccept = ALLOWED_FILE_MIME_TYPES.join(",");

export function FileUpload({ requestId, files, canMutate }: FileUploadProps) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [activeKind, setActiveKind] = useState<FileKind>("ANEXO");
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [failed, setFailed] = useState<FailedUpload | null>(null);

  async function sendFile(file: File, kind: FileKind) {
    setError(null);
    setSuccess(null);
    setFailed(null);
    setUploading(true);
    setProgress(0);

    const mimeType = file.type;
    if (!isAllowedFileMimeType(mimeType)) {
      setError("Formato não aceito. Envie um PDF, imagem ou vídeo compatível.");
      setUploading(false);
      setProgress(null);
      return;
    }
    if (file.size > MAX_FILE_SIZE_BYTES) {
      setError("O arquivo passa de 100 MB. Comprima o material e tente novamente.");
      setUploading(false);
      setProgress(null);
      return;
    }

    try {
      const pathname = buildUploadPathname(requestId, kind, file.name);
      const blob = await uploadBlob(pathname, file, {
        handleUploadUrl: "/api/files/upload",
        clientPayload: JSON.stringify({
          requestId,
          kind,
          filename: file.name,
          mimeType,
          size: file.size,
        }),
        contentType: mimeType,
        multipart: file.size > MULTIPART_THRESHOLD_BYTES,
        onUploadProgress: ({ percentage }) => setProgress(Math.round(percentage)),
      });

      const result = await registerFileAction({
        requestId,
        kind,
        pathname: blob.pathname,
        filename: file.name,
        mimeType: isAllowedFileMimeType(blob.contentType)
          ? blob.contentType
          : mimeType,
        size: file.size,
      });
      if (!result.ok) {
        setError(result.error);
        setFailed({ file, kind });
        return;
      }

      setSuccess("Arquivo enviado e registrado.");
      router.refresh();
    } catch (cause) {
      console.error("Falha no envio de arquivo", cause);
      setError("Não foi possível enviar o arquivo. Verifique a conexão e tente novamente.");
      setFailed({ file, kind });
    } finally {
      setUploading(false);
      setProgress(null);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  function openPicker(kind: FileKind) {
    setActiveKind(kind);
    setError(null);
    setSuccess(null);
    setFailed(null);
    inputRef.current?.click();
  }

  return (
    <section className="rounded-md border border-divider bg-surface p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-title font-semibold tracking-title text-primary">
            Arquivos
          </h2>
          <p className="mt-1 text-small text-text-muted">
            {files.length} {files.length === 1 ? "arquivo" : "arquivos"} nesta
            solicitação
          </p>
        </div>
      </div>

      {canMutate ? null : (
        <div className="mt-4">
          <ReadOnlyBanner>
            Somente leitura — você pode baixar os arquivos, mas não enviar ou
            excluir.
          </ReadOnlyBanner>
        </div>
      )}

      <input
        ref={inputRef}
        type="file"
        accept={fileInputAccept}
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void sendFile(file, activeKind);
        }}
      />

      <div role="tablist" aria-label="Tipo de arquivo" className="mt-5 flex gap-2">
        {ALLOWED_FILE_KINDS.map((kind) => (
          <button
            key={kind}
            type="button"
            role="tab"
            id={`file-tab-${kind}`}
            aria-controls={`file-panel-${kind}`}
            aria-selected={activeKind === kind}
            onClick={() => setActiveKind(kind)}
            className={`min-h-11 rounded-md border px-3 text-small font-semibold ${
              activeKind === kind
                ? "border-focus bg-tint-selected text-focus"
                : "border-border bg-surface text-text-muted hover:bg-tint-hover-soft"
            }`}
          >
            {fileKindLabels[kind]}
          </button>
        ))}
      </div>

      {ALLOWED_FILE_KINDS.map((kind) => {
        const visible = files.filter((file) => file.kind === kind);
        return (
          <div
            key={kind}
            role="tabpanel"
            id={`file-panel-${kind}`}
            aria-labelledby={`file-tab-${kind}`}
            hidden={activeKind !== kind}
            className="mt-4"
          >
            <div className="flex flex-nowrap items-center justify-between gap-2">
              <p className="min-w-0 truncate text-caption font-semibold uppercase tracking-caption text-text-muted">
                {visible.length} {visible.length === 1 ? "item" : "itens"}
              </p>
              {canMutate ? (
                <Button
                  type="button"
                  size="sm"
                  className="shrink-0"
                  onClick={() => openPicker(kind)}
                  disabled={uploading}
                >
                  <FileUp size={16} strokeWidth={1.75} aria-hidden="true" />
                  <span className="sm:hidden">Adicionar</span>
                  <span className="hidden sm:inline">Adicionar arquivo</span>
                </Button>
              ) : null}
            </div>

            {kind === activeKind && progress !== null ? (
              <div className="mt-4">
                <div
                  role="progressbar"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={progress}
                  aria-label="Progresso do envio"
                  className="h-1.5 w-full overflow-hidden rounded-full bg-fill-2"
                >
                  <div
                    className="h-full bg-focus transition-[width] duration-150"
                    style={{ width: `${progress}%` }}
                  />
                </div>
                <p className="mt-2 text-caption text-text-muted">
                  Enviando… {progress}%
                </p>
              </div>
            ) : null}

            {kind === activeKind && error ? (
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <p role="alert" className="text-small text-danger-text">
                  {error}
                </p>
                {failed && canMutate ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={uploading}
                    onClick={() => void sendFile(failed.file, failed.kind)}
                  >
                    <RefreshCw size={16} strokeWidth={1.75} aria-hidden="true" />
                    Tentar novamente
                  </Button>
                ) : null}
              </div>
            ) : null}

            {kind === activeKind && success ? (
              <p role="status" className="mt-4 text-small text-success-text">
                {success}
              </p>
            ) : null}

            {visible.length === 0 ? (
              <p className="mt-4 text-small text-text-muted">
                Nenhum {kind === "ANEXO" ? "anexo" : "material final"} enviado.
              </p>
            ) : (
              <ul className="mt-4 flex flex-col">
                {visible.map((file) => (
                  <li
                    key={file.id}
                    className="flex flex-col gap-3 border-t border-divider py-3 first:border-t-0 first:pt-0 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <p className="break-words text-small font-semibold text-text">
                        {file.filename}
                      </p>
                      <p className="mt-0.5 text-caption text-text-muted">
                        {formatFileSize(file.size)} · {file.mimeType} · v
                        {file.version ?? 1}
                      </p>
                    </div>
                    <FileActions file={file} canMutate={canMutate} />
                  </li>
                ))}
              </ul>
            )}
          </div>
        );
      })}
    </section>
  );
}
