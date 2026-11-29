"use client";

import { EventErrorState } from "@/components/events/event-error-state";

export default function EventsError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  return (
    <EventErrorState
      error={error}
      retry={retry}
      title="Não foi possível carregar os eventos"
      description="O carregamento falhou. Verifique sua conexão e tente novamente. Se o problema continuar, avise a administração."
    />
  );
}
