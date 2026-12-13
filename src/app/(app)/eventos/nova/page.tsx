import { Lock } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";

import { auth } from "@/auth";
import { EventForm } from "@/components/events/event-form";
import { Button } from "@/components/ui/button";
import { StateScreen } from "@/components/ui/state-screen";
import { listEventFormOptions } from "@/lib/services/events";
import { canMutateEvents } from "@/lib/services/permissions";

export const instant = false;

export default async function NewEventPage() {
  await connection();

  const session = await auth();
  if (!session?.user) redirect("/login");

  if (!canMutateEvents(session.user.role)) {
    return (
      <StateScreen
        icon={Lock}
        tone="warn"
        title="Você não pode criar eventos"
        description="Seu acesso é somente leitura. Peça à administração a permissão Editor ou Administrador para registrar a programação."
        primary={
          <Button asChild>
            <Link href="/eventos">Voltar para eventos</Link>
          </Button>
        }
        secondary={{ href: "/dashboard", label: "Voltar ao dashboard" }}
      />
    );
  }

  const options = await listEventFormOptions();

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
          Programação
        </p>
        <h1 className="font-display text-headline font-bold tracking-headline text-primary">
          Novo evento
        </h1>
        <p className="text-small text-text-muted">
          Registre a programação mesmo sem nenhuma solicitação vinculada.
        </p>
      </header>

      <section className="rounded-md border border-divider bg-surface p-5">
        <EventForm mode="create" options={options} />
      </section>
    </div>
  );
}
