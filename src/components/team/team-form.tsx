"use client";

import { Role, UserFunction } from "@prisma/client";
import { useActionState } from "react";

import {
  createUserAction,
  updateUserAction,
  type UserActionState,
} from "@/app/actions/users";
import { Button } from "@/components/ui/button";
import { roleLabels, userFunctionLabels } from "@/lib/labels";

export type TeamFormValues = {
  id?: string;
  name: string;
  email: string;
  role: Role;
  functions: UserFunction[];
  active: boolean;
};

const inputClassName =
  "h-11 w-full min-w-0 rounded-md border border-border bg-surface px-3 text-body text-text placeholder:text-text-placeholder focus-visible:border-focus";
const labelClassName = "mb-1.5 block text-small font-medium text-text";

function Field({
  label,
  name,
  type = "text",
  defaultText,
  placeholder,
  required = false,
  autoComplete,
  hint,
}: {
  label: string;
  name: string;
  type?: string;
  defaultText?: string;
  placeholder?: string;
  required?: boolean;
  autoComplete?: string;
  hint?: string;
}) {
  return (
    <div className="min-w-0">
      <label htmlFor={name} className={labelClassName}>
        {label}
        {required ? <span className="text-danger"> *</span> : null}
      </label>
      <input
        id={name}
        name={name}
        type={type}
        defaultValue={defaultText}
        placeholder={placeholder}
        autoComplete={autoComplete}
        aria-describedby={hint ? `${name}-hint` : undefined}
        className={inputClassName}
      />
      {hint ? (
        <p id={`${name}-hint`} className="mt-1 text-caption text-text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="flex flex-col gap-4 border-t border-divider pt-5">
      <h2 className="text-caption font-semibold uppercase tracking-caption text-text-muted">
        {title}
      </h2>
      {children}
    </section>
  );
}

export function TeamForm({
  mode,
  values,
}: {
  mode: "create" | "edit";
  values?: TeamFormValues;
}) {
  const [createState, createAction, createPending] = useActionState<
    UserActionState,
    FormData
  >(createUserAction, null);
  const [updateState, updateAction, updatePending] = useActionState<
    UserActionState,
    FormData
  >(updateUserAction, null);

  const editing = mode === "edit";
  const state = editing ? updateState : createState;
  const formAction = editing ? updateAction : createAction;
  const isPending = editing ? updatePending : createPending;

  return (
    <form
      key={editing ? values?.id : "create"}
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
            label="Nome"
            name="name"
            defaultText={values?.name}
            placeholder="Nome completo"
            required
          />
          <Field
            label="E-mail"
            name="email"
            type="email"
            defaultText={values?.email}
            placeholder="nome@igreja.com"
            autoComplete="email"
            required
          />
        </div>
      </Section>

      <Section title="Acesso">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="min-w-0">
            <label htmlFor="role" className={labelClassName}>
              Papel
            </label>
            <select
              id="role"
              name="role"
              defaultValue={values?.role ?? Role.VIEWER}
              className={`${inputClassName} cursor-pointer`}
            >
              {Object.values(Role).map((role) => (
                <option key={role} value={role}>
                  {roleLabels[role]}
                </option>
              ))}
            </select>
            <p className="mt-1 text-caption text-text-muted">
              Papel define o acesso no sistema.
            </p>
          </div>
          <div className="min-w-0">
            <label htmlFor="active" className={labelClassName}>
              Situação
            </label>
            <select
              id="active"
              name="active"
              defaultValue={values ? String(values.active) : "true"}
              className={`${inputClassName} cursor-pointer`}
            >
              <option value="true">Ativo</option>
              <option value="false">Inativo</option>
            </select>
            <p className="mt-1 text-caption text-text-muted">
              Pessoa inativa não consegue entrar.
            </p>
          </div>
        </div>
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1.5 text-small font-medium text-text">
            Funções na equipe
          </legend>
          <div className="grid grid-cols-1 gap-1 sm:grid-cols-2">
            {Object.values(UserFunction).map((fn) => (
              <label
                key={fn}
                className="flex min-h-11 items-center gap-2 text-small text-text"
              >
                <input
                  type="checkbox"
                  name="functions"
                  value={fn}
                  defaultChecked={values?.functions.includes(fn) ?? false}
                  className="size-4 shrink-0 accent-[var(--app-color-focus)]"
                />
                {userFunctionLabels[fn]}
              </label>
            ))}
          </div>
          <p className="text-caption text-text-muted">
            Função descreve a atuação; não altera permissões.
          </p>
        </fieldset>
      </Section>

      <Section title="Senha temporária">
        <Field
          label={editing ? "Nova senha temporária" : "Senha temporária"}
          name="temporaryPassword"
          type="password"
          placeholder={editing ? "Deixe em branco para manter" : "Mínimo de 10 caracteres"}
          autoComplete="new-password"
          required={!editing}
          hint={
            editing
              ? "Deixe em branco para não alterar a senha. Se preenchida, a pessoa será obrigada a trocá-la."
              : "A pessoa será obrigada a trocar essa senha no primeiro acesso."
          }
        />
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
          {editing ? "Salvar alterações" : "Cadastrar pessoa"}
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
