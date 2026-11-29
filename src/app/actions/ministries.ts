"use server";

import { revalidatePath } from "next/cache";

import { auth } from "@/auth";
import {
  createMinistrySchema,
  updateMinistrySchema,
} from "@/lib/schemas/events";
import {
  canMutateMinistries,
  createMinistry,
  deleteMinistry,
  MinistryConflictError,
  MinistryForbiddenError,
  MinistryNotFoundError,
  updateMinistry,
  type MutationActor,
} from "@/lib/services/events";

export type MinistryActionState = {
  error?: string;
  success?: string;
} | null;

async function authorizeMinistry(): Promise<MutationActor | { error: string }> {
  const session = await auth();
  if (!session?.user?.id) {
    return { error: "Sua sessão expirou. Entre novamente." };
  }
  if (!canMutateMinistries(session.user.role)) {
    return { error: "Somente a administração pode alterar ministérios." };
  }
  return { id: session.user.id, role: session.user.role };
}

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
  const actor = await authorizeMinistry();
  if ("error" in actor) return { error: actor.error };

  const parsed = createMinistrySchema.safeParse({
    name: formData.get("name"),
    slug: formData.get("slug"),
  });
  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Verifique os dados informados.",
    };
  }

  try {
    await createMinistry(parsed.data, actor);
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
  const actor = await authorizeMinistry();
  if ("error" in actor) return { error: actor.error };

  const id = formData.get("id");
  if (typeof id !== "string" || id === "") {
    return { error: "Ministério não encontrado." };
  }

  const parsed = updateMinistrySchema.safeParse({
    id,
    name: formData.get("name"),
    slug: formData.get("slug"),
    active: formData.get("active") ?? undefined,
  });
  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Verifique os dados informados.",
    };
  }

  try {
    await updateMinistry(id, parsed.data, actor);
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
  const actor = await authorizeMinistry();
  if ("error" in actor) return { error: actor.error };

  const id = formData.get("id");
  if (typeof id !== "string" || id === "") {
    return { error: "Ministério não encontrado." };
  }

  try {
    await deleteMinistry(id, actor);
  } catch (error) {
    return failure(error);
  }

  revalidatePath("/eventos");
  revalidatePath("/eventos/ministerios");
  return { success: "Ministério desativado." };
}
