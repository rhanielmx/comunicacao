import { describe, expect, it } from "vitest";

import {
  formatRequestCode,
  nextRequestCode,
  requestCodeYear,
  type SequenceStore,
} from "./request-numbering";

describe("numeração de solicitações", () => {
  it("formata o código com três dígitos", () => {
    expect(formatRequestCode(2026, 1)).toBe("SIM-2026-001");
    expect(formatRequestCode(2026, 123)).toBe("SIM-2026-123");
    expect(formatRequestCode(2026, 1234)).toBe("SIM-2026-1234");
  });

  it("usa o ano de America/Fortaleza, não o de UTC", () => {
    const now = new Date("2026-01-01T02:00:00.000Z");

    expect(requestCodeYear(now)).toBe(2025);
  });

  it("dá códigos únicos e crescentes sob chamadas concorrentes", async () => {
    const now = new Date("2026-11-29T12:00:00.000Z");
    const year = requestCodeYear(now);
    let current = 0;

    // Store em memória com incremento atômico, no lugar do upsert transacional.
    const store: SequenceStore = {
      async next(date) {
        current += 1;
        return {
          code: formatRequestCode(requestCodeYear(date), current),
          year: requestCodeYear(date),
        };
      },
    };

    const results = await Promise.all(
      Array.from({ length: 50 }, () => nextRequestCode(now, store)),
    );
    const codes = results.map((result) => result.code);

    expect(new Set(codes).size).toBe(50);
    expect(codes).toContain(formatRequestCode(year, 1));
    expect(codes).toContain(formatRequestCode(year, 50));
  });
});
