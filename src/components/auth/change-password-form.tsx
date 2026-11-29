"use client";

import { useActionState } from "react";

import {
  changePasswordAction,
  type AuthActionState,
} from "@/app/actions/auth";
import { Button } from "@/components/ui/button";

const inputClassName =
  "h-11 w-full min-w-0 rounded-md border border-border bg-surface px-3 text-body text-text placeholder:text-text-placeholder focus-visible:border-focus";

const alertClassName = (tone?: "danger" | "warn") =>
  `rounded-sm p-3 text-small ${tone === "warn" ? "bg-warn-bg text-warn-text" : "bg-danger-bg text-danger-text"}`;

export function ChangePasswordForm() {
  const [state, action, isPending] = useActionState<AuthActionState, FormData>(
    changePasswordAction,
    null,
  );

  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <div className="flex min-w-0 flex-col gap-2">
        <label htmlFor="currentPassword" className="text-small font-medium">
          Senha atual
        </label>
        <input
          id="currentPassword"
          name="currentPassword"
          type="password"
          autoComplete="current-password"
          required
          className={inputClassName}
        />
      </div>

      <div className="flex min-w-0 flex-col gap-2">
        <label htmlFor="newPassword" className="text-small font-medium">
          Nova senha
        </label>
        <input
          id="newPassword"
          name="newPassword"
          type="password"
          autoComplete="new-password"
          minLength={8}
          required
          className={inputClassName}
        />
        <span className="text-caption leading-caption text-text-muted">
          Mínimo de 8 caracteres.
        </span>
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
        Salvar nova senha
      </Button>
    </form>
  );
}
