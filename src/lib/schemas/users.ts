import { Role, UserFunction } from "@prisma/client";
import { z } from "zod";

/** FormData e searchParams podem devolver arrays; o primeiro valor é o efetivo. */
function first(value: unknown): unknown {
  return Array.isArray(value) ? value[0] : value;
}

function normalized(value: unknown): unknown {
  const firstValue = first(value);
  if (firstValue === null || firstValue === undefined) return undefined;
  return typeof firstValue === "string" && firstValue.trim() === ""
    ? undefined
    : firstValue;
}

const emailFormat = z.email();

const emailSchema = z
  .string()
  .trim()
  .min(1, "Informe o e-mail.")
  .max(254, "O e-mail deve ter no máximo 254 caracteres.")
  .refine((value) => emailFormat.safeParse(value).success, "E-mail inválido.")
  .transform((value) => value.toLowerCase());

const nameSchema = z
  .string()
  .trim()
  .min(1, "Informe o nome.")
  .max(120, "O nome deve ter no máximo 120 caracteres.");

/** bcryptjs aceita no máximo 72 bytes; 10 caracteres evitam senhas triviais. */
const passwordString = z
  .string()
  .trim()
  .min(10, "A senha temporária deve ter pelo menos 10 caracteres.")
  .max(72, "A senha temporária deve ter no máximo 72 caracteres.");

function normalizeActive(value: unknown): unknown {
  const firstValue = first(value);
  if (typeof firstValue === "boolean") return firstValue;
  if (typeof firstValue === "string") {
    const text = firstValue.trim().toLowerCase();
    if (["true", "1", "on", "sim"].includes(text)) return true;
    if (["false", "0", "off", "não", "nao"].includes(text)) return false;
  }
  return firstValue;
}

/** Checkboxes devolvem string[]; valor único é aceito para chamadas diretas. */
function normalizeFunctions(value: unknown): unknown {
  if (value === undefined || value === null) return [];
  return Array.isArray(value) ? value : [value];
}

function uniqueFunctions(value: UserFunction[]): UserFunction[] {
  return [...new Set(value)];
}

export const activeSchema = z.preprocess(normalizeActive, z.boolean());

const functionsSchema = z
  .array(z.enum(UserFunction))
  .transform(uniqueFunctions);

export const setUserActiveSchema = z.object({
  id: z.preprocess(first, z.string().min(1, "Usuário não encontrado.")),
  active: activeSchema,
});

export const createUserSchema = z.object({
  name: z.preprocess(first, nameSchema),
  email: z.preprocess(first, emailSchema),
  password: z.preprocess(first, passwordString),
  role: z.preprocess(first, z.enum(Role)),
  functions: z.preprocess(normalizeFunctions, functionsSchema),
  active: activeSchema.default(true),
});

/** Senha ausente ou vazia na edição nunca altera a senha existente. */
export const updateUserSchema = z.object({
  name: z.preprocess(normalized, nameSchema.optional()),
  email: z.preprocess(normalized, emailSchema.optional()),
  password: z.preprocess(normalized, passwordString.optional()),
  role: z.preprocess(normalized, z.enum(Role).optional()),
  functions: z.preprocess(
    (value) => (value === undefined ? undefined : normalizeFunctions(value)),
    functionsSchema.optional(),
  ),
  active: activeSchema.optional(),
});

export type CreateUserInput = z.infer<typeof createUserSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
export type SetUserActiveInput = z.infer<typeof setUserActiveSchema>;
