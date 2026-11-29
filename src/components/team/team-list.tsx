import { Inbox, UserPlus } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import {
  ReadOnlyBadge,
  ReadOnlyBanner,
  StateScreen,
} from "@/components/ui/state-screen";
import { userFunctionLabels } from "@/lib/labels";
import type { TeamMember } from "@/lib/services/users";

import {
  ActiveBadge,
  FunctionChip,
  PasswordPendingBadge,
  RoleBadge,
  WorkloadBadge,
} from "./team-badges";
import { TeamActiveToggle } from "./team-active-toggle";

type TeamListProps = {
  users: TeamMember[];
  canManage: boolean;
  overloadThreshold: number;
};

const headerClassName =
  "h-10 px-3 text-left text-caption font-semibold uppercase tracking-caption text-text-muted";
const cellClassName = "min-w-0 px-3 py-3 text-small text-text align-middle";
const editLinkClassName =
  "inline-flex min-h-11 items-center px-2 text-small font-semibold text-focus hover:underline";

function TeamFunctions({ values }: { values: TeamMember["functions"] }) {
  if (values.length === 0) {
    return <span className="text-text-muted">Sem função definida</span>;
  }
  return (
    <span className="flex flex-wrap gap-1">
      {values.map((value) => (
        <FunctionChip key={value} label={userFunctionLabels[value]} />
      ))}
    </span>
  );
}

function TeamActions({
  user,
  canManage,
}: {
  user: TeamMember;
  canManage: boolean;
}) {
  if (!canManage) return <span className="text-text-muted">—</span>;

  return (
    <span className="flex flex-wrap items-center gap-1">
      <Link href={`/equipe/${user.id}`} className={editLinkClassName}>
        Editar
      </Link>
      <TeamActiveToggle id={user.id} name={user.name} active={user.active} />
    </span>
  );
}

export function TeamList({ users, canManage, overloadThreshold }: TeamListProps) {
  return (
    <div className="flex flex-col gap-6">
      {canManage ? null : (
        <ReadOnlyBanner>
          Acesso somente leitura — você pode conferir a equipe, mas apenas a
          administração pode cadastrar pessoas, alterar papéis ou redefinir
          senhas.
        </ReadOnlyBanner>
      )}

      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-2">
          <p className="text-caption font-semibold uppercase tracking-caption text-text-muted">
            Pessoas e papéis
          </p>
          <h1 className="font-display text-headline font-bold tracking-headline text-primary">
            Equipe
          </h1>
          <p className="text-small text-text-muted">
            {users.length} {users.length === 1 ? "pessoa" : "pessoas"} na equipe
            de comunicação
          </p>
        </div>
        {canManage && users.length > 0 ? (
          <Button asChild>
            <Link href="/equipe/novo">
              <UserPlus size={16} strokeWidth={1.75} aria-hidden="true" />
              Novo usuário
            </Link>
          </Button>
        ) : null}
        {canManage ? null : <ReadOnlyBadge />}
      </header>

      {users.length === 0 ? (
        <StateScreen
          icon={Inbox}
          tone="empty"
          title="Nenhuma pessoa na equipe ainda"
          description="Cadastre a equipe de comunicação para distribuir funções e acompanhar a carga de pedidos de cada pessoa."
          primary={
            canManage ? (
              <Button asChild>
                <Link href="/equipe/novo">Cadastrar primeira pessoa</Link>
              </Button>
            ) : undefined
          }
          secondary={{ href: "/dashboard", label: "Voltar ao dashboard" }}
        />
      ) : (
        <>
          <div className="hidden overflow-hidden rounded-md border border-divider bg-surface lg:block">
            <table className="w-full table-fixed border-collapse">
              <colgroup>
                <col className="w-[26%]" />
                <col className="w-[12%]" />
                <col className="w-[20%]" />
                <col className="w-[12%]" />
                <col className="w-[16%]" />
                <col className="w-[14%]" />
              </colgroup>
              <thead className="border-b border-divider">
                <tr>
                  <th scope="col" className={headerClassName}>
                    Nome e e-mail
                  </th>
                  <th scope="col" className={headerClassName}>
                    Papel
                  </th>
                  <th scope="col" className={headerClassName}>
                    Funções
                  </th>
                  <th scope="col" className={headerClassName}>
                    Situação
                  </th>
                  <th scope="col" className={headerClassName}>
                    Carga de trabalho
                  </th>
                  <th scope="col" className={headerClassName}>
                    Ações
                  </th>
                </tr>
              </thead>
              <tbody>
                {users.map((user) => (
                  <tr
                    key={user.id}
                    className="border-b border-divider last:border-b-0"
                  >
                    <td className={cellClassName}>
                      <div className="flex min-w-0 flex-col gap-1">
                        <Link
                          href={`/equipe/${user.id}`}
                          className="truncate font-semibold text-primary hover:underline"
                        >
                          {user.name}
                        </Link>
                        <span className="truncate text-caption text-text-muted">
                          {user.email}
                        </span>
                        {user.mustChangePassword ? (
                          <PasswordPendingBadge />
                        ) : null}
                      </div>
                    </td>
                    <td className={cellClassName}>
                      <RoleBadge role={user.role} />
                    </td>
                    <td className={cellClassName}>
                      <TeamFunctions values={user.functions} />
                    </td>
                    <td className={cellClassName}>
                      <ActiveBadge active={user.active} />
                    </td>
                    <td className={cellClassName}>
                      <WorkloadBadge
                        count={user.activeRequestCount}
                        overloaded={user.overloaded}
                      />
                    </td>
                    <td className={cellClassName}>
                      <TeamActions user={user} canManage={canManage} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <ul className="flex flex-col gap-2 lg:hidden">
            {users.map((user) => (
              <li
                key={user.id}
                className="flex flex-col gap-3 rounded-md border border-divider bg-surface p-4"
              >
                <div className="flex min-w-0 flex-col gap-1">
                  <Link
                    href={`/equipe/${user.id}`}
                    className="truncate text-small font-semibold text-primary hover:underline"
                  >
                    {user.name}
                  </Link>
                  <span className="truncate text-caption text-text-muted">
                    {user.email}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <RoleBadge role={user.role} />
                  <ActiveBadge active={user.active} />
                  {user.mustChangePassword ? <PasswordPendingBadge /> : null}
                </div>
                <div className="min-w-0">
                  <p className="text-caption uppercase tracking-caption text-text-muted">
                    Funções
                  </p>
                  <div className="mt-1">
                    <TeamFunctions values={user.functions} />
                  </div>
                </div>
                <div className="min-w-0">
                  <p className="mb-1 text-caption uppercase tracking-caption text-text-muted">
                    Carga de trabalho
                  </p>
                  <WorkloadBadge
                    count={user.activeRequestCount}
                    overloaded={user.overloaded}
                  />
                </div>
                <div className="border-t border-divider pt-2">
                  <TeamActions user={user} canManage={canManage} />
                </div>
              </li>
            ))}
          </ul>

          <p className="text-caption text-text-muted">
            Carga de trabalho conta pedidos com status não final. Sobrecarga a
            partir de {overloadThreshold} pedidos ativos.
          </p>
        </>
      )}
    </div>
  );
}
