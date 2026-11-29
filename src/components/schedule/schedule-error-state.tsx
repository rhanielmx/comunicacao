"use client";

import { AlertCircle } from "lucide-react";
import { useEffect } from "react";

import { Button } from "@/components/ui/button";
import { StateScreen } from "@/components/ui/state-screen";

/** Erro de carregamento do cronograma com retry do Next (D45). */
export function ScheduleErrorState({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    if (process.env.NODE_ENV === "development") {
      console.error(error);
    }
  }, [error]);

  return (
    <StateScreen
      icon={AlertCircle}
      tone="danger"
      title="Não foi possível carregar o cronograma"
      description="O carregamento falhou. Verifique sua conexão e tente novamente. Se o problema continuar, avise a administração."
      primary={
        <Button type="button" onClick={retry}>
          Tentar novamente
        </Button>
      }
      secondary={{ href: "/dashboard", label: "Voltar ao painel" }}
    />
  );
}
