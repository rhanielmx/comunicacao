"use client";

import { Menu, X } from "lucide-react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { useEffect, useState } from "react";

import { signOutAction } from "@/app/actions/auth";
import { cn } from "@/lib/utils";
import { navItems } from "@/lib/nav-items";

type AppShellProps = {
  user: { name: string; email: string };
  children: React.ReactNode;
};

function initials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0] ?? "")
    .join("")
    .toUpperCase();
}

function Brand() {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-sm border border-on-dark-muted font-display text-small font-semibold text-on-dark">
        1I
      </span>
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="truncate text-small font-semibold text-on-dark">
          1ª Igreja Presbiteriana
        </span>
        <span className="text-caption font-semibold tracking-caption text-on-dark-muted">
          COMUNICAÇÃO
        </span>
      </span>
    </div>
  );
}

function NavList({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();

  return (
    <nav aria-label="Navegação principal" className="flex flex-col gap-1">
      <p className="px-3 pt-1 pb-2 text-caption font-semibold tracking-caption text-on-dark-muted">
        MENU
      </p>
      {navItems.map((item) => {
        const Icon = item.icon;
        const isActive =
          pathname === item.href || pathname.startsWith(`${item.href}/`);

        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            aria-current={isActive ? "page" : undefined}
            className={cn(
              "flex min-h-11 items-center gap-3 rounded-sm px-3 text-small transition-colors duration-150",
              isActive
                ? "bg-tint-selected font-semibold text-on-dark"
                : "text-on-dark-muted hover:bg-primary-hover hover:text-on-dark",
            )}
          >
            <span
              aria-hidden="true"
              className={cn(
                "h-5 w-0.5 shrink-0 rounded-sm",
                isActive ? "bg-on-dark" : "bg-transparent",
              )}
            />
            <Icon size={16} strokeWidth={1.75} aria-hidden="true" />
            <span className="truncate">{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

function UserFooter({ name, email }: { name: string; email: string }) {
  return (
    <div className="flex flex-col gap-2 px-3 pb-6">
      <div className="flex items-center gap-2">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-on-dark-muted text-caption font-semibold text-on-dark">
          {initials(name)}
        </span>
        <span className="flex min-w-0 flex-col gap-0.5">
          <span className="truncate text-small font-semibold text-on-dark">
            {name}
          </span>
          <span className="truncate text-caption text-on-dark-muted">{email}</span>
        </span>
      </div>
      <form action={signOutAction}>
        <button
          type="submit"
          className="min-h-11 text-caption font-medium text-on-dark-muted underline-offset-4 hover:text-on-dark hover:underline"
        >
          Sair
        </button>
      </form>
    </div>
  );
}

export function AppShell({ user, children }: AppShellProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    if (!drawerOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setDrawerOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [drawerOpen]);

  const currentPage =
    navItems.find(
      (item) =>
        pathname === item.href || pathname.startsWith(`${item.href}/`),
    )?.label ?? "Painel";

  return (
    <div className="flex min-h-dvh">
      <aside className="hidden w-[var(--app-layout-sidebar)] shrink-0 flex-col gap-8 bg-primary px-4 py-6 text-on-dark md:flex">
        <Brand />
        <NavList />
        <div className="flex-1" />
        <UserFooter name={user.name} email={user.email} />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-4 border-b border-divider bg-surface px-4 md:hidden">
          <button
            type="button"
            aria-label="Abrir menu"
            aria-expanded={drawerOpen}
            onClick={() => setDrawerOpen(true)}
            className="flex h-11 w-11 items-center justify-center rounded-md text-primary hover:bg-tint-hover-soft"
          >
            <Menu size={20} strokeWidth={1.75} aria-hidden="true" />
          </button>
          <h1 className="font-display text-title font-semibold tracking-title text-primary">
            {currentPage}
          </h1>
          <span className="ml-auto hidden truncate text-small text-text-muted sm:block">
            {user.name}
          </span>
        </header>

        <main className="w-full flex-1 px-4 py-8 md:p-12">{children}</main>
      </div>

      {drawerOpen ? (
        <div className="fixed inset-0 z-50 md:hidden">
          <button
            type="button"
            aria-label="Fechar menu"
            onClick={() => setDrawerOpen(false)}
            className="absolute inset-0 bg-overlay"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Menu de navegação"
            className="relative flex h-full w-[var(--app-layout-drawer)] flex-col gap-8 bg-primary px-4 py-6 text-on-dark"
          >
            <div className="flex shrink-0 items-start justify-between gap-2">
              <Brand />
              <button
                type="button"
                aria-label="Fechar menu"
                onClick={() => setDrawerOpen(false)}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-on-dark-muted hover:text-on-dark"
              >
                <X size={20} strokeWidth={1.75} aria-hidden="true" />
              </button>
            </div>
            <NavList onNavigate={() => setDrawerOpen(false)} />
            <div className="flex-1" />
            <UserFooter name={user.name} email={user.email} />
          </div>
        </div>
      ) : null}
    </div>
  );
}
