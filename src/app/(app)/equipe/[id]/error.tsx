"use client";

import { ErrorState } from "@/components/ui/error-state";

export default function EditTeamMemberError({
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
      title="Não foi possível abrir esta pessoa"
      description="Os dados não puderam ser carregados. Tente novamente ou volte para a lista da equipe."
      secondary={{ href: "/equipe", label: "Voltar para equipe" }}
    />
  );
}
