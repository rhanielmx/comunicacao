"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { auth } from "@/auth";
import {
  createTemplateSchema,
  setTemplateActiveSchema,
  updateTemplateSchema,
} from "@/lib/schemas/templates";
import {
  canMutateTemplates,
  createTemplate,
  type MutationActor,
  setTemplateActive,
  TemplateForbiddenError,
  TemplateMinistryNotFoundError,
  TemplateNotFoundError,
  updateTemplate,
} from "@/lib/services/templates";

export type TemplateActionState = {
  error?: string;
  success?: string;
} | null;

async function authorize(): Promise<MutationActor | { error: string }> {
  const session = await auth();
  if (!session?.user?.id) {
    return { error: "Sua sessão expirou. Entre novamente." };
  }
  if (!canMutateTemplates(session.user.role)) {
    return { error: "Você não tem permissão para alterar templates." };
  }
  return { id: session.user.id, role: session.user.role };
}

function failure(error: unknown): TemplateActionState {
  if (
    error instanceof TemplateNotFoundError ||
    error instanceof TemplateMinistryNotFoundError ||
    error instanceof TemplateForbiddenError
  ) {
    return { error: error.message };
  }
  console.error("Falha ao salvar template", error);
  return { error: "Não foi possível salvar. Tente novamente." };
}

function catalog(message: string): never {
  revalidatePath("/templates");
  redirect(`/templates?saved=${encodeURIComponent(message)}`);
}

export async function createTemplateAction(
  _previous: TemplateActionState,
  formData: FormData,
): Promise<TemplateActionState> {
  const actor = await authorize();
  if ("error" in actor) return { error: actor.error };

  const parsed = createTemplateSchema.safeParse({
    name: formData.get("name"),
    category: formData.get("category"),
    materialType: formData.get("materialType"),
    canvaUrl: formData.get("canvaUrl"),
    notes: formData.get("notes"),
    ministryId: formData.get("ministryId"),
    active: formData.get("active"),
  });
  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Verifique os dados informados.",
    };
  }

  try {
    await createTemplate(parsed.data, actor);
  } catch (error) {
    return failure(error);
  }

  catalog("Template cadastrado.");
}

export async function updateTemplateAction(
  _previous: TemplateActionState,
  formData: FormData,
): Promise<TemplateActionState> {
  const actor = await authorize();
  if ("error" in actor) return { error: actor.error };

  const id = formData.get("id");
  if (typeof id !== "string" || id === "") {
    return { error: "Template não encontrado." };
  }

  const parsed = updateTemplateSchema.safeParse({
    id,
    name: formData.get("name"),
    category: formData.get("category"),
    materialType: formData.get("materialType"),
    canvaUrl: formData.get("canvaUrl"),
    notes: formData.get("notes"),
    ministryId: formData.get("ministryId"),
    active: formData.get("active"),
  });
  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Verifique os dados informados.",
    };
  }

  try {
    await updateTemplate(id, parsed.data, actor);
  } catch (error) {
    return failure(error);
  }

  revalidatePath(`/templates/${id}/editar`);
  catalog("Alterações salvas.");
}

export async function setTemplateActiveAction(
  _previous: TemplateActionState,
  formData: FormData,
): Promise<TemplateActionState> {
  const actor = await authorize();
  if ("error" in actor) return { error: actor.error };

  const parsed = setTemplateActiveSchema.safeParse({
    id: formData.get("id"),
    active: formData.get("active"),
  });
  if (!parsed.success) {
    return { error: "Dados inválidos." };
  }

  try {
    await setTemplateActive(parsed.data, actor);
  } catch (error) {
    return failure(error);
  }

  catalog(parsed.data.active ? "Template ativado." : "Template desativado.");
}
