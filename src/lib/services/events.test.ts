import { ActivityAction, MaterialType } from "@prisma/client";
import { describe, expect, it } from "vitest";

import {
  canMutateEvents,
  canMutateMinistries,
  eventHasResponsible,
  eventStartsAt,
  groupEventResponsibles,
  slugify,
} from "./events";

describe("serviço de eventos e ministérios", () => {
  it("limita a edição de eventos a ADMIN e EDITOR", () => {
    expect(canMutateEvents("ADMIN")).toBe(true);
    expect(canMutateEvents("EDITOR")).toBe(true);
    expect(canMutateEvents("VIEWER")).toBe(false);
  });

  it("limita a edição de ministérios a ADMIN", () => {
    expect(canMutateMinistries("ADMIN")).toBe(true);
    expect(canMutateMinistries("EDITOR")).toBe(false);
    expect(canMutateMinistries("VIEWER")).toBe(false);
  });

  it("gera slug sem acento e com hífens", () => {
    expect(slugify("Ministério Infantil")).toBe("ministerio-infantil");
    expect(slugify("  UPA / Jovens!  ")).toBe("upa-jovens");
  });

  it("interpreta o horário no fuso da igreja", () => {
    expect(eventStartsAt("2026-11-29", "19:30")?.toISOString()).toBe(
      "2026-11-29T22:30:00.000Z",
    );
    expect(eventStartsAt("2026-11-29", "")).toBeNull();
  });

  it("agrupa responsáveis derivados dos pedidos por tipo de material", () => {
    const groups = groupEventResponsibles([
      { materialType: MaterialType.ARTE, assignee: { name: "João" } },
      { materialType: MaterialType.VIDEO, assignee: { name: "Pedro" } },
      { materialType: MaterialType.ARTE, assignee: { name: "Maria" } },
      { materialType: MaterialType.COBERTURA_MIDIA, assignee: null },
    ]);

    expect(groups).toEqual([
      { materialType: MaterialType.ARTE, label: "Arte", names: ["João", "Maria"] },
      {
        materialType: MaterialType.COBERTURA_MIDIA,
        label: "Cobertura de mídia",
        names: [],
      },
      { materialType: MaterialType.VIDEO, label: "Vídeo", names: ["Pedro"] },
    ]);
    expect(groups.some((group) => group.names.length === 0)).toBe(true);
  });

  it("não duplica responsáveis iguais dentro do mesmo tipo", () => {
    expect(
      groupEventResponsibles([
        { materialType: MaterialType.ARTE, assignee: { name: "João" } },
        { materialType: MaterialType.ARTE, assignee: { name: "João" } },
      ]),
    ).toEqual([
      { materialType: MaterialType.ARTE, label: "Arte", names: ["João"] },
    ]);
  });

  it("distingue pedido sem responsável de nenhum pedido", () => {
    expect(eventHasResponsible([])).toBe(false);
    expect(eventHasResponsible([{ assigneeId: null }])).toBe(false);
    expect(eventHasResponsible([{ assigneeId: "user-1" }])).toBe(true);
  });

  it("mantém as ações de Activity previstas para eventos", () => {
    expect([
      ActivityAction.CREATE,
      ActivityAction.UPDATE,
      ActivityAction.DELETE,
    ]).toEqual(["CREATE", "UPDATE", "DELETE"]);
  });
});
