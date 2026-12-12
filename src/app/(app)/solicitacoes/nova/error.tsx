"use client";

import { ErrorState } from "@/components/ui/error-state";

export default function NewRequestError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  return (
    <ErrorState
      error={error}
      retry={retry}
      title="Não foi possível carregar o formulário"
      description="Algumas opções não puderam ser carregadas. Tente novamente antes de preencher o pedido."
      secondary={{ href: "/solicitacoes", label: "Voltar para solicitações" }}
    />
  );
}
