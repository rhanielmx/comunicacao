import { MaterialType, RequestStatus } from "@prisma/client";
import { describe, expect, it } from "vitest";

import {
  addMonthsToAnchor,
  anchorFromToday,
  buildMonthGrid,
  buildScheduleList,
  buildWeekDays,
  dayCountLabel,
  monthGridDates,
  toISODate,
  weekStart,
  type ScheduleEvent,
  type ScheduleRequest,
} from "./schedule";

function request(
  id: string,
  iso: string,
  title = `Pedido ${id}`,
): ScheduleRequest {
  return {
    id,
    code: `SIM-2026-${id.padStart(3, "0")}`,
    title,
    dueDate: new Date(`${iso}T00:00:00.000Z`),
    status: RequestStatus.EM_PRODUCAO,
    materialType: MaterialType.ARTE,
    assigneeName: null,
    eventTitle: null,
  };
}

function event(id: string, iso: string, title = `Evento ${id}`): ScheduleEvent {
  return {
    id,
    title,
    date: new Date(`${iso}T00:00:00.000Z`),
    location: null,
  };
}

describe("cronograma — regras puras (D19)", () => {
  it("começa a grade na segunda-feira e entrega 6 semanas", () => {
    const dates = monthGridDates(2026, 10);
    expect(dates).toHaveLength(42);
    expect(weekStart(dates[0]).toISOString().slice(0, 10)).toBe("2026-10-26");
    expect(weekStart(dates[0]).getUTCDay()).toBe(1);
  });

  it("agrupa prazos e eventos pelo mesmo dia date-only", () => {
    const weeks = buildMonthGrid(
      2026,
      10,
      [request("1", "2026-11-27"), request("2", "2026-11-27")],
      [event("a", "2026-11-27")],
    );
    const cell = weeks.flat().find((day) => day.iso === "2026-11-27");
    expect(cell?.requests).toHaveLength(2);
    expect(cell?.events).toHaveLength(1);
  });

  it("marca dias fora do mês sem descartar os que têm dados", () => {
    const weeks = buildMonthGrid(2026, 10, [request("1", "2026-10-30")], []);
    const outside = weeks.flat().find((day) => day.iso === "2026-10-30");
    expect(outside?.inMonth).toBe(false);
    expect(outside?.requests).toHaveLength(1);
  });

  it("monta a semana com sete colunas a partir da segunda", () => {
    const days = buildWeekDays(
      new Date("2026-11-29T12:00:00.000Z"),
      [request("1", "2026-11-24")],
      [],
    );
    expect(days).toHaveLength(7);
    expect(days[0].iso).toBe("2026-11-23");
    expect(days[6].iso).toBe("2026-11-29");
    expect(days[1].requests).toHaveLength(1);
  });

  it("ordena a lista por data e depois por título em pt-BR", () => {
    const list = buildScheduleList(
      [request("1", "2026-11-27", "Zebra"), request("2", "2026-11-27", "Água")],
      [event("a", "2026-11-26")],
    );
    expect(list.map((item) => item.title)).toEqual([
      "Evento a",
      "Água",
      "Zebra",
    ]);
    expect(toISODate(list[0].iso)).toBe("2026-11-26");
  });

  it("âncora em America/Fortaleza e troca de mês sem dia inválido", () => {
    const anchor = anchorFromToday(new Date("2026-11-29T02:30:00.000Z"));
    expect(anchor).toEqual({ view: "month", year: 2026, month: 10, day: 28 });
    const next = addMonthsToAnchor(anchor, 1);
    expect(next).toEqual({ view: "month", year: 2026, month: 11, day: 1 });
    const yearEnd = addMonthsToAnchor({ ...anchor, month: 11 }, 1);
    expect(yearEnd).toEqual({ view: "month", year: 2027, month: 0, day: 1 });
  });

  it("rotula contagem de prazos no singular e no plural", () => {
    expect(dayCountLabel(0)).toBe("Sem prazos");
    expect(dayCountLabel(1)).toBe("1 prazo");
    expect(dayCountLabel(4)).toBe("4 prazos");
  });
});
