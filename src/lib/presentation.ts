import type { RequestStatus } from "@prisma/client";

/**
 * Tons usados na apresentação de status ao longo do app.
 * Ficam fora de `services/` porque são decisão de interface, não regra de dados.
 */
export type DashboardTone = "danger" | "success" | "neutral" | "warn" | "soft";

const statusToneMap: Record<RequestStatus, DashboardTone> = {
  RECEBIDO: "soft",
  AGUARDANDO_INFORMACOES: "warn",
  PLANEJADO: "neutral",
  EM_PRODUCAO: "success",
  EM_REVISAO: "neutral",
  AJUSTES_SOLICITADOS: "warn",
  PRONTO: "soft",
  PUBLICADO: "soft",
  CANCELADO: "neutral",
};

export function statusToneFor(status: RequestStatus): DashboardTone {
  return statusToneMap[status];
}
