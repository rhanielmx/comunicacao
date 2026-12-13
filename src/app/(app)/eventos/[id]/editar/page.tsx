import { Lock } from "lucide-react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";

import { auth } from "@/auth";
import { EventDeleteButton } from "@/components/events/event-delete-button";
import {
  EventForm,
  type EventFormValues,
} from "@/components/events/event-form";
import { Button } from "@/components/ui/button";
import { StateScreen } from "@/components/ui/state-screen";
import { formatTime } from "@/lib/dates";
import { getEvent, listEventFormOptions } from "@/lib/services/events";
import { canMutateEvents } from "@/lib/services/permissions";

export const instant = false;

export default async function EditEventPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();

  const session = await auth();
  if (!session?.user) redirect("/login");

  if (!canMutateEvents(session.user.role)) {
    return (
      <StateScreen
        icon={Lock}
        tone="warn"
        title="Você não pode editar eventos"
        description="Seu acesso é somente leitura. Peça à administração a permissão Editor ou Administrador."
        primary={
          <Button asChild>
            <Link href="/eventos">Voltar para eventos</Link>
          </Button>
        }
        secondary={{ href: "/dashboard", label: "Voltar ao dashboard" }}
      />
    );
  }

  const { id } = await params;
  const [event, options] = await Promise.all([
    getEvent(id),
    listEventFormOptions(),
  ]);
  if (!event) notFound();

  const values: EventFormValues = {
    id: event.id,
    title: event.title,
    date: event.date.toISOString().slice(0, 10),
    time: event.startsAt ? formatTime(event.startsAt).replace("h", ":") : "",
    location: event.location ?? "",
    ministryId: event.ministryId ?? "",
    coordination: event.coordination ?? "",
    description: event.description ?? "",
  };

  return (
    <div className="flex max-w-[var(--app-layout-content-max)] flex-col gap-6">
      <header className="flex flex-col gap-2">
        <Link
          href={`/eventos/${event.id}`}
          className="w-fit text-small font-semibold text-focus hover:underline"
        >
          ← Voltar para o evento
        </Link>
        <p className="text-caption font-semibold uppercase tracking-caption text-text-muted">
          Programação
        </p>
        <h1 className="font-display text-headline font-bold tracking-headline text-primary">
          Editar evento
        </h1>
        <p className="text-small text-text-muted">
          Data, horário e local desta tela são a fonte canônica da programação.
        </p>
      </header>

      <section className="rounded-md border border-divider bg-surface p-5">
        <EventForm mode="edit" options={options} values={values} />
      </section>

      <section className="flex flex-col gap-2 border-t border-divider pt-5">
        <h2 className="text-caption font-semibold uppercase tracking-caption text-text-muted">
          Zona de risco
        </h2>
        <p className="text-small text-text-muted">
          Pedidos vinculados permanecem no sistema, sem evento associado.
        </p>
        <EventDeleteButton id={event.id} />
      </section>
    </div>
  );
}
