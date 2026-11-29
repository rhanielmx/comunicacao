import { describe, expect, it } from "vitest";

import {
  APP_TIME_ZONE,
  formatDate,
  formatShortDate,
  formatTime,
  toDateOnly,
  todayISODate,
} from "./dates";

describe("datas em America/Fortaleza", () => {
  it("usa o fuso fixo", () => {
    expect(APP_TIME_ZONE).toBe("America/Fortaleza");
  });

  it("calcula o dia mesmo quando UTC já virou o dia seguinte", () => {
    expect(todayISODate(new Date("2026-11-28T02:30:00.000Z"))).toBe(
      "2026-11-27",
    );
  });

  it("formata prazos date-only sem deslocar o dia", () => {
    const dueDate = toDateOnly("2026-11-27");
    expect(formatDate(dueDate)).toBe("27/11/2026");
    expect(formatShortDate(dueDate)).toBe("27/11");
  });

  it("formata horários como 19h30", () => {
    expect(formatTime("2026-11-27T22:30:00.000Z")).toBe("19h30");
  });
});
