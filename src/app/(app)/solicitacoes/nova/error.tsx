"use client";

import { RequestErrorState } from "@/components/requests/request-error-state";

export default function NewRequestError({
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
      title="Não foi possível carregar o formulário"
      description="Algumas opções não puderam ser carregadas. Tente novamente antes de preencher o pedido."
      secondaryHref="/solicitacoes"
      secondaryLabel="Voltar para solicitações"
    />
  );
}
