"use client";

import { useActionState } from "react";

import {
  createEventAction,
  updateEventAction,
  type EventActionState,
} from "@/app/actions/events";
import { Button } from "@/components/ui/button";
import type { EventFormOptions } from "@/lib/services/events";

export type EventFormValues = {
  id?: string;
  title: string;
  date: string;
  time: string;
  location: string;
  ministryId: string;
  coordination: string;
  description: string;
};

type EventFormProps = {
  mode: "create" | "edit";
  options: EventFormOptions;
  values?: EventFormValues;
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
  type = "text",
  required = false,
  textarea = false,
}: {
  label: string;
  name: string;
  defaultText?: string;
  placeholder?: string;
  type?: string;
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
          type={type}
          defaultValue={defaultText}
          placeholder={placeholder}
          autoComplete="off"
          className={inputClassName}
        />
      )}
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

export function EventForm({ mode, options, values }: EventFormProps) {
  const [createState, createAction, createPending] = useActionState<
    EventActionState,
    FormData
  >(createEventAction, null);
  const [updateState, updateAction, updatePending] = useActionState<
    EventActionState,
    FormData
  >(updateEventAction, null);

  const editing = mode === "edit";
  const state = editing ? updateState : createState;
  const formAction = editing ? updateAction : createAction;
  const isPending = editing ? updatePending : createPending;

  return (
    <form
      key={editing ? JSON.stringify(values) : "create"}
      action={formAction}
      className="flex flex-col gap-5"
      noValidate
    >
      {editing && values?.id ? (
        <input type="hidden" name="id" value={values.id} />
      ) : null}

      <Section title="Identificação">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field
            label="Título"
            name="title"
            defaultText={values?.title}
            placeholder="Ex.: Culto de domingo"
            required
          />
          <div className="min-w-0">
            <label htmlFor="ministryId" className={labelClassName}>
              Ministério
            </label>
            <select
              id="ministryId"
              name="ministryId"
              defaultValue={values?.ministryId ?? ""}
              className={`${inputClassName} cursor-pointer`}
            >
              <option value="">Sem ministério</option>
              {options.ministries.map((ministry) => (
                <option key={ministry.id} value={ministry.id}>
                  {ministry.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </Section>

      <Section title="Data, horário e local">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Field
            label="Data"
            name="date"
            type="date"
            defaultText={values?.date}
            required
          />
          <Field label="Horário" name="time" type="time" defaultText={values?.time} />
          <Field
            label="Local"
            name="location"
            defaultText={values?.location}
            placeholder="Ex.: Santuário"
          />
        </div>
        <p className="text-small text-text-muted">
          A data é a fonte canônica do evento; o horário usa America/Fortaleza.
        </p>
      </Section>

      <Section
        title="Coordenação e descrição"
        hint="Coordenação externa fica em texto livre; responsáveis de produção vêm dos pedidos."
      >
        <div className="grid grid-cols-1 gap-4">
          <Field
            label="Coordenação"
            name="coordination"
            defaultText={values?.coordination}
            placeholder="Nome ou contato do responsável pela programação"
          />
          <Field
            label="Descrição"
            name="description"
            defaultText={values?.description}
            placeholder="O que acontece no evento?"
            textarea
          />
        </div>
      </Section>

      {state?.error ? (
        <p
          role="alert"
          className="rounded-sm bg-danger-bg p-3 text-small text-danger-text"
        >
          {state.error}
        </p>
      ) : null}
      {state?.success ? (
        <p
          role="status"
          className="rounded-sm bg-success-bg p-3 text-small text-success-text"
        >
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
          {editing ? "Salvar alterações" : "Criar evento"}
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
