"use client";

import { RequestErrorState } from "@/components/requests/request-error-state";

export default function RequestsError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  return (
    <RequestErrorState
      error={error}
      retry={retry}
      title="Não foi possível carregar as solicitações"
      description="O carregamento falhou. Verifique sua conexão e tente novamente. Se o problema continuar, avise a administração."
      secondaryHref="/dashboard"
      secondaryLabel="Voltar ao dashboard"
    />
  );
}
