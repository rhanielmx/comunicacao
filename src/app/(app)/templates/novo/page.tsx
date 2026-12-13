import { Lock } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";

import { auth } from "@/auth";
import { TemplateForm } from "@/components/templates/template-form";
import { Button } from "@/components/ui/button";
import { StateScreen } from "@/components/ui/state-screen";
import { canMutateTemplates } from "@/lib/services/permissions";
import { listTemplateFormOptions } from "@/lib/services/templates";

export const instant = false;

export default async function NewTemplatePage() {
  await connection();

  const session = await auth();
  if (!session?.user) redirect("/login");

  if (!canMutateTemplates(session.user.role)) {
    return (
      <StateScreen
        icon={Lock}
        tone="warn"
        title="Você não pode cadastrar templates"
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

  const options = await listTemplateFormOptions();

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
          Novo modelo
        </p>
        <h1 className="font-display text-headline font-bold tracking-headline text-primary">
          Cadastrar template
        </h1>
        <p className="text-small text-text-muted">
          Guarde apenas o link e as informações que ajudam a equipe a escolher o modelo.
        </p>
      </header>

      <section className="rounded-md border border-divider bg-surface p-5 sm:p-6">
        <TemplateForm mode="create" options={options} />
      </section>
    </div>
  );
}
