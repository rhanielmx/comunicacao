/** Fuso fixo do sistema (D18). */
export const APP_TIME_ZONE = "America/Fortaleza";

// Prazos são date-only e chegam como Date em UTC meia-noite (@db.Date).
// Formatá-los em America/Fortaleza deslocaria o dia para trás (UTC-3).
const dateFormatter = new Intl.DateTimeFormat("pt-BR", {
  timeZone: "UTC",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});

const shortDateFormatter = new Intl.DateTimeFormat("pt-BR", {
  timeZone: "UTC",
  day: "2-digit",
  month: "2-digit",
});

const timeFormatter = new Intl.DateTimeFormat("pt-BR", {
  timeZone: APP_TIME_ZONE,
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

const dateTimeFormatter = new Intl.DateTimeFormat("pt-BR", {
  timeZone: APP_TIME_ZONE,
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

function toDate(value: Date | string): Date {
  return typeof value === "string" ? new Date(value) : value;
}

/** Data de hoje em America/Fortaleza, no formato AAAA-MM-DD. */
export function todayISODate(now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: APP_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);

  const part = (type: string) =>
    parts.find((item) => item.type === type)?.value ?? "";

  return `${part("year")}-${part("month")}-${part("day")}`;
}

/** Converte AAAA-MM-DD em Date UTC meia-noite (esperado por @db.Date). */
export function toDateOnly(value: string): Date {
  return new Date(`${value}T00:00:00.000Z`);
}

/** 27/11/2026 */
export function formatDate(value: Date | string): string {
  return dateFormatter.format(toDate(value));
}

/** 27/11 */
export function formatShortDate(value: Date | string): string {
  return shortDateFormatter.format(toDate(value));
}

/** 19h30 */
export function formatTime(value: Date | string): string {
  return timeFormatter.format(toDate(value)).replace(":", "h");
}

/** 29/11/2026, 10h15 — timestamp no fuso da igreja. */
export function formatDateTime(value: Date | string): string {
  return dateTimeFormatter.format(toDate(value)).replace(", ", " · ").replace(":", "h");
}
