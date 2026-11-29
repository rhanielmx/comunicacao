import type { Role } from "@prisma/client";

import { roleLabels } from "@/lib/labels";
import { cn } from "@/lib/utils";

const badgeClassName =
  "inline-flex min-h-6 items-center rounded-sm px-2 py-1 text-caption font-semibold";

const roleToneClass: Record<Role, string> = {
  ADMIN: "bg-tint-selected text-success-text",
  EDITOR: "bg-fill-2 text-text",
  VIEWER: "bg-fill-1 text-text-muted",
};

export function RoleBadge({ role }: { role: Role }) {
  return (
    <span className={cn(badgeClassName, roleToneClass[role])}>
      {roleLabels[role]}
    </span>
  );
}

export function ActiveBadge({ active }: { active: boolean }) {
  return (
    <span
      className={cn(
        badgeClassName,
        active
          ? "bg-success-bg text-success-text"
          : "bg-fill-1 text-text-muted",
      )}
    >
      {active ? "Ativo" : "Inativo"}
    </span>
  );
}

export function PasswordPendingBadge() {
  return (
    <span className={cn(badgeClassName, "bg-warn-bg text-warn-text")}>
      Troca pendente
    </span>
  );
}

export function FunctionChip({ label }: { label: string }) {
  return (
    <span className={cn(badgeClassName, "bg-fill-1 text-text-muted")}>
      {label}
    </span>
  );
}

export function WorkloadBadge({
  count,
  overloaded,
}: {
  count: number;
  overloaded: boolean;
}) {
  return (
    <span
      className={cn(
        badgeClassName,
        overloaded
          ? "bg-warn-bg text-warn-text"
          : "bg-fill-1 text-text-muted",
      )}
    >
      {overloaded ? "Sobrecarga · " : ""}
      {count} {count === 1 ? "pedido ativo" : "pedidos ativos"}
    </span>
  );
}
