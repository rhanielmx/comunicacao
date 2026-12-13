import { Lock } from "lucide-react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";

import { auth } from "@/auth";
import {
  TemplateForm,
  type TemplateFormValues,
} from "@/components/templates/template-form";
import { Button } from "@/components/ui/button";
import { StateScreen } from "@/components/ui/state-screen";
import { canMutateTemplates } from "@/lib/services/permissions";
import {
  getTemplate,
  listTemplateFormOptions,
} from "@/lib/services/templates";

export const instant = false;

export default async function EditTemplatePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();

  const session = await auth();
  if (!session?.user) redirect("/login");

  if (!canMutateTemplates(session.user.role)) {
    return (
      <StateScreen
        icon={Lock}
        tone="warn"
        title="Você não pode editar templates"
        description="Seu acesso é somente leitura. Peça à administração a permissão Editor ou Administrador para alterar o catálogo."
        primary={
          <Button asChild>
            <Link href="/templates">Voltar para templates</Link>
          </Button>
        }
        secondary={{ href: "/dashboard", label: "Voltar ao dashboard" }}
      />
    );
  }

  const { id } = await params;
  const [template, options] = await Promise.all([
    getTemplate(id),
    listTemplateFormOptions(),
  ]);
  if (!template) notFound();

  const values: TemplateFormValues = {
    id: template.id,
    name: template.name,
    category: template.category,
    materialType: template.materialType,
    canvaUrl: template.canvaUrl,
    notes: template.notes ?? "",
    ministryId: template.ministryId ?? "",
    active: template.active ? "true" : "false",
  };

  return (
    <div className="flex max-w-[var(--app-layout-content-max)] flex-col gap-6">
      <header className="flex flex-col gap-2">
        <Link
          href="/templates"
          className="w-fit text-small font-semibold text-focus hover:underline"
        >
          ← Todos os templates
        </Link>
        <p className="text-caption font-semibold uppercase tracking-caption text-text-muted">
          Editar modelo
        </p>
        <h1 className="font-display text-headline font-bold tracking-headline text-primary">
          {template.name}
        </h1>
        <p className="text-small text-text-muted">
          O link continua o mesmo; altere só o que a equipe realmente usa.
        </p>
      </header>

      <section className="rounded-md border border-divider bg-surface p-5 sm:p-6">
        <TemplateForm mode="edit" options={options} values={values} />
      </section>
    </div>
  );
}
