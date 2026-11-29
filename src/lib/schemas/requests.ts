import {
  MaterialType,
  OriginChannel,
  Priority,
  RequestStatus,
} from "@prisma/client";
import { z } from "zod";

/** searchParams pode devolver array; o primeiro valor é o filtro efetivo. */
function paramValue(value: unknown): unknown {
  return Array.isArray(value) ? value[0] : value;
}

function normalized(value: unknown): unknown {
  const first = paramValue(value);
  if (first === null || first === undefined) return undefined;
  return typeof first === "string" && first.trim() === "" ? undefined : first;
}

/** FormData devolve "" ou null para campos vazios; domínio trata como ausente. */
export const optionalText = z.preprocess(
  normalized,
  z.string().trim().max(2000, "Texto muito longo.").optional(),
);

/** Na atualização, "" significa limpar; campo ausente continua sem efeito. */
function cleared(value: unknown): unknown {
  const first = paramValue(value);
  if (first === undefined) return undefined;
  if (first === null) return null;
  if (typeof first === "string" && first.trim() === "") return null;
  return first;
}

const nullableText = z.preprocess(
  cleared,
  z.string().trim().max(2000, "Texto muito longo.").nullable().optional(),
);

/** Prazos são date-only; a validação usa UTC para não deslocar o dia (D31). */
export const dateOnlySchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Informe a data no formato AAAA-MM-DD.")
  .refine((value) => {
    const date = new Date(`${value}T00:00:00.000Z`);
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
  }, "Data inválida.");

export const optionalDate = z.preprocess(normalized, dateOnlySchema.optional());
const nullableDate = z.preprocess(
  cleared,
  dateOnlySchema.nullable().optional(),
);

/** Select vazio chega como ""; valor inválido segue para a enum rejeitar. */
function optionalEnum<S extends z.ZodType>(schema: S) {
  return z.preprocess(normalized, schema.optional());
}

function nullableEnum<S extends z.ZodType>(schema: S) {
  return z.preprocess(cleared, schema.nullable().optional());
}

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

export const createRequestSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Informe o título da solicitação.")
    .max(200, "O título deve ter no máximo 200 caracteres."),
  description: optionalText,
  requesterName: optionalText,
  requesterContact: optionalText,
  originChannel: optionalEnum(z.enum(OriginChannel)),
  ministryId: optionalText,
  eventId: optionalText,
  materialType: optionalEnum(z.enum(MaterialType)),
  priority: optionalEnum(z.enum(Priority)),
  dueDate: optionalDate,
  notes: optionalText,
  assigneeId: optionalText,
});

export const updateRequestSchema = z.object({
  title: createRequestSchema.shape.title.optional(),
  description: nullableText,
  requesterName: nullableText,
  requesterContact: nullableText,
  originChannel: nullableEnum(z.enum(OriginChannel)),
  ministryId: nullableText,
  eventId: nullableText,
  materialType: nullableEnum(z.enum(MaterialType)),
  priority: nullableEnum(z.enum(Priority)),
  dueDate: nullableDate,
  notes: nullableText,
  assigneeId: nullableText,
  status: optionalEnum(z.enum(RequestStatus)),
});

export const listRequestsSchema = z.object({
  search: optionalText,
  status: filterEnum(z.enum(RequestStatus)),
  priority: filterEnum(z.enum(Priority)),
  ministryId: optionalText,
  assigneeId: optionalText,
  overdue: filterEnum(z.enum(["true", "false"])),
  dueDateFrom: optionalDate,
  dueDateTo: optionalDate,
});

export type CreateRequestInput = z.infer<typeof createRequestSchema>;
export type UpdateRequestInput = z.infer<typeof updateRequestSchema>;
export type ListRequestsFilters = z.infer<typeof listRequestsSchema>;
