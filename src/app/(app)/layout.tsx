import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { AppShell } from "@/components/shell/app-shell";

// A leitura da sessão em auth() é dinâmica por definição.
export const instant = false;

export default async function AppLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const session = await auth();

  if (!session?.user) {
    redirect("/login");
  }

  return (
    <AppShell
      user={{
        name: session.user.name ?? "Equipe",
        email: session.user.email ?? "",
      }}
    >
      {children}
    </AppShell>
  );
}
