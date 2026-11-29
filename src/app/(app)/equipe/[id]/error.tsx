"use client";

import { TeamErrorState } from "@/components/team/team-error-state";

export default function EditTeamMemberError({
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
      title="Não foi possível abrir esta pessoa"
      description="Os dados não puderam ser carregados. Tente novamente ou volte para a lista da equipe."
    />
  );
}
