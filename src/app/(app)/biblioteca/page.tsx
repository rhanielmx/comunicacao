import { connection } from "next/server";
import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { LibraryView } from "@/components/library/library-view";
import { listFilesSchema } from "@/lib/schemas/files";
import { listFiles } from "@/lib/services/files";
import { canMutateFiles } from "@/lib/services/permissions";
import { listRequestFormOptions } from "@/lib/services/requests";

// A biblioteca lê dados do banco e da sessão: rota dinâmica por requisição.
export const instant = false;

type SearchParams = Record<string, string | string[] | undefined>;

export default async function LibraryPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  await connection();

  const session = await auth();
  if (!session?.user) redirect("/login");

  const parsed = listFilesSchema.safeParse(await searchParams);
  const filters = parsed.success ? parsed.data : {};
  const [files, options] = await Promise.all([
    listFiles(filters),
    listRequestFormOptions(),
  ]);

  return (
    <LibraryView
      files={files}
      filters={filters}
      options={options}
      canMutate={canMutateFiles(session.user.role)}
    />
  );
}
