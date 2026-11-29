import type { LucideIcon } from "lucide-react";
import { Lock } from "lucide-react";
import Link from "next/link";

import { cn } from "@/lib/utils";

type StateTone = "danger" | "empty" | "warn";

const toneClassName: Record<StateTone, { circle: string; icon: string }> = {
  danger: { circle: "bg-danger-bg", icon: "text-danger-text" },
  empty: { circle: "bg-tint-selected", icon: "text-focus" },
  warn: { circle: "bg-warn-bg", icon: "text-warn-text" },
};

type StateScreenProps = {
  icon: LucideIcon;
  tone: StateTone;
  meta?: string;
  title: string;
  description: string;
  primary?: React.ReactNode;
  secondary?: { href: string; label: string };
};

/** Estado de tela cheia: um selo, uma mensagem e no máximo uma ação primária. */
export function StateScreen({
  icon: Icon,
  tone,
  meta,
  title,
  description,
  primary,
  secondary,
}: StateScreenProps) {
  return (
    <section
      aria-label={title}
      role={tone === "danger" ? "alert" : undefined}
      className="flex min-h-[420px] flex-col items-center justify-center gap-4 rounded-md border border-divider bg-surface px-6 py-12 text-center"
    >
      <span
        aria-hidden="true"
        className={cn(
          "flex size-16 items-center justify-center rounded-full",
          toneClassName[tone].circle,
          toneClassName[tone].icon,
        )}
      >
        <Icon size={28} strokeWidth={1.75} />
      </span>
      {meta ? (
        <p className="text-caption font-semibold uppercase tracking-caption text-text-muted">
          {meta}
        </p>
      ) : null}
      <h1 className="max-w-[24ch] font-display text-headline font-bold tracking-headline text-primary">
        {title}
      </h1>
      <p className="max-w-[52ch] text-body text-text-muted">{description}</p>
      {primary || secondary ? (
        <div className="mt-2 flex flex-wrap items-center justify-center gap-3">
          {primary}
          {secondary ? (
            <Link
              href={secondary.href}
              className="inline-flex min-h-11 items-center px-2 text-small font-semibold text-focus hover:underline"
            >
              {secondary.label}
            </Link>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}

/** Aviso persistente para quem pode consultar, mas não alterar. */
export function ReadOnlyBanner({ children }: { children: React.ReactNode }) {
  return (
    <section
      role="status"
      className="flex min-h-14 items-start gap-3 rounded-sm border-l-[3px] border-warn bg-warn-bg px-4 py-3"
    >
      <Lock
        size={18}
        strokeWidth={1.75}
        aria-hidden="true"
        className="mt-0.5 shrink-0 text-warn-text"
      />
      <p className="text-small text-warn-text">{children}</p>
    </section>
  );
}

export function ReadOnlyBadge() {
  return (
    <span className="inline-flex min-h-6 shrink-0 items-center rounded-sm bg-fill-2 px-2 py-1 text-caption font-semibold text-text-muted">
      Somente leitura
    </span>
  );
}
