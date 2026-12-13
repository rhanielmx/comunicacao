import { Lock } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { MinistryManager } from "@/components/events/ministry-manager";
import { Button } from "@/components/ui/button";
import { StateScreen } from "@/components/ui/state-screen";
import { listMinistries } from "@/lib/services/events";
import { canMutateMinistries } from "@/lib/services/permissions";

export default async function MinistriesPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");

  if (!canMutateMinistries(session.user.role)) {
    return (
      <StateScreen
        icon={Lock}
        tone="warn"
        title="Área restrita à administração"
        description="Somente a administração cadastra ministérios. Eles nunca concedem acesso ao sistema nem definem permissões."
        primary={
          <Button asChild>
            <Link href="/eventos">Voltar para eventos</Link>
          </Button>
        }
        secondary={{ href: "/dashboard", label: "Voltar ao dashboard" }}
      />
    );
  }

  const ministries = await listMinistries();

  return (
    <div className="flex max-w-[var(--app-layout-content-max)] flex-col gap-6">
      <header className="flex flex-col gap-2">
        <Link
          href="/eventos"
          className="w-fit text-small font-semibold text-focus hover:underline"
        >
          ← Todos os eventos
        </Link>
        <p className="text-caption font-semibold uppercase tracking-caption text-text-muted">
          Administração
        </p>
        <h1 className="font-display text-headline font-bold tracking-headline text-primary">
          Ministérios
        </h1>
        <p className="text-small text-text-muted">
          Os ministérios do seed permanecem disponíveis; desativar preserva o
          histórico e os vínculos existentes.
        </p>
      </header>

      <MinistryManager ministries={ministries} />
    </div>
  );
}
