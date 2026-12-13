import { redirect } from "next/navigation";
import { connection } from "next/server";

import { auth } from "@/auth";
import { TeamList } from "@/components/team/team-list";
import { canManageUsers } from "@/lib/services/permissions";
import { listUsers, OVERLOAD_THRESHOLD } from "@/lib/services/users";

// Sessão e carga de trabalho são lidas por requisição.
export const instant = false;

export default async function TeamPage() {
  await connection();

  const session = await auth();
  if (!session?.user) redirect("/login");

  const users = await listUsers();

  return (
    <TeamList
      users={users}
      canManage={canManageUsers(session.user.role)}
      overloadThreshold={OVERLOAD_THRESHOLD}
    />
  );
}
