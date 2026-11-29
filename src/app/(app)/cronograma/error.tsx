"use client";

import { ScheduleErrorState } from "@/components/schedule/schedule-error-state";

export default function ScheduleError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  return <ScheduleErrorState error={error} retry={retry} />;
}
