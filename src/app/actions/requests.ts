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
  createRequestSchema,
  updateRequestSchema,
} from "@/lib/schemas/requests";
import { canMutateRequests } from "@/lib/services/permissions";
import {
  AssigneeNotFoundError,
  createRequest,
  RequestNotFoundError,
  updateRequest,
} from "@/lib/services/requests";

export type RequestActionState = ActionState;

const FORBIDDEN_MESSAGE = "Você não tem permissão para alterar solicitações.";

function failure(error: unknown): RequestActionState {
  if (error instanceof RequestNotFoundError) {
    return { error: "Solicitação não encontrada." };
  }
  if (error instanceof AssigneeNotFoundError) {
    return { error: "Responsável não encontrado." };
  }
  console.error("Falha ao salvar solicitação", error);
  return { error: "Não foi possível salvar. Tente novamente." };
}

export async function createRequestAction(
  _previous: RequestActionState,
  formData: FormData,
): Promise<RequestActionState> {
  const actor = await authorize(canMutateRequests, FORBIDDEN_MESSAGE);
  if (isDenied(actor)) return { error: actor.error };

  const parsed = createRequestSchema.safeParse({
    title: formData.get("title"),
    description: formData.get("description"),
    requesterName: formData.get("requesterName"),
    requesterContact: formData.get("requesterContact"),
    originChannel: formData.get("originChannel"),
    ministryId: formData.get("ministryId"),
    eventId: formData.get("eventId"),
    materialType: formData.get("materialType"),
    priority: formData.get("priority"),
    dueDate: formData.get("dueDate"),
    notes: formData.get("notes"),
    assigneeId: formData.get("assigneeId"),
  });

  if (!parsed.success) return validationError(parsed.error);

  let request;
  try {
    request = await createRequest(parsed.data, actor.userId);
  } catch (error) {
    return failure(error);
  }

  revalidatePath("/solicitacoes");
  redirect(`/solicitacoes/${request.id}`);
}

export async function updateRequestAction(
  _previous: RequestActionState,
  formData: FormData,
): Promise<RequestActionState> {
  const actor = await authorize(canMutateRequests, FORBIDDEN_MESSAGE);
  if (isDenied(actor)) return { error: actor.error };

  const id = readFormId(formData);
  if (!id) return { error: "Solicitação não encontrada." };

  const parsed = updateRequestSchema.safeParse({
    title: formData.get("title"),
    description: formData.get("description"),
    requesterName: formData.get("requesterName"),
    requesterContact: formData.get("requesterContact"),
    originChannel: formData.get("originChannel"),
    ministryId: formData.get("ministryId"),
    eventId: formData.get("eventId"),
    materialType: formData.get("materialType"),
    priority: formData.get("priority"),
    dueDate: formData.get("dueDate"),
    notes: formData.get("notes"),
    assigneeId: formData.get("assigneeId"),
    status: formData.get("status"),
  });

  if (!parsed.success) return validationError(parsed.error);

  try {
    await updateRequest(id, parsed.data, actor.userId);
  } catch (error) {
    return failure(error);
  }

  revalidatePath("/solicitacoes");
  revalidatePath(`/solicitacoes/${id}`);
  return { success: "Alterações salvas." };
}
