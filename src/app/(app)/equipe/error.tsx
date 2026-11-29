"use client";

import { TeamErrorState } from "@/components/team/team-error-state";

export default function TeamError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  return (
    <TeamErrorState
      error={error}
      retry={retry}
      title="Não foi possível carregar a equipe"
      description="O carregamento falhou. Verifique sua conexão e tente novamente. Se o problema continuar, avise a administração."
    />
  );
}
