"use client";

import { RequestErrorState } from "@/components/requests/request-error-state";

export default function RequestDetailError({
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
      title="Não foi possível carregar a solicitação"
      description="O registro pode ter sido removido ou o carregamento falhou. Tente novamente ou volte à lista."
      secondaryHref="/solicitacoes"
      secondaryLabel="Voltar para solicitações"
    />
  );
}
