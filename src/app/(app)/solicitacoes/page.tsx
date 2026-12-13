import { connection } from "next/server";
import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { RequestList } from "@/components/requests/request-list";
import { listRequestsSchema } from "@/lib/schemas/requests";
import { canMutateRequests } from "@/lib/services/permissions";
import { listRequests, listRequestFormOptions } from "@/lib/services/requests";

// Dados da lista usam new Date() em America/Fortaleza: rota bloqueante por requisição.
export const instant = false;

type SearchParams = Record<string, string | string[] | undefined>;

export default async function RequestsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  await connection();

  const parsed = listRequestsSchema.safeParse(await searchParams);
  const filters = parsed.success ? parsed.data : {};
  const session = await auth();
  if (!session?.user) redirect("/login");

  const [requests, options] = await Promise.all([
    listRequests(filters),
    listRequestFormOptions(),
  ]);

  return (
    <RequestList
      requests={requests}
      filters={filters}
      options={options}
      canMutate={canMutateRequests(session.user.role)}
    />
  );
}
