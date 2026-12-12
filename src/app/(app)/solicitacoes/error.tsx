"use client";

import { ErrorState } from "@/components/ui/error-state";

export default function RequestsError({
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
      title="Não foi possível carregar as solicitações"
      description="O carregamento falhou. Verifique sua conexão e tente novamente. Se o problema continuar, avise a administração."
      secondary={{ href: "/dashboard", label: "Voltar ao dashboard" }}
    />
  );
}
