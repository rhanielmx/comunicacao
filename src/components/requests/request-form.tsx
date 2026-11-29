"use client";

import {
  MaterialType,
  OriginChannel,
  Priority,
  RequestStatus,
  UserFunction,
} from "@prisma/client";
import { useActionState } from "react";

import {
  createRequestAction,
  updateRequestAction,
  type RequestActionState,
} from "@/app/actions/requests";
import { Button } from "@/components/ui/button";
import {
  materialTypeLabels,
  originChannelLabels,
  priorityLabels,
  requestStatusLabels,
  userFunctionLabels,
} from "@/lib/labels";
import type { RequestFormOptions } from "@/lib/services/requests";

export type RequestFormValues = {
  id?: string;
  title: string;
  description: string;
  requesterName: string;
  requesterContact: string;
  originChannel: string;
  ministryId: string;
  eventId: string;
  materialType: string;
  priority: string;
  dueDate: string;
  notes: string;
  assigneeId: string;
  status: string;
};

type RequestFormProps = {
  mode: "create" | "edit";
  options: RequestFormOptions;
  values?: RequestFormValues;
};

const inputClassName =
  "h-11 w-full min-w-0 rounded-md border border-border bg-surface px-3 text-body text-text placeholder:text-text-placeholder focus-visible:border-focus";
const textareaClassName =
  "min-h-24 w-full min-w-0 rounded-md border border-border bg-surface px-3 py-2 text-body text-text placeholder:text-text-placeholder focus-visible:border-focus";
const labelClassName = "mb-1.5 block text-small font-medium text-text";

function Field({
  label,
  name,
  defaultText,
  placeholder,
  required = false,
  textarea = false,
}: {
  label: string;
  name: string;
  defaultText?: string;
  placeholder?: string;
  required?: boolean;
  textarea?: boolean;
}) {
  return (
    <div className="min-w-0">
      <label htmlFor={name} className={labelClassName}>
        {label}
        {required ? <span className="text-danger"> *</span> : null}
      </label>
      {textarea ? (
        <textarea
          id={name}
          name={name}
          defaultValue={defaultText}
          placeholder={placeholder}
          className={textareaClassName}
        />
      ) : (
        <input
          id={name}
          name={name}
          type="text"
          defaultValue={defaultText}
          placeholder={placeholder}
          autoComplete="off"
          className={inputClassName}
        />
      )}
    </div>
  );
}

function Select({
  label,
  name,
  defaultValue = "",
  placeholder,
  options,
}: {
  label: string;
  name: string;
  defaultValue?: string;
  placeholder: string;
  options: { value: string; label: string }[];
}) {
  return (
    <div className="min-w-0">
      <label htmlFor={name} className={labelClassName}>
        {label}
      </label>
      <select
        id={name}
        name={name}
        defaultValue={defaultValue}
        className={`${inputClassName} cursor-pointer`}
      >
        <option value="">{placeholder}</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}

function Section({
  title,
  hint,
  children,
}: {
  title: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="flex flex-col gap-4 border-t border-divider pt-5">
      <h2 className="text-caption font-semibold uppercase tracking-caption text-text-muted">
        {title}
      </h2>
      {hint ? <p className="text-small text-text-muted">{hint}</p> : null}
      {children}
    </section>
  );
}

export function RequestForm({ mode, options, values }: RequestFormProps) {
  const [createState, createAction, createPending] = useActionState<
    RequestActionState,
    FormData
  >(createRequestAction, null);
  const [updateState, updateAction, updatePending] = useActionState<
    RequestActionState,
    FormData
  >(updateRequestAction, null);

  const editing = mode === "edit";
  const state = editing ? updateState : createState;
  const formAction = editing ? updateAction : createAction;
  const isPending = editing ? updatePending : createPending;

  return (
    // Values are uncontrolled defaults; remount the form when the saved record
    // changes so the fields show fresh data without losing the action state.
    <form
      key={editing ? JSON.stringify(values) : "create"}
      action={formAction}
      className="flex flex-col gap-5"
      noValidate
    >
      {editing && values?.id ? (
        <input type="hidden" name="id" value={values.id} />
      ) : null}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field
          label="Título"
          name="title"
          defaultText={values?.title}
          placeholder="Ex.: Arte para o culto de domingo"
          required
        />
        <Select
          label="Canal de origem"
          name="originChannel"
          defaultValue={values?.originChannel}
          placeholder="Não informado"
          options={Object.values(OriginChannel).map((value) => ({
            value,
            label: originChannelLabels[value],
          }))}
        />
        <Field
          label="Solicitante"
          name="requesterName"
          defaultText={values?.requesterName}
          placeholder="Nome de quem pediu"
        />
        <Field
          label="Contato"
          name="requesterContact"
          defaultText={values?.requesterContact}
          placeholder="Telefone ou e-mail"
        />
      </div>

      <Section title="Evento e ministério">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Select
            label="Ministério"
            name="ministryId"
            defaultValue={values?.ministryId}
            placeholder="Sem ministério"
            options={options.ministries.map((ministry) => ({
              value: ministry.id,
              label: ministry.name,
            }))}
          />
          <Select
            label="Evento"
            name="eventId"
            defaultValue={values?.eventId}
            placeholder="Sem evento"
            options={options.events.map((event) => ({
              value: event.id,
              label: `${event.title} · ${new Intl.DateTimeFormat("pt-BR", {
                timeZone: "UTC",
                day: "2-digit",
                month: "2-digit",
                year: "numeric",
              }).format(event.date)}`,
            }))}
          />
        </div>
      </Section>

      <Section title="Produção">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Select
            label="Tipo de material"
            name="materialType"
            defaultValue={values?.materialType}
            placeholder="A definir"
            options={Object.values(MaterialType).map((value) => ({
              value,
              label: materialTypeLabels[value],
            }))}
          />
          <Select
            label="Prioridade"
            name="priority"
            defaultValue={values?.priority}
            placeholder="Média"
            options={Object.values(Priority).map((value) => ({
              value,
              label: priorityLabels[value],
            }))}
          />
          <Select
            label="Responsável"
            name="assigneeId"
            defaultValue={values?.assigneeId}
            placeholder="Sem responsável"
            options={options.users.map((user) => ({
              value: user.id,
              label: `${user.name}${
                user.functions.length
                  ? ` · ${user.functions
                      .map((fn: UserFunction) => userFunctionLabels[fn])
                      .join(", ")}`
                  : ""
              }`,
            }))}
          />
          {editing ? (
            <Select
              label="Status"
              name="status"
              defaultValue={values?.status}
              placeholder="Manter atual"
              options={Object.values(RequestStatus).map((value) => ({
                value,
                label: requestStatusLabels[value],
              }))}
            />
          ) : (
            <div className="min-w-0">
              <p className={labelClassName}>Status</p>
              <p className="flex h-11 items-center text-small text-text-muted">
                Recebido (inicial)
              </p>
            </div>
          )}
        </div>
        <Field
          label="Descrição"
          name="description"
          defaultText={values?.description}
          placeholder="O que precisa ser produzido?"
          textarea
        />
        <Field
          label="Observações internas"
          name="notes"
          defaultText={values?.notes}
          placeholder="Visível apenas para a equipe"
          textarea
        />
      </Section>

      <Section title="Prazos">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="min-w-0">
            <label htmlFor="dueDate" className={labelClassName}>
              Prazo
            </label>
            <input
              id="dueDate"
              name="dueDate"
              type="date"
              defaultValue={values?.dueDate}
              className={inputClassName}
            />
          </div>
        </div>
        <p className="text-small text-text-muted">
          O prazo é apenas a data; sem hora.
        </p>
      </Section>

      {state?.error ? (
        <p role="alert" className="rounded-sm bg-danger-bg p-3 text-small text-danger-text">
          {state.error}
        </p>
      ) : null}
      {state?.success ? (
        <p role="status" className="rounded-sm bg-success-bg p-3 text-small text-success-text">
          {state.success}
        </p>
      ) : null}

      <div className="flex flex-col gap-2">
        <Button
          type="submit"
          className="font-semibold"
          disabled={isPending}
          aria-busy={isPending}
        >
          {editing ? "Salvar alterações" : "Criar solicitação"}
        </Button>
        <div className="min-h-5" aria-live="polite">
          {isPending ? (
            <div className="flex flex-col gap-2">
              <div className="h-1 w-full overflow-hidden rounded-full bg-tint-hover-soft">
                <div className="h-full w-full animate-pulse rounded-full bg-focus" />
              </div>
              <p className="text-small font-semibold text-focus">Salvando…</p>
            </div>
          ) : null}
        </div>
      </div>
    </form>
  );
}
