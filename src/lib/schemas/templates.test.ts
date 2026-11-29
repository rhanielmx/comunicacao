import { describe, expect, it } from "vitest";

import {
  createTemplateSchema,
  listTemplatesSchema,
  setTemplateActiveSchema,
  updateTemplateSchema,
} from "./templates";

describe("schemas de templates", () => {
  it("aceita apenas links HTTPS do Canva", () => {
    expect(
      createTemplateSchema.safeParse({
        name: "Arte para culto",
        category: "Culto",
        canvaUrl: "https://www.canva.com/design/abc/view",
      }).success,
    ).toBe(true);
    expect(
      createTemplateSchema.safeParse({
        name: "Arte para culto",
        category: "Culto",
        canvaUrl: "https://canva.com/design/abc",
      }).success,
    ).toBe(true);
    expect(
      createTemplateSchema.safeParse({
        name: "Arte para culto",
        category: "Culto",
        canvaUrl: "http://www.canva.com/design/abc",
      }).success,
    ).toBe(false);
    expect(
      createTemplateSchema.safeParse({
        name: "Arte para culto",
        category: "Culto",
        canvaUrl: "https://example.com/design/abc",
      }).success,
    ).toBe(false);
  });

  it("exige nome, categoria e link", () => {
    expect(
      createTemplateSchema.safeParse({ name: "", category: "Culto", canvaUrl: "https://www.canva.com/design/abc" }).success,
    ).toBe(false);
    expect(
      createTemplateSchema.safeParse({ name: "Modelo", category: "", canvaUrl: "https://www.canva.com/design/abc" }).success,
    ).toBe(false);
  });

  it("limpa observação e ministério na atualização", () => {
    const parsed = updateTemplateSchema.parse({
      id: "template-1",
      notes: "",
      ministryId: "",
      active: "false",
    });
    expect(parsed.notes).toBeNull();
    expect(parsed.ministryId).toBeNull();
    expect(parsed.active).toBe(false);
    expect(parsed.name).toBeUndefined();
  });

  it("converte o interruptor de situação", () => {
    expect(setTemplateActiveSchema.parse({ id: "t1", active: "false" }).active).toBe(false);
    expect(setTemplateActiveSchema.parse({ id: "t1", active: "on" }).active).toBe(true);
    expect(setTemplateActiveSchema.safeParse({ id: "t1", active: "talvez" }).success).toBe(false);
  });

  it("ignora filtros inválidos na URL", () => {
    const parsed = listTemplatesSchema.parse({
      search: "  culto  ",
      materialType: "INEXISTENTE",
      category: "Culto",
      ministryId: "ministry-1",
    });
    expect(parsed.search).toBe("culto");
    expect(parsed.materialType).toBeUndefined();
    expect(parsed.category).toBe("Culto");
    expect(parsed.ministryId).toBe("ministry-1");
  });
});
