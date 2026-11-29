import { MaterialType } from "@prisma/client";
import { describe, expect, it } from "vitest";

import {
  canMutateTemplates,
  suggestTemplatesForRequest,
  type TemplateSuggestionSource,
} from "./templates";

function makeTemplate(
  id: string,
  name: string,
  materialType: MaterialType,
  category = "Geral",
  notes: string | null = null,
): TemplateSuggestionSource {
  return {
    id,
    name,
    category,
    materialType,
    canvaUrl: `https://www.canva.com/design/${id}/view`,
    notes,
    active: true,
  };
}

describe("catálogo de templates", () => {
  it("só ADMIN e EDITOR alteram o catálogo", () => {
    expect(canMutateTemplates("ADMIN")).toBe(true);
    expect(canMutateTemplates("EDITOR")).toBe(true);
    expect(canMutateTemplates("VIEWER")).toBe(false);
  });

  it("coloca o mesmo tipo de material antes das correspondências por palavra", () => {
    const suggestions = suggestTemplatesForRequest(
      { title: "Arte do culto de domingo", materialType: MaterialType.ARTE },
      [
        makeTemplate("1", "Vídeo do culto", MaterialType.VIDEO, "Vídeo", "Culto"),
        makeTemplate("2", "Modelo genérico", MaterialType.ARTE),
        makeTemplate("3", "Arte do culto", MaterialType.ARTE, "Culto", "Domingo"),
        makeTemplate("4", "Boletim do culto", MaterialType.AVISO, "Culto"),
        makeTemplate("5", "Sem relação", MaterialType.OUTROS),
      ],
    );

    expect(suggestions.map((item) => item.name)).toEqual([
      "Arte do culto",
      "Modelo genérico",
      "Boletim do culto",
    ]);
    expect(suggestions[0].reason).toContain("Tipo Arte");
    expect(suggestions[0].reason).toContain("culto");
  });

  it("encontra palavras do título sem depender de acento", () => {
    const suggestions = suggestTemplatesForRequest(
      { title: "Estudo bíblico do domingo", materialType: MaterialType.OUTROS },
      [makeTemplate("1", "Estudo biblico", MaterialType.ARTE, "Estudo")],
    );

    expect(suggestions).toHaveLength(1);
    expect(suggestions[0].name).toBe("Estudo biblico");
    expect(suggestions[0].reason).toContain("estudo");
  });

  it("limita a três sugestões e mantém ordem estável por nome", () => {
    const suggestions = suggestTemplatesForRequest(
      { title: "Pedido interno", materialType: MaterialType.ARTE },
      [
        makeTemplate("1", "Z · modelo", MaterialType.ARTE),
        makeTemplate("2", "A · modelo", MaterialType.ARTE),
        makeTemplate("3", "C · modelo", MaterialType.ARTE),
        makeTemplate("4", "B · modelo", MaterialType.ARTE),
      ],
    );

    expect(suggestions.map((item) => item.name)).toEqual([
      "A · modelo",
      "B · modelo",
      "C · modelo",
    ]);
  });

  it("não sugere modelos inativos nem sem relação", () => {
    const inactive = makeTemplate("1", "Culto antigo", MaterialType.ARTE, "Culto");
    inactive.active = false;

    expect(
      suggestTemplatesForRequest(
        { title: "Tarefa interna", materialType: MaterialType.OUTROS },
        [inactive, makeTemplate("2", "Outro modelo", MaterialType.VIDEO)],
      ),
    ).toEqual([]);
  });
});
