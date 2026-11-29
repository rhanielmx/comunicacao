"use client";

import { MaterialType } from "@prisma/client";
import { useActionState } from "react";

import {
  createTemplateAction,
  updateTemplateAction,
  type TemplateActionState,
} from "@/app/actions/templates";
import { Button } from "@/components/ui/button";
import { materialTypeLabels } from "@/lib/labels";
import type { TemplateFormOptions } from "@/lib/services/templates";

export type TemplateFormValues = {
  id?: string;
  name: string;
  category: string;
  materialType: string;
  canvaUrl: string;
  notes: string;
  ministryId: string;
  active: string;
};

type TemplateFormProps = {
  mode: "create" | "edit";
  options: TemplateFormOptions;
  values?: TemplateFormValues;
};

const inputClassName =
  "h-11 w-full min-w-0 rounded-md border border-border bg-surface px-3 text-body text-text placeholder:text-text-placeholder focus-visible:border-focus";
const textareaClassName =
  "min-h-24 w-full min-w-0 rounded-md border border-border bg-surface px-3 py-2 text-body text-text placeholder:text-text-placeholder focus-visible:border-focus";
const labelClassName = "mb-1.5 block text-small font-medium text-text";

export function TemplateForm({ mode, options, values }: TemplateFormProps) {
  const [createState, createAction, createPending] = useActionState<
    TemplateActionState,
    FormData
  >(createTemplateAction, null);
  const [updateState, updateAction, updatePending] = useActionState<
    TemplateActionState,
    FormData
  >(updateTemplateAction, null);

  const editing = mode === "edit";
  const state = editing ? updateState : createState;
  const formAction = editing ? updateAction : createAction;
  const isPending = editing ? updatePending : createPending;
  const categoryOptions = [
    ...new Set([...(values?.category ? [values.category] : []), ...options.categories]),
  ].sort((a, b) => a.localeCompare(b, "pt-BR"));

  return (
    <form action={formAction} className="flex flex-col gap-5" noValidate>
      {editing && values?.id ? (
        <input type="hidden" name="id" value={values.id} />
      ) : null}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="min-w-0">
          <label htmlFor="name" className={labelClassName}>
            Nome <span className="text-danger">*</span>
          </label>
          <input
            id="name"
            name="name"
            type="text"
            defaultValue={values?.name}
            placeholder="Ex.: Arte para culto"
            autoComplete="off"
            className={inputClassName}
          />
        </div>
        <div className="min-w-0">
          <label htmlFor="category" className={labelClassName}>
            Categoria <span className="text-danger">*</span>
          </label>
          <input
            id="category"
            name="category"
            type="text"
            list="template-categories"
            defaultValue={values?.category}
            placeholder="Ex.: Culto"
            autoComplete="off"
            className={inputClassName}
          />
          <datalist id="template-categories">
            {categoryOptions.map((category) => (
              <option key={category} value={category} />
            ))}
          </datalist>
        </div>
        <div className="min-w-0">
          <label htmlFor="materialType" className={labelClassName}>
            Tipo de material
          </label>
          <select
            id="materialType"
            name="materialType"
            defaultValue={values?.materialType ?? MaterialType.OUTROS}
            className={`${inputClassName} cursor-pointer`}
          >
            {Object.values(MaterialType).map((value) => (
              <option key={value} value={value}>
                {materialTypeLabels[value]}
              </option>
            ))}
          </select>
        </div>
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

      <div className="min-w-0">
        <label htmlFor="canvaUrl" className={labelClassName}>
          Link do Canva <span className="text-danger">*</span>
        </label>
        <input
          id="canvaUrl"
          name="canvaUrl"
          type="url"
          defaultValue={values?.canvaUrl}
          placeholder="https://www.canva.com/design/..."
          autoComplete="off"
          className={inputClassName}
        />
        <p className="mt-1.5 text-small text-text-muted">
          O sistema apenas abre o link; a edição no Canva depende do dono do arquivo.
        </p>
      </div>

      <div className="min-w-0">
        <label htmlFor="notes" className={labelClassName}>
          O que costuma mudar
        </label>
        <textarea
          id="notes"
          name="notes"
          defaultValue={values?.notes}
          placeholder="Ex.: data, texto e pregador"
          className={textareaClassName}
        />
      </div>

      <div className="min-w-0">
        <label htmlFor="active" className={labelClassName}>
          Situação
        </label>
        <select
          id="active"
          name="active"
          defaultValue={values?.active ?? "true"}
          className={`${inputClassName} cursor-pointer`}
        >
          <option value="true">Ativo</option>
          <option value="false">Inativo</option>
        </select>
      </div>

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
          {editing ? "Salvar alterações" : "Cadastrar template"}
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
