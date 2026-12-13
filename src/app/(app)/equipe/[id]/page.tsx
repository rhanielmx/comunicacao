import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";

import { auth } from "@/auth";
import { TeamAccessDenied } from "@/components/team/team-access-denied";
import {
  TeamForm,
  type TeamFormValues,
} from "@/components/team/team-form";
import { canManageUsers } from "@/lib/services/permissions";
import { getUser, UserNotFoundError } from "@/lib/services/users";

export const instant = false;

export default async function EditTeamMemberPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();

  const session = await auth();
  if (!session?.user) redirect("/login");

  if (!canManageUsers(session.user.role)) return <TeamAccessDenied />;

  const { id } = await params;
  let user: Awaited<ReturnType<typeof getUser>>;
  try {
    user = await getUser(id);
  } catch (error) {
    if (error instanceof UserNotFoundError) notFound();
    throw error;
  }

  const values: TeamFormValues = {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    functions: user.functions,
    active: user.active,
  };

  return (
    <div className="flex max-w-[var(--app-layout-content-max)] flex-col gap-6">
      <header className="flex flex-col gap-2">
        <Link
          href="/equipe"
          className="w-fit text-small font-semibold text-focus hover:underline"
        >
          ← Todas as pessoas
        </Link>
        <p className="text-caption font-semibold uppercase tracking-caption text-text-muted">
          Editar pessoa
        </p>
        <h1 className="font-display text-headline font-bold tracking-headline text-primary">
          {user.name}
        </h1>
        <p className="text-small text-text-muted">
          Papel e funções são independentes. A senha continua a mesma se o campo
          ficar vazio.
        </p>
      </header>

      <section className="rounded-md border border-divider bg-surface p-5 sm:p-6">
        <TeamForm mode="edit" values={values} />
      </section>
    </div>
  );
}
