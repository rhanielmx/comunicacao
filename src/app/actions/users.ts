"use server";

import { revalidatePath } from "next/cache";

import { auth } from "@/auth";
import {
  createUserSchema,
  setUserActiveSchema,
  updateUserSchema,
} from "@/lib/schemas/users";
import {
  activateUser,
  canManageUsers,
  createUser,
  deactivateUser,
  DuplicateUserEmailError,
  updateUser,
  UserNotFoundError,
} from "@/lib/services/users";

export type UserActionState = {
  error?: string;
  success?: string;
} | null;

async function authorizeAdmin(): Promise<
  { userId: string } | { error: string }
> {
  const session = await auth();
  if (!session?.user?.id) {
    return { error: "Sua sessão expirou. Entre novamente." };
  }
  if (!canManageUsers(session.user.role)) {
    return { error: "Somente a administração pode alterar a equipe." };
  }
  return { userId: session.user.id };
}

function failure(error: unknown): UserActionState {
  if (error instanceof UserNotFoundError) {
    return { error: "Usuário não encontrado." };
  }
  if (error instanceof DuplicateUserEmailError) {
    return { error: "Já existe uma pessoa com este e-mail." };
  }
  console.error("Falha ao salvar usuário", error);
  return { error: "Não foi possível salvar. Tente novamente." };
}

/** Senha temporária nunca é devolvida nem registrada em mensagem. */
export async function createUserAction(
  _previous: UserActionState,
  formData: FormData,
): Promise<UserActionState> {
  const actor = await authorizeAdmin();
  if ("error" in actor) return { error: actor.error };

  const parsed = createUserSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("temporaryPassword"),
    role: formData.get("role"),
    functions: formData.getAll("functions"),
    active: formData.get("active"),
  });

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Verifique os dados informados.",
    };
  }

  try {
    await createUser(parsed.data, actor.userId);
  } catch (error) {
    return failure(error);
  }

  revalidatePath("/equipe");
  return {
    success: "Pessoa cadastrada. A senha temporária exige troca no primeiro acesso.",
  };
}

/** Um campo vazio em temporaryPassword mantém a senha atual. */
export async function updateUserAction(
  _previous: UserActionState,
  formData: FormData,
): Promise<UserActionState> {
  const actor = await authorizeAdmin();
  if ("error" in actor) return { error: actor.error };

  const id = formData.get("id");
  if (typeof id !== "string" || id === "") {
    return { error: "Usuário não encontrado." };
  }

  const parsed = updateUserSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("temporaryPassword"),
    role: formData.get("role"),
    functions: formData.getAll("functions"),
    active: formData.get("active"),
  });

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Verifique os dados informados.",
    };
  }

  try {
    await updateUser(id, parsed.data, actor.userId);
  } catch (error) {
    return failure(error);
  }

  revalidatePath("/equipe");
  revalidatePath(`/equipe/${id}`);
  const passwordValue = formData.get("temporaryPassword");
  const resetPassword =
    typeof passwordValue === "string" && passwordValue.trim() !== "";
  return {
    success: resetPassword
      ? "Senha temporária definida. A troca é obrigatória no próximo acesso."
      : "Alterações salvas.",
  };
}

export async function setUserActiveAction(
  _previous: UserActionState,
  formData: FormData,
): Promise<UserActionState> {
  const actor = await authorizeAdmin();
  if ("error" in actor) return { error: actor.error };

  const parsed = setUserActiveSchema.safeParse({
    id: formData.get("id"),
    active: formData.get("active"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }

  try {
    if (parsed.data.active) {
      await activateUser(parsed.data.id, actor.userId);
    } else {
      await deactivateUser(parsed.data.id, actor.userId);
    }
  } catch (error) {
    return failure(error);
  }

  revalidatePath("/equipe");
  revalidatePath(`/equipe/${parsed.data.id}`);
  return null;
}
