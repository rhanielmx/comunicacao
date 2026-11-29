"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { auth } from "@/auth";
import {
  createEventSchema,
  updateEventSchema,
} from "@/lib/schemas/events";
import {
  canMutateEvents,
  createEvent,
  deleteEvent,
  EventForbiddenError,
  EventNotFoundError,
  MinistryNotFoundError,
  updateEvent,
  type MutationActor,
} from "@/lib/services/events";

export type EventActionState = {
  error?: string;
  success?: string;
} | null;

async function authorizeEvent(): Promise<MutationActor | { error: string }> {
  const session = await auth();
  if (!session?.user?.id) {
    return { error: "Sua sessão expirou. Entre novamente." };
  }
  if (!canMutateEvents(session.user.role)) {
    return { error: "Você não tem permissão para alterar eventos." };
  }
  return { id: session.user.id, role: session.user.role };
}

function failure(error: unknown): EventActionState {
  if (error instanceof EventForbiddenError || error instanceof EventNotFoundError) {
    return { error: error.message };
  }
  if (error instanceof MinistryNotFoundError) {
    return { error: "Ministério não encontrado. Atualize a página e tente novamente." };
  }
  console.error("Falha ao salvar evento", error);
  return { error: "Não foi possível salvar. Tente novamente." };
}

export async function createEventAction(
  _previous: EventActionState,
  formData: FormData,
): Promise<EventActionState> {
  const actor = await authorizeEvent();
  if ("error" in actor) return { error: actor.error };

  const parsed = createEventSchema.safeParse({
    title: formData.get("title"),
    date: formData.get("date"),
    time: formData.get("time"),
    location: formData.get("location"),
    coordination: formData.get("coordination"),
    description: formData.get("description"),
    ministryId: formData.get("ministryId"),
  });
  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Verifique os dados informados.",
    };
  }

  let event;
  try {
    event = await createEvent(parsed.data, actor);
  } catch (error) {
    return failure(error);
  }

  revalidatePath("/eventos");
  redirect(`/eventos/${event.id}`);
}

export async function updateEventAction(
  _previous: EventActionState,
  formData: FormData,
): Promise<EventActionState> {
  const actor = await authorizeEvent();
  if ("error" in actor) return { error: actor.error };

  const id = formData.get("id");
  if (typeof id !== "string" || id === "") {
    return { error: "Evento não encontrado." };
  }

  const parsed = updateEventSchema.safeParse({
    id,
    title: formData.get("title"),
    date: formData.get("date"),
    time: formData.get("time"),
    location: formData.get("location"),
    coordination: formData.get("coordination"),
    description: formData.get("description"),
    ministryId: formData.get("ministryId"),
  });
  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Verifique os dados informados.",
    };
  }

  try {
    await updateEvent(id, parsed.data, actor);
  } catch (error) {
    return failure(error);
  }

  revalidatePath("/eventos");
  revalidatePath(`/eventos/${id}`);
  return { success: "Alterações salvas." };
}

export async function deleteEventAction(
  _previous: EventActionState,
  formData: FormData,
): Promise<EventActionState> {
  const actor = await authorizeEvent();
  if ("error" in actor) return { error: actor.error };

  const id = formData.get("id");
  if (typeof id !== "string" || id === "") {
    return { error: "Evento não encontrado." };
  }

  try {
    await deleteEvent(id, actor);
  } catch (error) {
    return failure(error);
  }

  revalidatePath("/eventos");
  redirect("/eventos");
}
