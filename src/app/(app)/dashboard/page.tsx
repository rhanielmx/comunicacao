import { connection } from "next/server";

import { DashboardView } from "@/components/dashboard/dashboard-view";
import { getDashboardData } from "@/lib/services/dashboard";

// A saudação e os alertas usam new Date() em America/Fortaleza: por requisição.
export const instant = false;

export default async function DashboardPage() {
  await connection();
  const data = await getDashboardData();
  return <DashboardView data={data} />;
}
