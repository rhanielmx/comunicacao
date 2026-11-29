"use client";

import { AlertCircle } from "lucide-react";
import { useEffect } from "react";

import { Button } from "@/components/ui/button";
import { StateScreen } from "@/components/ui/state-screen";

export function EventErrorState({
  error,
  retry,
  title,
  description,
}: {
  error: unknown;
  retry: () => void;
  title: string;
  description: string;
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
      title={title}
      description={description}
      primary={
        <Button type="button" onClick={retry}>
          Tentar novamente
        </Button>
      }
      secondary={{ href: "/eventos", label: "Voltar para eventos" }}
    />
  );
}
