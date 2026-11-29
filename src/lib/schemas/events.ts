import { z } from "zod";

import { dateOnlySchema } from "./requests";

/** Tipos de alerta usados no filtro da lista e no resumo do evento. */
export const ALERT_KINDS = [
  "OVERDUE",
  "UPCOMING",
  "NO_REQUEST",
  "IN_PRODUCTION",
  "NO_OWNER",
] as const;

export const alertKindSchema = z.enum(ALERT_KINDS);
export type AlertKind = z.infer<typeof alertKindSchema>;

export const alertKindLabels: Record<AlertKind, string> = {
  OVERDUE: "Prazo vencido",
  UPCOMING: "Próximos 7 dias",
  NO_REQUEST: "Sem solicitação",
  IN_PRODUCTION: "Em produção",
  NO_OWNER: "Sem responsável",
};

function normalized(value: unknown): unknown {
  const first = Array.isArray(value) ? value[0] : value;
  if (first === null || first === undefined) return undefined;
  return typeof first === "string" && first.trim() === "" ? undefined : first;
}

/** Na atualização, "" limpa o valor; campo ausente mantém o atual. */
function cleared(value: unknown): unknown {
  const first = Array.isArray(value) ? value[0] : value;
  if (first === undefined) return undefined;
  if (first === null) return null;
  return typeof first === "string" && first.trim() === "" ? null : first;
}

const optionalText = z.preprocess(
  normalized,
  z.string().trim().max(2000, "Texto muito longo.").optional(),
);

const nullableText = z.preprocess(
  cleared,
  z.string().trim().max(2000, "Texto muito longo.").nullable().optional(),
);

const slugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .max(120, "O slug deve ter no máximo 120 caracteres.")
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use letras minúsculas, números e hífens.");

const timeSchema = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Informe o horário como HH:mm.");

const optionalTime = z.preprocess(normalized, timeSchema.optional());
const nullableTime = z.preprocess(cleared, timeSchema.nullable().optional());

export const createMinistrySchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Informe o nome do ministério.")
    .max(120, "O nome deve ter no máximo 120 caracteres."),
  slug: z.preprocess(normalized, slugSchema.optional()),
});

export const updateMinistrySchema = z.object({
  id: z.string().trim().min(1, "Ministério não informado."),
  name: createMinistrySchema.shape.name.optional(),
  slug: z.preprocess(normalized, slugSchema.optional()),
  active: z.preprocess(
    (value) => {
      if (value === undefined) return undefined;
      const first = Array.isArray(value) ? value[0] : value;
      if (first === "true") return true;
      if (first === "false") return false;
      return first;
    },
    z.boolean().optional(),
  ),
});

export const createEventSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Informe o título do evento.")
    .max(200, "O título deve ter no máximo 200 caracteres."),
  date: dateOnlySchema,
  time: optionalTime,
  location: optionalText,
  coordination: optionalText,
  description: optionalText,
  ministryId: optionalText,
});

export const updateEventSchema = z.object({
  id: z.string().trim().min(1, "Evento não informado."),
  title: createEventSchema.shape.title.optional(),
  date: dateOnlySchema.optional(),
  time: nullableTime,
  location: nullableText,
  coordination: nullableText,
  description: nullableText,
  ministryId: nullableText,
});

function optionalDateFilter(value: unknown) {
  const first = normalized(value);
  return typeof first === "string" && dateOnlySchema.safeParse(first).success
    ? first
    : undefined;
}

/** Filtros inválidos na URL são ignorados, sem derrubar a listagem. */
export const listEventsSchema = z.object({
  from: z.preprocess(optionalDateFilter, dateOnlySchema.optional()),
  to: z.preprocess(optionalDateFilter, dateOnlySchema.optional()),
  ministryId: z.preprocess(normalized, z.string().trim().max(120).optional()),
  alert: z.preprocess(
    (value) => (alertKindSchema.safeParse(normalized(value)).success ? normalized(value) : undefined),
    alertKindSchema.optional(),
  ),
});

export type CreateMinistryInput = z.infer<typeof createMinistrySchema>;
export type UpdateMinistryInput = z.infer<typeof updateMinistrySchema>;
export type CreateEventInput = z.infer<typeof createEventSchema>;
export type UpdateEventInput = z.infer<typeof updateEventSchema>;
export type ListEventsFilters = z.infer<typeof listEventsSchema>;
