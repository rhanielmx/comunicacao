"use client";

import { useActionState } from "react";

import {
  signInAction,
  type AuthActionState,
} from "@/app/actions/auth";
import { Button } from "@/components/ui/button";

const inputClassName =
  "h-11 w-full min-w-0 rounded-md border border-border bg-surface px-3 text-body text-text placeholder:text-text-placeholder focus-visible:border-focus";

const alertClassName = (tone?: "danger" | "warn") =>
  `rounded-sm p-3 text-small ${tone === "warn" ? "bg-warn-bg text-warn-text" : "bg-danger-bg text-danger-text"}`;

export function SignInForm() {
  const [state, action, isPending] = useActionState<AuthActionState, FormData>(
    signInAction,
    null,
  );

  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <div className="flex min-w-0 flex-col gap-2">
        <label htmlFor="email" className="text-small font-medium">
          E-mail
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="username"
          required
          className={inputClassName}
        />
      </div>

      <div className="flex min-w-0 flex-col gap-2">
        <label htmlFor="password" className="text-small font-medium">
          Senha
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className={inputClassName}
        />
      </div>

      {state?.error ? (
        <p role="alert" className={alertClassName(state?.tone)}>
          {state.error}
        </p>
      ) : null}

      <Button
        type="submit"
        className="font-semibold"
        disabled={isPending}
        aria-busy={isPending}
      >
        Entrar
      </Button>

      {isPending ? (
        <div role="status" aria-live="polite" className="flex flex-col gap-2">
          <div className="h-1 w-full overflow-hidden rounded-full bg-tint-hover-soft">
            <div className="h-full w-full animate-pulse rounded-full bg-focus" />
          </div>
          <p className="text-small font-semibold text-focus">Entrando…</p>
        </div>
      ) : null}
    </form>
  );
}
