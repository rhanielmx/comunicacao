import { RequestStatus } from "@prisma/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  buildAlerts,
  isUpcomingEvent,
  UPCOMING_WINDOW_DAYS,
  type AlertEvent,
  type AlertRequest,
} from "./alerts";

function request(id: string, overrides: Partial<AlertRequest> = {}): AlertRequest {
  return {
    id,
    title: `Pedido ${id}`,
    dueDate: null,
    status: RequestStatus.RECEBIDO,
    assigneeId: null,
    eventId: null,
    ...overrides,
  };
}

function event(id: string, date: string, requests: AlertRequest[] = []): AlertEvent {
  return { id, title: `Evento ${id}`, date: new Date(`${date}T00:00:00.000Z`), requests };
}

describe("regras de alerta com relógio controlado", () => {
  beforeEach(() => {
    // 29/11/2026 às 00h em America/Fortaleza.
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-11-29T03:00:00.000Z"));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("inclui o sétimo dia e exclui o oitavo", () => {
    expect(UPCOMING_WINDOW_DAYS).toBe(7);
    expect(isUpcomingEvent(event("onte", "2026-11-28"))).toBe(false);
    expect(isUpcomingEvent(event("hoje", "2026-11-29"))).toBe(true);
    expect(isUpcomingEvent(event("sete", "2026-12-06"))).toBe(true);
    expect(isUpcomingEvent(event("oito", "2026-12-07"))).toBe(false);
  });

  it("reavalia a janela quando o relógio avança", () => {
    vi.setSystemTime(new Date("2026-12-01T03:00:00.000Z"));
    // 12/06 está a cinco dias de 12/01; 12/09 está a oito dias.
    expect(isUpcomingEvent(event("cinco-dias", "2026-12-06"))).toBe(true);
    expect(isUpcomingEvent(event("oito-dias", "2026-12-09"))).toBe(false);
  });

  it("considera atraso só com prazo passado e status não final", () => {
    const yesterday = new Date("2026-11-28T00:00:00.000Z");
    const today = new Date("2026-11-29T00:00:00.000Z");
    const openStatuses = [
      RequestStatus.RECEBIDO,
      RequestStatus.AGUARDANDO_INFORMACOES,
      RequestStatus.PLANEJADO,
      RequestStatus.EM_PRODUCAO,
      RequestStatus.EM_REVISAO,
      RequestStatus.AJUSTES_SOLICITADOS,
    ];

    for (const status of openStatuses) {
      const alerts = buildAlerts([
        event("e", "2026-12-01", [request("r", { dueDate: yesterday, status })]),
      ]);
      expect(alerts.byKind.OVERDUE).toHaveLength(1);
    }

    for (const status of [
      RequestStatus.PRONTO,
      RequestStatus.PUBLICADO,
      RequestStatus.CANCELADO,
    ]) {
      const alerts = buildAlerts([
        event("e", "2026-12-01", [request("r", { dueDate: yesterday, status })]),
      ]);
      expect(alerts.byKind.OVERDUE).toHaveLength(0);
    }

    expect(
      buildAlerts([
        event("e", "2026-12-01", [request("r", { dueDate: today })]),
      ]).byKind.OVERDUE,
    ).toHaveLength(0);
  });

  it("diferencia evento sem pedido de evento sem responsável", () => {
    const alerts = buildAlerts([
      event("sem-pedido", "2026-12-01"),
      event("sem-responsavel", "2026-12-02", [
        request("r1", { status: RequestStatus.PLANEJADO }),
      ]),
      event("com-responsavel", "2026-12-03", [
        request("r2", { assigneeId: "user-1" }),
      ]),
    ]);

    expect(alerts.eventIdsByKind.NO_REQUEST).toEqual(["sem-pedido"]);
    expect(alerts.eventIdsByKind.NO_OWNER).toEqual(["sem-responsavel"]);
    expect(alerts.byKind.NO_REQUEST).toHaveLength(1);
    expect(alerts.byKind.NO_OWNER).toHaveLength(1);
  });

  it("mostra pedido em produção e atrasado sem duplicar registros", () => {
    const alerts = buildAlerts([
      event("e", "2026-12-01", [
        request("r", {
          status: RequestStatus.EM_PRODUCAO,
          dueDate: new Date("2026-11-27T00:00:00.000Z"),
          eventId: "e",
        }),
      ]),
    ]);

    expect(alerts.byKind.IN_PRODUCTION.map((item) => item.id)).toEqual([
      "IN_PRODUCTION-request-r",
    ]);
    expect(alerts.byKind.OVERDUE.map((item) => item.id)).toEqual([
      "OVERDUE-request-r",
    ]);
    expect(alerts.items.filter((item) => item.requestId === "r")).toHaveLength(2);
  });

  it("inclui pedidos avulsos sem criar alerta de evento", () => {
    const alerts = buildAlerts(
      [],
      [
        request("avulso", {
          dueDate: new Date("2026-11-28T00:00:00.000Z"),
          status: RequestStatus.EM_PRODUCAO,
        }),
      ],
    );

    expect(alerts.byKind.OVERDUE).toHaveLength(1);
    expect(alerts.byKind.IN_PRODUCTION).toHaveLength(1);
    expect(alerts.items[0]?.eventId).toBeUndefined();
    expect(alerts.eventIdsByKind.OVERDUE).toEqual([]);
  });
});
