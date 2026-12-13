"use client";

import { Download, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { deleteFileAction } from "@/app/actions/files";
import { Button } from "@/components/ui/button";
import { formatFileSize, type FileView } from "@/lib/schemas/files";

type FileActionsProps = {
  file: FileView;
  canMutate: boolean;
};

/** Download passa sempre pela rota assinada; a URL privada nunca vem no HTML. */
export function FileActions({ file, canMutate }: FileActionsProps) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function remove() {
    setRemoving(true);
    setError(null);
    const result = await deleteFileAction({ id: file.id });
    setRemoving(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setConfirming(false);
    router.refresh();
  }

  return (
    <div className="flex min-w-0 flex-col items-end gap-2">
      <div className="flex flex-wrap items-center justify-end gap-2">
        <a
          href={`/api/files/${file.id}/download`}
          className="inline-flex min-h-11 items-center gap-2 rounded-md border border-border bg-surface px-3 text-small font-semibold text-focus hover:border-border-hover hover:bg-tint-hover-soft"
          aria-label={`Baixar ${file.filename}`}
        >
          <Download size={16} strokeWidth={1.75} aria-hidden="true" />
          Baixar
        </a>
        {canMutate ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setConfirming((current) => !current)}
            aria-expanded={confirming}
            aria-label={`Excluir ${file.filename}`}
          >
            <Trash2 size={16} strokeWidth={1.75} aria-hidden="true" />
            Excluir
          </Button>
        ) : null}
      </div>

      {confirming && canMutate ? (
        <div
          role="alertdialog"
          aria-label={`Confirmar exclusão de ${file.filename}`}
          className="flex max-w-sm flex-col gap-2 rounded-md border border-divider bg-fill-1 p-3 text-left"
        >
          <p className="text-small text-text">
            Excluir <strong>{file.filename}</strong> ({formatFileSize(file.size)})?
            O arquivo será removido do armazenamento.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="danger"
              size="sm"
              disabled={removing}
              onClick={remove}
            >
              Confirmar exclusão
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={removing}
              onClick={() => setConfirming(false)}
            >
              Cancelar
            </Button>
          </div>
          {removing ? (
            <p role="status" className="text-caption text-text-muted">
              Excluindo…
            </p>
          ) : null}
        </div>
      ) : null}

      {error ? (
        <p role="alert" className="text-small text-danger-text">
          {error}
        </p>
      ) : null}
    </div>
  );
}
