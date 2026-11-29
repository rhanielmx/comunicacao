"use client";

import { useActionState } from "react";

import {
  setUserActiveAction,
  type UserActionState,
} from "@/app/actions/users";
import { Button } from "@/components/ui/button";

/** Ação secundária: ativar/desativar sem expor senha nem papel no cliente. */
export function TeamActiveToggle({
  id,
  name,
  active,
}: {
  id: string;
  name: string;
  active: boolean;
}) {
  const [state, formAction, isPending] = useActionState<
    UserActionState,
    FormData
  >(setUserActiveAction, null);

  return (
    <form action={formAction} className="flex flex-col items-start gap-1">
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="active" value={active ? "false" : "true"} />
      <Button
        type="submit"
        variant="link"
        size="sm"
        disabled={isPending}
        aria-busy={isPending}
        aria-label={`${active ? "Desativar" : "Ativar"} ${name}`}
      >
        {active ? "Desativar" : "Ativar"}
      </Button>
      {state?.error ? (
        <p role="alert" className="text-caption text-danger-text">
          {state.error}
        </p>
      ) : null}
    </form>
  );
}
