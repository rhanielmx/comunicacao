"use client";

import { useActionState } from "react";

import {
  setTemplateActiveAction,
  type TemplateActionState,
} from "@/app/actions/templates";
import { Button } from "@/components/ui/button";

/** A confirmação de sucesso volta ao catálogo; aqui só o erro permanece inline. */
export function TemplateActiveToggle({
  id,
  active,
}: {
  id: string;
  active: boolean;
}) {
  const [state, action, isPending] = useActionState<
    TemplateActionState,
    FormData
  >(setTemplateActiveAction, null);

  return (
    <form action={action} className="flex flex-col gap-1">
      {state?.error ? (
        <p role="alert" className="text-caption text-danger-text">
          {state.error}
        </p>
      ) : null}
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="active" value={active ? "false" : "true"} />
      <Button
        type="submit"
        size="sm"
        variant="ghost"
        disabled={isPending}
        aria-busy={isPending}
      >
        {active ? "Desativar" : "Ativar"}
      </Button>
    </form>
  );
}
