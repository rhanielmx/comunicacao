"use server";

import { revalidatePath } from "next/cache";

import {
  authorize,
  isDenied,
  readFormId,
  validationError,
  type ActionState,
} from "@/lib/actions";
import {
  createMinistrySchema,
  updateMinistrySchema,
} from "@/lib/schemas/events";
import { canMutateMinistries } from "@/lib/services/permissions";
import {
  createMinistry,
  deleteMinistry,
  MinistryConflictError,
  MinistryForbiddenError,
  MinistryNotFoundError,
  updateMinistry,
} from "@/lib/services/events";

export type MinistryActionState = ActionState;

const FORBIDDEN_MESSAGE = "Somente a administração pode alterar ministérios.";

function failure(error: unknown): MinistryActionState {
  if (
    error instanceof MinistryConflictError ||
    error instanceof MinistryNotFoundError ||
    error instanceof MinistryForbiddenError
  ) {
    return { error: error.message };
  }
  console.error("Falha ao salvar ministério", error);
  return { error: "Não foi possível salvar. Tente novamente." };
}

export async function createMinistryAction(
  _previous: MinistryActionState,
  formData: FormData,
): Promise<MinistryActionState> {
  const actor = await authorize(canMutateMinistries, FORBIDDEN_MESSAGE);
  if (isDenied(actor)) return { error: actor.error };

  const parsed = createMinistrySchema.safeParse({
    name: formData.get("name"),
    slug: formData.get("slug"),
  });
  if (!parsed.success) return validationError(parsed.error);

  try {
    await createMinistry(parsed.data, {
      id: actor.userId,
      role: actor.role,
    });
  } catch (error) {
    return failure(error);
  }

  revalidatePath("/eventos");
  revalidatePath("/eventos/ministerios");
  return { success: "Ministério criado." };
}

export async function updateMinistryAction(
  _previous: MinistryActionState,
  formData: FormData,
): Promise<MinistryActionState> {
  const actor = await authorize(canMutateMinistries, FORBIDDEN_MESSAGE);
  if (isDenied(actor)) return { error: actor.error };

  const id = readFormId(formData);
  if (!id) return { error: "Ministério não encontrado." };

  const parsed = updateMinistrySchema.safeParse({
    id,
    name: formData.get("name"),
    slug: formData.get("slug"),
    active: formData.get("active") ?? undefined,
  });
  if (!parsed.success) return validationError(parsed.error);

  try {
    await updateMinistry(id, parsed.data, {
      id: actor.userId,
      role: actor.role,
    });
  } catch (error) {
    return failure(error);
  }

  revalidatePath("/eventos");
  revalidatePath("/eventos/ministerios");
  return { success: "Alterações salvas." };
}

export async function deleteMinistryAction(
  _previous: MinistryActionState,
  formData: FormData,
): Promise<MinistryActionState> {
  const actor = await authorize(canMutateMinistries, FORBIDDEN_MESSAGE);
  if (isDenied(actor)) return { error: actor.error };

  const id = readFormId(formData);
  if (!id) return { error: "Ministério não encontrado." };

  try {
    await deleteMinistry(id, { id: actor.userId, role: actor.role });
  } catch (error) {
    return failure(error);
  }

  revalidatePath("/eventos");
  revalidatePath("/eventos/ministerios");
  return { success: "Ministério desativado." };
}
