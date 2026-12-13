import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";

import { auth } from "@/auth";
import { EventDetail } from "@/components/events/event-detail";
import { getAlerts } from "@/lib/services/alerts";
import { getEvent, groupEventResponsibles } from "@/lib/services/events";
import { canMutateEvents } from "@/lib/services/permissions";

// Alertas usam new Date() em America/Fortaleza: rota bloqueante por requisição.
export const instant = false;

export default async function EventDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();

  const session = await auth();
  if (!session?.user) redirect("/login");

  const { id } = await params;
  const event = await getEvent(id);
  if (!event) notFound();

  const requestIds = new Set(event.requests.map((request) => request.id));
  const snapshot = await getAlerts();
  const alerts = snapshot.items.filter(
    (item) => item.eventId === id || (item.requestId && requestIds.has(item.requestId)),
  );

  return (
    <EventDetail
      event={event}
      responsibles={groupEventResponsibles(event.requests)}
      alerts={alerts}
      canMutate={canMutateEvents(session.user.role)}
    />
  );
}
