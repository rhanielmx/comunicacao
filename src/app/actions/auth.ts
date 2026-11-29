"use server";

import { AuthError } from "next-auth";
import { redirect } from "next/navigation";

import { auth, signIn, signOut, unstable_update } from "@/auth";
import {
  changePasswordSchema,
  signInSchema,
} from "@/lib/schemas/auth";
import {
  changePassword,
  InvalidCurrentPasswordError,
} from "@/lib/services/change-password";

export type AuthActionState = {
  error: string;
  tone?: "danger" | "warn";
} | null;

export async function signInAction(
  _previous: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const parsed = signInSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { error: "Informe um e-mail e uma senha válidos." };
  }

  try {
    await signIn("credentials", {
      ...parsed.data,
      redirectTo: "/dashboard",
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return { error: "E-mail ou senha inválidos." };
    }
    throw error;
  }

  return null;
}

export async function signOutAction(): Promise<void> {
  await signOut({ redirectTo: "/login" });
}

export async function changePasswordAction(
  _previous: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const session = await auth();
  if (!session?.user?.id) {
    return {
      error: "Sua sessão expirou. Entre novamente.",
      tone: "warn",
    };
  }

  const parsed = changePasswordSchema.safeParse({
    currentPassword: formData.get("currentPassword"),
    newPassword: formData.get("newPassword"),
  });

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Verifique os dados informados.",
    };
  }

  try {
    await changePassword({
      userId: session.user.id,
      ...parsed.data,
    });
  } catch (error) {
    if (error instanceof InvalidCurrentPasswordError) {
      return { error: error.message };
    }
    throw error;
  }

  await unstable_update({ user: { mustChangePassword: false } });
  redirect("/dashboard");
}
