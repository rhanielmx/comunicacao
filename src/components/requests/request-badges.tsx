import type { Priority, RequestStatus } from "@prisma/client";

import { priorityLabels, requestStatusLabels } from "@/lib/labels";
import { cn } from "@/lib/utils";

const statusToneClass: Record<RequestStatus, string> = {
  RECEBIDO: "bg-fill-1 text-text-muted",
  AGUARDANDO_INFORMACOES: "bg-warn-bg text-warn-text",
  PLANEJADO: "bg-fill-2 text-text-muted",
  EM_PRODUCAO: "bg-tint-selected text-success-text",
  EM_REVISAO: "bg-warn-bg text-warn-text",
  AJUSTES_SOLICITADOS: "bg-danger-bg text-danger-text",
  PRONTO: "bg-success-bg text-success-text",
  PUBLICADO: "bg-success-bg text-success-text",
  CANCELADO: "bg-fill-1 text-text-muted",
};

const priorityToneClass: Record<Priority, string> = {
  BAIXA: "bg-fill-1 text-text-muted",
  MEDIA: "bg-fill-1 text-text-muted",
  ALTA: "bg-warn-bg text-warn-text",
  URGENTE: "bg-danger-bg text-danger-text",
};

const badgeClassName =
  "inline-flex min-h-6 items-center rounded-sm px-2 py-1 text-caption font-semibold";

export function StatusBadge({ status }: { status: RequestStatus }) {
  return (
    <span className={cn(badgeClassName, statusToneClass[status])}>
      {requestStatusLabels[status]}
    </span>
  );
}

export function PriorityBadge({ priority }: { priority: Priority }) {
  return (
    <span className={cn(badgeClassName, priorityToneClass[priority])}>
      {priorityLabels[priority]}
    </span>
  );
}

export function OverdueBadge() {
  return (
    <span
      className={cn(
        badgeClassName,
        "bg-danger-bg text-danger-text uppercase tracking-caption",
      )}
    >
      Atrasado
    </span>
  );
}
