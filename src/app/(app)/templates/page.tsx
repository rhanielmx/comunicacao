import { connection } from "next/server";
import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { TemplateList } from "@/components/templates/template-list";
import { listTemplatesSchema } from "@/lib/schemas/templates";
import { canMutateTemplates } from "@/lib/services/permissions";
import {
  listTemplateFormOptions,
  listTemplates,
} from "@/lib/services/templates";

// Catálogo lê banco e sessão: rota dinâmica por requisição.
export const instant = false;

type SearchParams = Record<string, string | string[] | undefined>;

function firstValue(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function TemplatesPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  await connection();

  const session = await auth();
  if (!session?.user) redirect("/login");

  const query = await searchParams;
  const parsed = listTemplatesSchema.safeParse(query);
  const filters = parsed.success ? parsed.data : {};
  const [templates, options] = await Promise.all([
    listTemplates(filters),
    listTemplateFormOptions(),
  ]);

  return (
    <TemplateList
      templates={templates}
      filters={filters}
      options={options}
      canMutate={canMutateTemplates(session.user.role)}
      saved={firstValue(query.saved)}
    />
  );
}
