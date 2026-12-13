"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import {
  authorize,
  isDenied,
  readFormId,
  validationError,
  type ActionState,
} from "@/lib/actions";
import {
  createEventSchema,
  updateEventSchema,
} from "@/lib/schemas/events";
import {
  canMutateEvents,
} from "@/lib/services/permissions";
import {
  createEvent,
  deleteEvent,
  EventForbiddenError,
  EventNotFoundError,
  MinistryNotFoundError,
  updateEvent,
} from "@/lib/services/events";

export type EventActionState = ActionState;

const FORBIDDEN_MESSAGE = "Você não tem permissão para alterar eventos.";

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
  const actor = await authorize(canMutateEvents, FORBIDDEN_MESSAGE);
  if (isDenied(actor)) return { error: actor.error };

  const parsed = createEventSchema.safeParse({
    title: formData.get("title"),
    date: formData.get("date"),
    time: formData.get("time"),
    location: formData.get("location"),
    coordination: formData.get("coordination"),
    description: formData.get("description"),
    ministryId: formData.get("ministryId"),
  });
  if (!parsed.success) return validationError(parsed.error);

  let event;
  try {
    event = await createEvent(parsed.data, {
      id: actor.userId,
      role: actor.role,
    });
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
  const actor = await authorize(canMutateEvents, FORBIDDEN_MESSAGE);
  if (isDenied(actor)) return { error: actor.error };

  const id = readFormId(formData);
  if (!id) return { error: "Evento não encontrado." };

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
  if (!parsed.success) return validationError(parsed.error);

  try {
    await updateEvent(id, parsed.data, {
      id: actor.userId,
      role: actor.role,
    });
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
  const actor = await authorize(canMutateEvents, FORBIDDEN_MESSAGE);
  if (isDenied(actor)) return { error: actor.error };

  const id = readFormId(formData);
  if (!id) return { error: "Evento não encontrado." };

  try {
    await deleteEvent(id, { id: actor.userId, role: actor.role });
  } catch (error) {
    return failure(error);
  }

  revalidatePath("/eventos");
  redirect("/eventos");
}
