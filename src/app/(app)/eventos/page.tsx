import { redirect } from "next/navigation";
import { connection } from "next/server";

import { auth } from "@/auth";
import { EventList } from "@/components/events/event-list";
import { listEventsSchema } from "@/lib/schemas/events";
import { getAlerts } from "@/lib/services/alerts";
import { listEvents, listMinistries } from "@/lib/services/events";
import {
  canMutateEvents,
  canMutateMinistries,
} from "@/lib/services/permissions";

// Alertas usam new Date() em America/Fortaleza: rota bloqueante por requisição.
export const instant = false;

type SearchParams = Record<string, string | string[] | undefined>;

export default async function EventsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  await connection();

  const parsed = listEventsSchema.safeParse(await searchParams);
  const filters = parsed.success ? parsed.data : {};
  const session = await auth();
  if (!session?.user) redirect("/login");

  const alerts = await getAlerts();
  const alertEventIds = filters.alert ? alerts.eventIdsByKind[filters.alert] : undefined;
  const [events, ministries] = await Promise.all([
    listEvents(filters, alertEventIds),
    listMinistries(),
  ]);

  return (
    <EventList
      events={events}
      filters={filters}
      ministries={ministries}
      alerts={alerts}
      canMutate={canMutateEvents(session.user.role)}
      isAdmin={canMutateMinistries(session.user.role)}
    />
  );
}
