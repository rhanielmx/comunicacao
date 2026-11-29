import { describe, expect, it } from "vitest";

import {
  createRequestSchema,
  dateOnlySchema,
  listRequestsSchema,
  updateRequestSchema,
} from "./requests";

describe("schemas de solicitação", () => {
  it("aceita cadastro com apenas o título", () => {
    const parsed = createRequestSchema.parse({ title: "  Convite da ceia  " });

    expect(parsed.title).toBe("Convite da ceia");
    expect(parsed.materialType).toBeUndefined();
    expect(parsed.dueDate).toBeUndefined();
  });

  it("rejeita título vazio", () => {
    const result = createRequestSchema.safeParse({ title: "   " });

    expect(result.success).toBe(false);
  });

  it("trata strings vazias como campos ausentes", () => {
    const parsed = createRequestSchema.parse({
      title: "Boletim",
      description: "   ",
      materialType: "",
      assigneeId: "",
    });

    expect(parsed.description).toBeUndefined();
    expect(parsed.materialType).toBeUndefined();
    expect(parsed.assigneeId).toBeUndefined();
  });

  it("valida prazo date-only", () => {
    expect(dateOnlySchema.safeParse("2026-11-29").success).toBe(true);
    expect(dateOnlySchema.safeParse("2026-02-30").success).toBe(false);
    expect(dateOnlySchema.safeParse("29/11/2026").success).toBe(false);
  });

  it("aceita intervalo de prazo nos filtros de lista", () => {
    const parsed = listRequestsSchema.parse({
      dueDateFrom: "2026-11-24",
      dueDateTo: "2026-11-30",
      overdue: "true",
    });

    expect(parsed.dueDateFrom).toBe("2026-11-24");
    expect(parsed.dueDateTo).toBe("2026-11-30");
    expect(listRequestsSchema.parse({ dueDateFrom: "" }).dueDateFrom).toBeUndefined();
    expect(
      listRequestsSchema.safeParse({ dueDateTo: "30/11/2026" }).success,
    ).toBe(false);
  });

  it("rejeita enum fora da lista", () => {
    const result = createRequestSchema.safeParse({
      title: "Arte",
      priority: "URGENTISSIMA",
    });

    expect(result.success).toBe(false);
  });

  it("aceita status apenas na atualização", () => {
    const parsed = updateRequestSchema.parse({ status: "EM_PRODUCAO" });

    expect(parsed.status).toBe("EM_PRODUCAO");
  });

  it("permite limpar campos na atualização sem apagar os ausentes", () => {
    const parsed = updateRequestSchema.parse({
      title: "Boletim",
      assigneeId: "",
      dueDate: "",
      status: "",
      priority: "ALTA",
    });

    expect(parsed.assigneeId).toBeNull();
    expect(parsed.dueDate).toBeNull();
    expect(parsed.status).toBeUndefined();
    expect(parsed.description).toBeUndefined();
    expect(parsed.priority).toBe("ALTA");

    // A action valida e o service valida de novo: o null deve sobreviver.
    expect(updateRequestSchema.parse(parsed).assigneeId).toBeNull();
  });
});
