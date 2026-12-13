import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";

import { auth } from "@/auth";
import { TeamAccessDenied } from "@/components/team/team-access-denied";
import { TeamForm } from "@/components/team/team-form";
import { canManageUsers } from "@/lib/services/permissions";

export const instant = false;

export default async function NewTeamMemberPage() {
  await connection();

  const session = await auth();
  if (!session?.user) redirect("/login");

  if (!canManageUsers(session.user.role)) return <TeamAccessDenied />;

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
          Nova pessoa
        </p>
        <h1 className="font-display text-headline font-bold tracking-headline text-primary">
          Cadastrar pessoa
        </h1>
        <p className="text-small text-text-muted">
          Defina papel e funções separadamente. A pessoa troca a senha no
          primeiro acesso.
        </p>
      </header>

      <section className="rounded-md border border-divider bg-surface p-5 sm:p-6">
        <TeamForm mode="create" />
      </section>
    </div>
  );
}
