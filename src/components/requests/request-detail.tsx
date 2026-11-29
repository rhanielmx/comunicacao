import type { Prisma } from "@prisma/client";
import Link from "next/link";

import { FileUpload } from "@/components/files/file-upload";
import { TemplateSuggestions } from "@/components/templates/template-suggestions";
import { ReadOnlyBanner } from "@/components/ui/state-screen";
import { formatDate, formatDateTime } from "@/lib/dates";
import {
  activityActionLabels,
  materialTypeLabels,
  originChannelLabels,
  userFunctionLabels,
} from "@/lib/labels";
import type { FileView } from "@/lib/schemas/files";
import type {
  getRequest,
  RequestChange,
  RequestFormOptions,
} from "@/lib/services/requests";
import type { TemplateSuggestion } from "@/lib/services/templates";

import { OverdueBadge, PriorityBadge, StatusBadge } from "./request-badges";
import { RequestForm, type RequestFormValues } from "./request-form";

type RequestWithHistory = NonNullable<Awaited<ReturnType<typeof getRequest>>>;

type RequestDetailProps = {
  request: RequestWithHistory;
  options: RequestFormOptions;
  values: RequestFormValues;
  canMutate: boolean;
  overdue: boolean;
  openEdit?: boolean;
  templateSuggestions: TemplateSuggestion[];
};

function changesFromMetadata(metadata: Prisma.JsonValue | null): RequestChange[] {
  if (!metadata || typeof metadata !== "object" || Array.isArray(metadata)) {
    return [];
  }
  const raw = (metadata as Record<string, unknown>).changes;
  if (!Array.isArray(raw)) return [];

  return raw.flatMap((item): RequestChange[] => {
    if (!item || typeof item !== "object" || Array.isArray(item)) return [];
    const change = item as Record<string, unknown>;
    if (
      typeof change.field !== "string" ||
      typeof change.label !== "string"
    ) {
      return [];
    }
    return [
      {
        field: change.field,
        label: change.label,
        from: typeof change.from === "string" ? change.from : null,
        to: typeof change.to === "string" ? change.to : null,
      },
    ];
  });
}

function DetailItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-caption font-semibold uppercase tracking-caption text-text-muted">
        {label}
      </dt>
      <dd className="mt-1 break-words text-small text-text">{value}</dd>
    </div>
  );
}

export function RequestDetail({
  request,
  options,
  values,
  canMutate,
  overdue,
  openEdit = false,
  templateSuggestions,
}: RequestDetailProps) {
  const functions = request.assignee?.functions
    .map((fn) => userFunctionLabels[fn])
    .join(", ");
  const files: FileView[] = request.files.map((file) => ({
    ...file,
    createdAt: formatDateTime(file.createdAt),
  }));

  return (
    <div className="flex flex-col gap-6">
      {canMutate ? null : (
        <ReadOnlyBanner>
          Somente leitura — você pode consultar esta solicitação, mas não
          alterar status, responsável ou prazo.
        </ReadOnlyBanner>
      )}
      <header className="flex flex-col gap-3">
        <Link
          href="/solicitacoes"
          className="w-fit text-small font-semibold text-focus hover:underline"
        >
          ← Todas as solicitações
        </Link>
        <div className="flex flex-col gap-2">
          <p className="text-caption font-semibold uppercase tracking-caption text-text-muted">
            {request.code}
          </p>
          <h1 className="font-display text-headline font-bold tracking-headline text-primary">
            {request.title}
          </h1>
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={request.status} />
            <PriorityBadge priority={request.priority} />
            {overdue ? <OverdueBadge /> : null}
          </div>
        </div>
      </header>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex min-w-0 flex-col gap-6">
          <section className="rounded-md border border-divider bg-surface p-5">
            <h2 className="font-display text-title font-semibold tracking-title text-primary">
              Detalhes
            </h2>
            <p className="mt-3 whitespace-pre-wrap text-body text-text">
              {request.description || "Sem descrição."}
            </p>
            <dl className="mt-6 grid grid-cols-1 gap-5 border-t border-divider pt-5 sm:grid-cols-2">
              <DetailItem label="Solicitante" value={request.requesterName} />
              <DetailItem
                label="Contato"
                value={request.requesterContact || "Não informado"}
              />
              <DetailItem
                label="Canal de origem"
                value={originChannelLabels[request.originChannel]}
              />
              <DetailItem
                label="Tipo de material"
                value={materialTypeLabels[request.materialType]}
              />
              <DetailItem
                label="Ministério"
                value={request.ministry?.name || "Não informado"}
              />
              <DetailItem
                label="Evento"
                value={
                  request.event
                    ? `${request.event.title} · ${formatDate(request.event.date)}`
                    : "Não informado"
                }
              />
              <DetailItem
                label="Prazo"
                value={
                  request.dueDate ? formatDate(request.dueDate) : "Sem prazo"
                }
              />
              <DetailItem
                label="Responsável"
                value={
                  request.assignee
                    ? `${request.assignee.name}${functions ? ` · ${functions}` : ""}`
                    : "Sem responsável"
                }
              />
            </dl>
            <div className="mt-6 border-t border-divider pt-5">
              <h3 className="text-caption font-semibold uppercase tracking-caption text-text-muted">
                Observações internas
              </h3>
              <p className="mt-2 whitespace-pre-wrap text-body text-text">
                {request.notes || "Nenhuma observação registrada."}
              </p>
            </div>
          </section>

          <FileUpload
            requestId={request.id}
            files={files}
            canMutate={canMutate}
          />

          <section className="rounded-md border border-divider bg-surface p-5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-title font-semibold tracking-title text-primary">
                Histórico
              </h2>
              <span className="text-caption text-text-muted">
                {request.activities.length}{" "}
                {request.activities.length === 1 ? "registro" : "registros"}
              </span>
            </div>
            {request.activities.length === 0 ? (
              <p className="mt-3 text-small text-text-muted">
                Nenhuma alteração registrada.
              </p>
            ) : (
              <ol className="mt-4 flex flex-col">
                {request.activities.map((activity) => {
                  const changes = changesFromMetadata(activity.metadata);
                  return (
                    <li
                      key={activity.id}
                      className="flex gap-3 border-t border-divider py-3 first:border-t-0 first:pt-0 last:pb-0"
                    >
                      <span
                        aria-hidden="true"
                        className="mt-2 h-1.5 w-1.5 shrink-0 rounded-sm bg-focus"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-small text-text">
                          <span className="font-semibold text-primary">
                            {activity.actor?.name ?? "Sistema"}
                          </span>{" "}
                          {activityActionLabels[activity.action]}
                        </p>
                        {changes.length ? (
                          <ul className="mt-1 flex flex-col gap-0.5">
                            {changes.map((change, changeIndex) => (
                              <li
                                key={`${change.field}-${changeIndex}`}
                                className="text-caption text-text-muted"
                              >
                                {change.label}: {change.from || "—"} →{" "}
                                {change.to || "—"}
                              </li>
                            ))}
                          </ul>
                        ) : null}
                      </div>
                      <time
                        dateTime={activity.createdAt.toISOString()}
                        className="shrink-0 text-caption text-text-muted"
                      >
                        {formatDateTime(activity.createdAt)}
                      </time>
                    </li>
                  );
                })}
              </ol>
            )}
          </section>
        </div>

        <aside className="flex min-w-0 flex-col gap-4">
          <section className="rounded-md border border-divider bg-surface p-5">
            <h2 className="font-display text-title font-semibold tracking-title text-primary">
              Status atual
            </h2>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <StatusBadge status={request.status} />
              <PriorityBadge priority={request.priority} />
            </div>
            <dl className="mt-5 flex flex-col gap-3 border-t border-divider pt-5">
              <DetailItem
                label="Prazo"
                value={
                  request.dueDate ? formatDate(request.dueDate) : "Sem prazo"
                }
              />
              <DetailItem
                label="Responsável"
                value={request.assignee?.name ?? "Sem responsável"}
              />
              <DetailItem label="Código" value={request.code} />
              <DetailItem
                label="Arquivos"
                value={`${request._count.files} ${
                  request._count.files === 1 ? "arquivo" : "arquivos"
                }`}
              />
              <DetailItem
                label="Criado por"
                value={request.createdBy?.name ?? "Sistema"}
              />
            </dl>
          </section>

          <TemplateSuggestions
            suggestions={templateSuggestions}
            materialType={request.materialType}
          />

          {canMutate ? (
            <details
              open={openEdit}
              className="rounded-md border border-divider bg-surface"
            >
              <summary className="flex min-h-11 cursor-pointer list-none items-center px-4 text-small font-semibold text-primary hover:bg-tint-hover-soft">
                Editar solicitação
              </summary>
              <div className="border-t border-divider p-4">
                <RequestForm
                  mode="edit"
                  options={options}
                  values={values}
                />
              </div>
            </details>
          ) : (
            <p className="text-small text-text-muted">
              Para alterar, peça a um Editor ou Administrador.
            </p>
          )}
        </aside>
      </div>
    </div>
  );
}
