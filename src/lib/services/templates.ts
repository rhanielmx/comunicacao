import { ActivityAction, MaterialType, Prisma, Role } from "@prisma/client";

import { prisma } from "@/lib/db";
import { materialTypeLabels } from "@/lib/labels";
import {
  createTemplateSchema,
  listTemplatesSchema,
  setTemplateActiveSchema,
  updateTemplateSchema,
  type CreateTemplateInput,
  type ListTemplatesFilters,
  type SetTemplateActiveInput,
  type UpdateTemplateInput,
} from "@/lib/schemas/templates";

export class TemplateForbiddenError extends Error {
  constructor() {
    super("Você não tem permissão para alterar templates.");
    this.name = "TemplateForbiddenError";
  }
}

export class TemplateNotFoundError extends Error {
  constructor() {
    super("Template não encontrado.");
    this.name = "TemplateNotFoundError";
  }
}

export class TemplateMinistryNotFoundError extends Error {
  constructor() {
    super("Ministério não encontrado.");
    this.name = "TemplateMinistryNotFoundError";
  }
}

export type MutationActor = {
  id: string;
  role: Role;
};

export function canMutateTemplates(role: Role): boolean {
  return role === "ADMIN" || role === "EDITOR";
}

function assertTemplateRole(actor: MutationActor) {
  if (!canMutateTemplates(actor.role)) throw new TemplateForbiddenError();
}

const templateListInclude = {
  ministry: { select: { id: true, name: true } },
} satisfies Prisma.TemplateInclude;

export type TemplateListItem = Prisma.TemplateGetPayload<{
  include: typeof templateListInclude;
}>;

export async function listTemplates(
  filters: ListTemplatesFilters = {},
): Promise<TemplateListItem[]> {
  const parsed = listTemplatesSchema.parse(filters);
  const where: Prisma.TemplateWhereInput = {};

  if (parsed.search) {
    where.OR = [
      { name: { contains: parsed.search, mode: "insensitive" } },
      { category: { contains: parsed.search, mode: "insensitive" } },
      { notes: { contains: parsed.search, mode: "insensitive" } },
    ];
  }
  if (parsed.category) where.category = parsed.category;
  if (parsed.materialType) where.materialType = parsed.materialType;
  if (parsed.ministryId) where.ministryId = parsed.ministryId;

  return prisma.template.findMany({
    where,
    include: templateListInclude,
    orderBy: [{ active: "desc" }, { name: "asc" }],
  });
}

export async function getTemplate(id: string) {
  return prisma.template.findUnique({
    where: { id },
    include: templateListInclude,
  });
}

export async function listTemplateFormOptions() {
  const [ministries, categoryRows] = await Promise.all([
    prisma.ministry.findMany({
      where: { active: true },
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
    prisma.template.findMany({
      distinct: ["category"],
      orderBy: { category: "asc" },
      select: { category: true },
    }),
  ]);

  return {
    ministries,
    categories: categoryRows.map((row) => row.category),
  };
}

export type TemplateFormOptions = Awaited<
  ReturnType<typeof listTemplateFormOptions>
>;

type TemplateChange = {
  field: string;
  label: string;
  from: string | null;
  to: string | null;
};

function compare(
  changes: TemplateChange[],
  field: string,
  label: string,
  from: string | null,
  to: string | null,
) {
  if (from !== to) changes.push({ field, label, from, to });
}

export async function createTemplate(
  input: CreateTemplateInput,
  actor: MutationActor,
) {
  assertTemplateRole(actor);
  const parsed = createTemplateSchema.parse(input);

  return prisma.$transaction(async (tx) => {
    if (parsed.ministryId) {
      const ministry = await tx.ministry.findUnique({
        where: { id: parsed.ministryId },
        select: { id: true },
      });
      if (!ministry) throw new TemplateMinistryNotFoundError();
    }

    const template = await tx.template.create({
      data: {
        name: parsed.name,
        category: parsed.category,
        materialType: parsed.materialType ?? MaterialType.OUTROS,
        canvaUrl: parsed.canvaUrl,
        notes: parsed.notes ?? null,
        ministryId: parsed.ministryId ?? null,
        active: parsed.active ?? true,
      },
    });

    await tx.activity.create({
      data: {
        action: ActivityAction.CREATE,
        entityType: "Template",
        entityId: template.id,
        actorId: actor.id,
        metadata: { name: template.name, category: template.category },
      },
    });

    return template;
  });
}

export async function updateTemplate(
  id: string,
  input: UpdateTemplateInput,
  actor: MutationActor,
) {
  assertTemplateRole(actor);
  const parsed = updateTemplateSchema.parse({ ...input, id });

  return prisma.$transaction(async (tx) => {
    const current = await tx.template.findUnique({ where: { id } });
    if (!current) throw new TemplateNotFoundError();

    const nextMinistryId =
      parsed.ministryId === undefined
        ? current.ministryId
        : parsed.ministryId;
    let ministryName: string | null = null;
    if (nextMinistryId) {
      const ministry = await tx.ministry.findUnique({
        where: { id: nextMinistryId },
        select: { name: true },
      });
      if (!ministry) throw new TemplateMinistryNotFoundError();
      ministryName = ministry.name;
    }
    const currentMinistryName = current.ministryId
      ? (
          await tx.ministry.findUnique({
            where: { id: current.ministryId },
            select: { name: true },
          })
        )?.name ?? null
      : null;

    const changes: TemplateChange[] = [];
    const data: Prisma.TemplateUncheckedUpdateInput = {};

    if (parsed.name !== undefined && parsed.name !== current.name) {
      data.name = parsed.name;
      compare(changes, "name", "Nome", current.name, parsed.name);
    }
    if (parsed.category !== undefined && parsed.category !== current.category) {
      data.category = parsed.category;
      compare(changes, "category", "Categoria", current.category, parsed.category);
    }
    if (
      parsed.materialType !== undefined &&
      parsed.materialType !== current.materialType
    ) {
      data.materialType = parsed.materialType;
      compare(
        changes,
        "materialType",
        "Tipo de material",
        materialTypeLabels[current.materialType],
        materialTypeLabels[parsed.materialType],
      );
    }
    if (parsed.canvaUrl !== undefined && parsed.canvaUrl !== current.canvaUrl) {
      data.canvaUrl = parsed.canvaUrl;
      compare(changes, "canvaUrl", "Link do Canva", current.canvaUrl, parsed.canvaUrl);
    }
    if (parsed.notes !== undefined && parsed.notes !== current.notes) {
      data.notes = parsed.notes;
      compare(changes, "notes", "Observação", current.notes, parsed.notes);
    }
    if (nextMinistryId !== current.ministryId) {
      data.ministryId = nextMinistryId;
      compare(changes, "ministryId", "Ministério", currentMinistryName, ministryName);
    }
    if (parsed.active !== undefined && parsed.active !== current.active) {
      data.active = parsed.active;
      compare(
        changes,
        "active",
        "Situação",
        current.active ? "Ativo" : "Inativo",
        parsed.active ? "Ativo" : "Inativo",
      );
    }

    if (Object.keys(data).length === 0) return current;

    const template = await tx.template.update({ where: { id }, data });
    await tx.activity.create({
      data: {
        action: ActivityAction.UPDATE,
        entityType: "Template",
        entityId: id,
        actorId: actor.id,
        metadata: { name: template.name, changes },
      },
    });
    return template;
  });
}

/** Desativação preserva o registro e o histórico, como em Ministry (D47/D55). */
export async function setTemplateActive(
  input: SetTemplateActiveInput,
  actor: MutationActor,
) {
  assertTemplateRole(actor);
  const parsed = setTemplateActiveSchema.parse(input);

  return prisma.$transaction(async (tx) => {
    const current = await tx.template.findUnique({
      where: { id: parsed.id },
      select: { name: true, active: true },
    });
    if (!current) throw new TemplateNotFoundError();
    if (current.active === parsed.active) return current;

    const template = await tx.template.update({
      where: { id: parsed.id },
      data: { active: parsed.active },
    });
    await tx.activity.create({
      data: {
        action: parsed.active ? ActivityAction.UPDATE : ActivityAction.DELETE,
        entityType: "Template",
        entityId: parsed.id,
        actorId: actor.id,
        metadata: {
          name: template.name,
          changes: [
            {
              field: "active",
              label: "Situação",
              from: parsed.active ? "Inativo" : "Ativo",
              to: parsed.active ? "Ativo" : "Inativo",
            },
          ],
        },
      },
    });
    return template;
  });
}

export type TemplateSuggestionSource = {
  id: string;
  name: string;
  category: string;
  canvaUrl: string;
  notes: string | null;
  materialType: MaterialType;
  active?: boolean;
};

export type TemplateSuggestion = {
  id: string;
  name: string;
  category: string;
  canvaUrl: string;
  notes: string | null;
  reason: string;
};

const STOP_WORDS = new Set([
  "arte",
  "com",
  "como",
  "da",
  "de",
  "do",
  "dos",
  "e",
  "em",
  "na",
  "no",
  "para",
  "por",
  "um",
  "uma",
  "sem",
]);

function tokenize(value: string): string[] {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .match(/[a-z0-9]+/g) ?? [];
}

/**
 * Sugestão determinística (D56): mesmo MaterialType primeiro, depois palavras
 * do título presentes em nome/categoria/nota; ordem estável por nome.
 */
export function suggestTemplatesForRequest(
  request: { title: string; materialType: MaterialType },
  templates: readonly TemplateSuggestionSource[],
): TemplateSuggestion[] {
  const titleWords = [
    ...new Set(
      tokenize(request.title).filter(
        (word) => word.length >= 3 && !STOP_WORDS.has(word),
      ),
    ),
  ];

  const ranked = templates
    .filter((template) => template.active !== false)
    .map((template) => {
      const haystack = new Set(
        tokenize(
          [template.name, template.category, template.notes ?? ""].join(" "),
        ),
      );
      const matches = titleWords.filter((word) => haystack.has(word));
      const sameType = template.materialType === request.materialType;
      if (!sameType && matches.length === 0) return null;

      const reason = sameType
        ? matches.length > 0
          ? `Tipo ${materialTypeLabels[request.materialType]} + “${matches[0]}” no título`
          : "Mesmo tipo de material"
        : `“${matches[0]}” no título`;

      return {
        template,
        score: (sameType ? 100 : 0) + matches.length,
        reason,
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null)
    .sort(
      (a, b) =>
        b.score - a.score ||
        a.template.name.localeCompare(b.template.name, "pt-BR") ||
        a.template.id.localeCompare(b.template.id),
    )
    .slice(0, 3);

  return ranked.map(({ template, reason }) => ({
    id: template.id,
    name: template.name,
    category: template.category,
    canvaUrl: template.canvaUrl,
    notes: template.notes,
    reason,
  }));
}

export async function listTemplateSuggestions(request: {
  title: string;
  materialType: MaterialType;
}): Promise<TemplateSuggestion[]> {
  const templates = await prisma.template.findMany({
    where: { active: true },
    select: {
      id: true,
      name: true,
      category: true,
      canvaUrl: true,
      notes: true,
      materialType: true,
      active: true,
    },
  });
  return suggestTemplatesForRequest(request, templates);
}
