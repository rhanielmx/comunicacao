import { z } from "zod";

/** Estado da visão do cronograma na URL: sem rotas paralelas (D19). */
export const scheduleViewSchema = z.enum(["month", "week", "list"]);
export type ScheduleViewParam = z.infer<typeof scheduleViewSchema>;

function first(value: unknown): unknown {
  return Array.isArray(value) ? value[0] : value;
}

const numberParam = (min: number, max: number) =>
  z.preprocess(
    first,
    z.coerce.number().int().min(min).max(max).optional(),
  );

export const scheduleSearchParamsSchema = z.object({
  view: z.preprocess(first, scheduleViewSchema.optional()),
  y: numberParam(2000, 2100),
  m: numberParam(1, 12),
  d: numberParam(1, 31),
});

export type ScheduleSearchParams = z.infer<typeof scheduleSearchParamsSchema>;
