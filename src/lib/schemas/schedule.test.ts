import { describe, expect, it } from "vitest";

import { scheduleSearchParamsSchema } from "./schedule";

describe("parâmetros do cronograma", () => {
  it("usa os padrões quando a URL não traz nada", () => {
    const parsed = scheduleSearchParamsSchema.parse({});

    expect(parsed).toEqual({
      view: undefined,
      y: undefined,
      m: undefined,
      d: undefined,
    });
  });

  it("aceita as três visões e números como texto na URL", () => {
    expect(
      scheduleSearchParamsSchema.parse({ view: "week", y: "2026", m: "12", d: "25" }),
    ).toEqual({ view: "week", y: 2026, m: 12, d: 25 });
    expect(scheduleSearchParamsSchema.parse({ view: "list" }).view).toBe("list");
    expect(scheduleSearchParamsSchema.parse({ view: "month" }).view).toBe("month");
  });

  it("usa o primeiro valor quando o parâmetro se repete", () => {
    expect(
      scheduleSearchParamsSchema.parse({ view: ["week", "list"], m: ["3", "4"] }),
    ).toMatchObject({ view: "week", m: 3 });
  });

  it("rejeita visão desconhecida ou data fora da faixa", () => {
    expect(scheduleSearchParamsSchema.safeParse({ view: "year" }).success).toBe(false);
    expect(scheduleSearchParamsSchema.safeParse({ y: "1999" }).success).toBe(false);
    expect(scheduleSearchParamsSchema.safeParse({ m: "13" }).success).toBe(false);
    expect(scheduleSearchParamsSchema.safeParse({ m: "0" }).success).toBe(false);
    expect(scheduleSearchParamsSchema.safeParse({ d: "32" }).success).toBe(false);
  });

  it("rejeita texto que não vira número", () => {
    expect(scheduleSearchParamsSchema.safeParse({ y: "abc" }).success).toBe(false);
  });
});
