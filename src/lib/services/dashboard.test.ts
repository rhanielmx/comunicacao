import { RequestStatus } from "@prisma/client";
import { describe, expect, it } from "vitest";

import { statusToneFor } from "@/lib/presentation";

import { buildMetrics, dueToneFor, relativeTime } from "./dashboard";

describe("dashboard — números derivados (D20)", () => {
  it("soma os status em cada grupo de métricas sem duplicar contagem", () => {
    const metrics = buildMetrics(
      {
        [RequestStatus.RECEBIDO]: 2,
        [RequestStatus.PLANEJADO]: 3,
        [RequestStatus.EM_PRODUCAO]: 8,
        [RequestStatus.EM_REVISAO]: 1,
        [RequestStatus.AJUSTES_SOLICITADOS]: 2,
        [RequestStatus.PRONTO]: 4,
        [RequestStatus.PUBLICADO]: 1,
      },
      3,
    );

    expect(metrics.map((metric) => metric.value)).toEqual([
      "05",
      "08",
      "03",
      "05",
      "03",
    ]);
    expect(metrics[4].highlight).toBe(true);
  });

  it("não destaca atraso quando não há nenhum", () => {
    const metrics = buildMetrics({}, 0);
    expect(metrics[4].value).toBe("00");
    expect(metrics[4].highlight).toBe(false);
  });

  it("classifica o prazo como vencido somente fora dos status finais", () => {
    const now = new Date("2026-11-29T12:00:00.000Z");
    const past = new Date("2026-11-27T00:00:00.000Z");
    expect(dueToneFor(past, RequestStatus.EM_PRODUCAO, now)).toBe("warn");
    expect(dueToneFor(past, RequestStatus.PRONTO, now)).toBe("primary");
    expect(dueToneFor(null, RequestStatus.EM_PRODUCAO, now)).toBe("muted");
  });

  it("traduz o tom de cada status da interface", () => {
    expect(statusToneFor(RequestStatus.EM_PRODUCAO)).toBe("success");
    expect(statusToneFor(RequestStatus.AGUARDANDO_INFORMACOES)).toBe("warn");
    expect(statusToneFor(RequestStatus.CANCELADO)).toBe("neutral");
  });

  it("formata tempo relativo sem números negativos", () => {
    const now = new Date("2026-11-29T12:00:00.000Z");
    expect(relativeTime(new Date("2026-11-29T11:59:30.000Z"), now)).toBe("agora");
    expect(relativeTime(new Date("2026-11-29T11:45:00.000Z"), now)).toBe("há 15 min");
    expect(relativeTime(new Date("2026-11-29T10:00:00.000Z"), now)).toBe("há 2 h");
    expect(relativeTime(new Date("2026-11-28T12:00:00.000Z"), now)).toBe("ontem");
    expect(relativeTime(new Date("2026-11-25T12:00:00.000Z"), now)).toBe("há 4 dias");
    expect(relativeTime(new Date("2026-11-30T12:00:00.000Z"), now)).toBe("agora");
  });
});
