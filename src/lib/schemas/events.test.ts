import { describe, expect, it } from "vitest";

import {
  createEventSchema,
  createMinistrySchema,
  listEventsSchema,
  updateEventSchema,
} from "./events";

describe("schemas de eventos e ministérios", () => {
  it("exige título e data no evento, mas não horário", () => {
    expect(
      createEventSchema.safeParse({ title: "Culto", date: "2026-11-29" }).success,
    ).toBe(true);
    expect(createEventSchema.safeParse({ title: "", date: "2026-11-29" }).success).toBe(
      false,
    );
    expect(
      createEventSchema.safeParse({ title: "Culto", date: "2026-02-30" }).success,
    ).toBe(false);
  });

  it("aceita horário HH:mm e permite limpar na atualização", () => {
    expect(
      createEventSchema.safeParse({
        title: "Culto",
        date: "2026-11-29",
        time: "19:30",
      }).success,
    ).toBe(true);
    expect(
      createEventSchema.safeParse({
        title: "Culto",
        date: "2026-11-29",
        time: "19h30",
      }).success,
    ).toBe(false);
    expect(
      updateEventSchema.parse({
        id: "event-1",
        date: "2026-11-29",
        time: "",
      }).time,
    ).toBeNull();
  });

  it("valida slug e gera erro legível", () => {
    expect(createMinistrySchema.safeParse({ name: "SAF", slug: "saf" }).success).toBe(
      true,
    );
    expect(
      createMinistrySchema.safeParse({ name: "SAF", slug: "SAF 2026" }).success,
    ).toBe(false);
  });

  it("ignora filtros inválidos na URL", () => {
    const parsed = listEventsSchema.parse({
      from: "2026-13-40",
      to: "2026-12-06",
      alert: "INEXISTENTE",
      ministryId: "ministry-1",
    });
    expect(parsed.from).toBeUndefined();
    expect(parsed.to).toBe("2026-12-06");
    expect(parsed.alert).toBeUndefined();
    expect(parsed.ministryId).toBe("ministry-1");
  });
});
