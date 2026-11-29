"use client";

import { useActionState } from "react";

import {
  deleteEventAction,
  type EventActionState,
} from "@/app/actions/events";
import { Button } from "@/components/ui/button";

/** Ação secundária da edição: pedidos vinculados são preservados (onDelete: SetNull). */
export function EventDeleteButton({ id }: { id: string }) {
  const [state, action, pending] = useActionState<EventActionState, FormData>(
    deleteEventAction,
    null,
  );

  return (
    <form action={action} className="flex flex-col items-start gap-2">
      <input type="hidden" name="id" value={id} />
      <Button
        type="submit"
        variant="outline"
        disabled={pending}
        aria-busy={pending}
      >
        Excluir evento
      </Button>
      {state?.error ? (
        <p role="alert" className="text-small text-danger-text">
          {state.error}
        </p>
      ) : null}
      <span aria-live="polite" className="min-h-5 text-small text-text-muted">
        {pending ? "Excluindo…" : ""}
      </span>
    </form>
  );
}
