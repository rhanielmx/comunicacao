import { Inbox, Lock } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";

import { auth } from "@/auth";
import { RequestForm } from "@/components/requests/request-form";
import { Button } from "@/components/ui/button";
import { StateScreen } from "@/components/ui/state-screen";
import { canMutateRequests } from "@/lib/services/permissions";
import {
  hasRequestFormOptions,
  listRequestFormOptions,
} from "@/lib/services/requests";

export const instant = false;

type SearchParams = Record<string, string | string[] | undefined>;

export default async function NewRequestPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  await connection();

  const session = await auth();
  if (!session?.user) redirect("/login");

  if (!canMutateRequests(session.user.role)) {
    return (
      <StateScreen
        icon={Lock}
        tone="warn"
        title="Você não pode criar solicitações"
        description="Seu acesso é somente leitura. Peça à administração a permissão Editor ou Administrador para registrar pedidos."
        primary={
          <Button asChild>
            <Link href="/solicitacoes">Voltar para solicitações</Link>
          </Button>
        }
        secondary={{ href: "/dashboard", label: "Voltar ao dashboard" }}
      />
    );
  }

  const options = await listRequestFormOptions();
  const params = await searchParams;
  const continued = (
    Array.isArray(params.continuar) ? params.continuar[0] : params.continuar
  ) === "1";

  if (!hasRequestFormOptions(options) && !continued) {
    return (
      <StateScreen
        icon={Inbox}
        tone="empty"
        title="Ainda não há opções de produção"
        description="Ministérios, eventos e responsáveis não foram cadastrados. Você pode criar a solicitação mesmo assim; esses campos ficarão em branco."
        primary={
          <Button asChild>
            <Link href="/solicitacoes/nova?continuar=1">
              Continuar mesmo assim
            </Link>
          </Button>
        }
        secondary={{ href: "/solicitacoes", label: "Voltar para solicitações" }}
      />
    );
  }

  return (
    <div className="flex max-w-[var(--app-layout-content-max)] flex-col gap-6">
      <header className="flex flex-col gap-2">
        <Link
          href="/solicitacoes"
          className="w-fit text-small font-semibold text-focus hover:underline"
        >
          ← Todas as solicitações
        </Link>
        <p className="text-caption font-semibold uppercase tracking-caption text-text-muted">
          Novo pedido
        </p>
        <h1 className="font-display text-headline font-bold tracking-headline text-primary">
          Nova solicitação
        </h1>
        <p className="text-small text-text-muted">
          Preencha o que souber agora. É possível complementar depois.
        </p>
      </header>

      <section className="rounded-md border border-divider bg-surface p-5 sm:p-6">
        <RequestForm mode="create" options={options} />
      </section>
    </div>
  );
}
