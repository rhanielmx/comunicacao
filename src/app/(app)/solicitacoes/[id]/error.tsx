"use client";

import { ErrorState } from "@/components/ui/error-state";

export default function RequestDetailError({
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
      title="Não foi possível carregar a solicitação"
      description="O registro pode ter sido removido ou o carregamento falhou. Tente novamente ou volte à lista."
      secondary={{ href: "/solicitacoes", label: "Voltar para solicitações" }}
    />
  );
}
