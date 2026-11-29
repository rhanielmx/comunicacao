"use client";

import { TemplateErrorState } from "@/components/templates/template-error-state";

export default function TemplatesError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  return <TemplateErrorState error={error} retry={retry} />;
}
