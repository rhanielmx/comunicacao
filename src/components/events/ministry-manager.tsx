"use client";

import { useActionState } from "react";

import {
  createMinistryAction,
  deleteMinistryAction,
  updateMinistryAction,
  type MinistryActionState,
} from "@/app/actions/ministries";
import { Button } from "@/components/ui/button";
import type { listMinistries } from "@/lib/services/events";

type Ministry = Awaited<ReturnType<typeof listMinistries>>[number];

const inputClassName =
  "h-11 w-full min-w-0 rounded-md border border-border bg-surface px-3 text-body text-text placeholder:text-text-placeholder focus-visible:border-focus";
const labelClassName = "mb-1.5 block text-small font-medium text-text";

function ActionMessage({ state }: { state: MinistryActionState }) {
  if (!state?.error && !state?.success) return null;
  return (
    <p
      role={state.error ? "alert" : "status"}
      className={
        state.error
          ? "text-small text-danger-text"
          : "text-small text-success-text"
      }
    >
      {state.error ?? state.success}
    </p>
  );
}

function MinistryRow({ ministry }: { ministry: Ministry }) {
  const [updateState, updateAction, updatePending] = useActionState<
    MinistryActionState,
    FormData
  >(updateMinistryAction, null);
  const [deleteState, deleteAction, deletePending] = useActionState<
    MinistryActionState,
    FormData
  >(deleteMinistryAction, null);

  return (
    <li className="flex flex-col gap-3 rounded-md border border-divider bg-surface p-4">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <p className="truncate text-small font-semibold text-text">
            {ministry.name}
          </p>
          <p className="truncate text-caption text-text-muted">
            {ministry.slug} · {ministry._count.events} eventos ·{" "}
            {ministry._count.requests} pedidos
            {ministry.active ? "" : " · Inativo"}
          </p>
        </div>
        <span className="text-caption font-semibold uppercase tracking-caption text-text-muted">
          {ministry.active ? "Ativo" : "Inativo"}
        </span>
      </div>

      <details className="border-t border-divider pt-3">
        <summary className="flex min-h-11 cursor-pointer items-center text-small font-semibold text-focus">
          Editar
        </summary>
        <form action={updateAction} className="flex flex-col gap-3 pt-2">
          <input type="hidden" name="id" value={ministry.id} />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="min-w-0">
              <label htmlFor={`name-${ministry.id}`} className={labelClassName}>
                Nome
              </label>
              <input
                id={`name-${ministry.id}`}
                name="name"
                defaultValue={ministry.name}
                className={inputClassName}
              />
            </div>
            <div className="min-w-0">
              <label htmlFor={`slug-${ministry.id}`} className={labelClassName}>
                Slug
              </label>
              <input
                id={`slug-${ministry.id}`}
                name="slug"
                defaultValue={ministry.slug}
                className={inputClassName}
              />
            </div>
            <div className="min-w-0">
              <label htmlFor={`active-${ministry.id}`} className={labelClassName}>
                Situação
              </label>
              <select
                id={`active-${ministry.id}`}
                name="active"
                defaultValue={ministry.active ? "true" : "false"}
                className={`${inputClassName} cursor-pointer`}
              >
                <option value="true">Ativo</option>
                <option value="false">Inativo</option>
              </select>
            </div>
          </div>
          <Button
            type="submit"
            variant="outline"
            disabled={updatePending}
            aria-busy={updatePending}
          >
            Salvar ministério
          </Button>
          <span aria-live="polite" className="min-h-5 text-small text-text-muted">
            {updatePending ? "Salvando…" : ""}
          </span>
          <ActionMessage state={updateState} />
        </form>
      </details>

      {ministry.active ? (
        <form action={deleteAction} className="border-t border-divider pt-3">
          <input type="hidden" name="id" value={ministry.id} />
          <Button
            type="submit"
            variant="ghost"
            disabled={deletePending}
            aria-busy={deletePending}
          >
            Desativar
          </Button>
          <ActionMessage state={deleteState} />
        </form>
      ) : null}
    </li>
  );
}

export function MinistryManager({ ministries }: { ministries: Ministry[] }) {
  const [createState, createAction, createPending] = useActionState<
    MinistryActionState,
    FormData
  >(createMinistryAction, null);

  return (
    <div className="flex flex-col gap-6">
      <section className="rounded-md border border-divider bg-surface p-5">
        <h2 className="font-display text-title font-semibold tracking-title text-primary">
          Novo ministério
        </h2>
        <p className="mt-2 text-small text-text-muted">
          Ministérios organizam eventos e pedidos. Eles não dão acesso ao sistema nem
          definem permissões.
        </p>
        <form action={createAction} className="mt-4 flex flex-col gap-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="min-w-0">
              <label htmlFor="name" className={labelClassName}>
                Nome
              </label>
              <input
                id="name"
                name="name"
                placeholder="Ex.: Ministério da Música"
                className={inputClassName}
              />
            </div>
            <div className="min-w-0">
              <label htmlFor="slug" className={labelClassName}>
                Slug
              </label>
              <input
                id="slug"
                name="slug"
                placeholder="Gerado a partir do nome"
                className={inputClassName}
              />
            </div>
          </div>
          <Button
            type="submit"
            className="font-semibold"
            disabled={createPending}
            aria-busy={createPending}
          >
            Criar ministério
          </Button>
          <span aria-live="polite" className="min-h-5 text-small text-text-muted">
            {createPending ? "Salvando…" : ""}
          </span>
          <ActionMessage state={createState} />
        </form>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="font-display text-title font-semibold tracking-title text-primary">
          Ministérios cadastrados
        </h2>
        <ul className="flex flex-col gap-2">
          {ministries.map((ministry) => (
            <MinistryRow key={ministry.id} ministry={ministry} />
          ))}
        </ul>
      </section>
    </div>
  );
}
