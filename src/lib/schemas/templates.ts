import { MaterialType } from "@prisma/client";
import { z } from "zod";

/** searchParams e FormData podem devolver array; o primeiro valor é o efetivo. */
function paramValue(value: unknown): unknown {
  return Array.isArray(value) ? value[0] : value;
}

function normalized(value: unknown): unknown {
  const first = paramValue(value);
  if (first === null || first === undefined) return undefined;
  return typeof first === "string" && first.trim() === "" ? undefined : first;
}

/** Na atualização, "" limpa o valor; campo ausente mantém o atual. */
function cleared(value: unknown): unknown {
  const first = paramValue(value);
  if (first === undefined) return undefined;
  if (first === null) return null;
  if (typeof first === "string" && first.trim() === "") return null;
  return first;
}

const optionalText = z.preprocess(
  normalized,
  z.string().trim().max(2000, "Texto muito longo.").optional(),
);

const nullableText = z.preprocess(
  cleared,
  z.string().trim().max(2000, "Texto muito longo.").nullable().optional(),
);

function optionalEnum<S extends z.ZodType>(schema: S) {
  return z.preprocess(normalized, schema.optional());
}

function activeValue(value: unknown): unknown {
  const first = paramValue(value);
  if (first === undefined || first === null || first === "") return undefined;
  if (typeof first === "boolean") return first;
  if (typeof first === "string") {
    const text = first.trim().toLowerCase();
    if (["true", "on", "1"].includes(text)) return true;
    if (["false", "off", "0"].includes(text)) return false;
  }
  return first;
}

const optionalActive = z.preprocess(activeValue, z.boolean().optional());

/** Filtro inválido na URL é ignorado, sem derrubar a lista inteira. */
function filterEnum<S extends z.ZodType>(schema: S) {
  return z.preprocess(
    (value) => {
      const first = paramValue(value);
      return schema.safeParse(first).success ? first : undefined;
    },
    schema.optional(),
  );
}

/** Link-only: apenas URLs HTTPS do Canva são aceitas (D55). */
export const canvaUrlSchema = z
  .string()
  .trim()
  .url("Informe uma URL válida do Canva.")
  .refine((value) => {
    try {
      const url = new URL(value);
      const host = url.hostname.toLowerCase();
      return (
        url.protocol === "https:" &&
        (host === "canva.com" || host === "www.canva.com") &&
        url.pathname.replace(/[^a-zA-Z0-9_-]/g, "").length > 0
      );
    } catch {
      return false;
    }
  }, "Use um link do Canva: https://www.canva.com/...");

const nameSchema = z
  .string()
  .trim()
  .min(1, "Informe o nome do template.")
  .max(120, "O nome deve ter no máximo 120 caracteres.");

const categorySchema = z
  .string()
  .trim()
  .min(1, "Informe a categoria.")
  .max(80, "A categoria deve ter no máximo 80 caracteres.");

export const createTemplateSchema = z.object({
  name: nameSchema,
  category: categorySchema,
  materialType: optionalEnum(z.enum(MaterialType)),
  canvaUrl: canvaUrlSchema,
  notes: optionalText,
  ministryId: optionalText,
  active: optionalActive,
});

export const updateTemplateSchema = z.object({
  id: z.string().trim().min(1),
  name: z.preprocess(normalized, nameSchema.optional()),
  category: z.preprocess(normalized, categorySchema.optional()),
  materialType: optionalEnum(z.enum(MaterialType)),
  canvaUrl: z.preprocess(
    normalized,
    canvaUrlSchema.optional(),
  ),
  notes: nullableText,
  ministryId: nullableText,
  active: optionalActive,
});

export const setTemplateActiveSchema = z.object({
  id: z.string().trim().min(1),
  active: z.preprocess(activeValue, z.boolean()),
});

export const listTemplatesSchema = z.object({
  search: optionalText,
  category: optionalText,
  materialType: filterEnum(z.enum(MaterialType)),
  ministryId: optionalText,
});

export type CreateTemplateInput = z.infer<typeof createTemplateSchema>;
export type UpdateTemplateInput = z.infer<typeof updateTemplateSchema>;
export type SetTemplateActiveInput = z.infer<typeof setTemplateActiveSchema>;
export type ListTemplatesFilters = z.infer<typeof listTemplatesSchema>;
