import { ExternalLink } from "lucide-react";
import Link from "next/link";
import type { MaterialType } from "@prisma/client";

import { Button } from "@/components/ui/button";
import { materialTypeLabels } from "@/lib/labels";
import type { TemplateSuggestion } from "@/lib/services/templates";

type TemplateSuggestionsProps = {
  suggestions: TemplateSuggestion[];
  materialType: MaterialType;
};

/** Atalho link-only no detalhe do pedido; a regra de ranking vem do service (D56). */
export function TemplateSuggestions({
  suggestions,
  materialType,
}: TemplateSuggestionsProps) {
  return (
    <section className="rounded-md border border-divider bg-surface p-5">
      <p className="text-caption font-semibold uppercase tracking-caption text-text-muted">
        Templates sugeridos
      </p>
      <h2 className="mt-1 font-display text-title font-semibold tracking-title text-primary">
        Modelos para esta solicitação
      </h2>
      <p className="mt-2 text-small text-text-muted">
        {materialTypeLabels[materialType]} · palavras do título
      </p>

      {suggestions.length === 0 ? (
        <p className="mt-4 rounded-sm bg-warn-bg p-3 text-small text-warn-text">
          Nenhum modelo para este tipo ainda. O catálogo pode ter outros modelos.
        </p>
      ) : (
        <ul className="mt-4 flex flex-col">
          {suggestions.map((suggestion) => (
            <li
              key={suggestion.id}
              className="flex items-center gap-3 border-t border-divider py-3 first:border-t-0 first:pt-0 last:pb-0"
            >
              <div className="min-w-0 flex-1">
                <p className="truncate text-small font-semibold text-text">
                  {suggestion.name}
                </p>
                <p className="mt-0.5 truncate text-caption text-text-muted">
                  {suggestion.reason}
                </p>
              </div>
              <Button asChild size="sm" variant="outline" className="shrink-0">
                <a
                  href={suggestion.canvaUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Abrir no Canva: ${suggestion.name} (nova aba)`}
                >
                  <ExternalLink size={14} strokeWidth={1.75} aria-hidden="true" />
                  Abrir no Canva
                </a>
              </Button>
            </li>
          ))}
        </ul>
      )}

      <Link
        href={`/templates?materialType=${materialType}`}
        className="mt-4 flex min-h-11 items-center text-small font-semibold text-focus hover:underline"
      >
        Ver todos os templates →
      </Link>
    </section>
  );
}
