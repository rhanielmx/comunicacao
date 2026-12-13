import { connection } from "next/server";

import { auth } from "@/auth";
import { ScheduleView } from "@/components/schedule/schedule-view";
import { scheduleSearchParamsSchema } from "@/lib/schemas/schedule";
import { canMutateRequests } from "@/lib/services/permissions";
import {
  anchorFromToday,
  getScheduleData,
  type ScheduleRange,
} from "@/lib/services/schedule";

// Dados e âncora usam a data atual em America/Fortaleza: por requisição.
export const instant = false;

type SearchParams = Record<string, string | string[] | undefined>;

function rangeFrom(params: SearchParams): ScheduleRange {
  const parsed = scheduleSearchParamsSchema.safeParse(params);
  const fallback = anchorFromToday();
  if (!parsed.success) return { ...fallback, view: "month" };

  const { view, y, m, d } = parsed.data;
  return {
    view: view ?? "month",
    year: y ?? fallback.year,
    month: m === undefined ? fallback.month : m - 1,
    day: d ?? 1,
  };
}

export default async function SchedulePage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  await connection();

  const [params, session] = await Promise.all([searchParams, auth()]);
  const range = rangeFrom(params);
  const data = await getScheduleData(range);
  const role = session?.user?.role ?? "VIEWER";

  return <ScheduleView data={data} range={range} canMutate={canMutateRequests(role)} />;
}
