"use client";

import { AlertCircle } from "lucide-react";
import { useEffect } from "react";

import { Button } from "@/components/ui/button";
import { StateScreen } from "@/components/ui/state-screen";

type ErrorStateProps = {
  error: unknown;
  retry: () => void;
  title: string;
  description: string;
  secondary: { href: string; label: string };
};

/** Fallback padrão de `error.tsx`: selo de erro, retry do Next e um caminho de volta. */
export function ErrorState({
  error,
  retry,
  title,
  description,
  secondary,
}: ErrorStateProps) {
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
      secondary={secondary}
    />
  );
}
