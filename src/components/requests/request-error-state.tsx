"use client";

import { AlertCircle } from "lucide-react";
import { useEffect } from "react";

import { Button } from "@/components/ui/button";
import { StateScreen } from "@/components/ui/state-screen";

type RequestErrorStateProps = {
  error: unknown;
  retry: () => void;
  title: string;
  description: string;
  secondaryHref: string;
  secondaryLabel: string;
};

export function RequestErrorState({
  error,
  retry,
  title,
  description,
  secondaryHref,
  secondaryLabel,
}: RequestErrorStateProps) {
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
      secondary={{ href: secondaryHref, label: secondaryLabel }}
    />
  );
}
