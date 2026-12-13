import "server-only";

import { Prisma } from "@prisma/client";

import { APP_TIME_ZONE } from "@/lib/dates";
import { prisma } from "@/lib/db";

/** Ano do código conforme o fuso da igreja, não o do servidor (D10, D18). */
export function requestCodeYear(now: Date = new Date()): number {
  return Number(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: APP_TIME_ZONE,
      year: "numeric",
    }).format(now),
  );
}

export function formatRequestCode(year: number, sequence: number): string {
  return `SIM-${year}-${String(sequence).padStart(3, "0")}`;
}

type SequenceTx = Pick<Prisma.TransactionClient, "sequence">;

/**
 * `upsert` com incremento atômico: chamadas concorrentes recebem números
 * distintos sem ler e escrever o contador em duas etapas (D10).
 */
export async function allocateRequestSequence(
  tx: SequenceTx,
  now: Date = new Date(),
): Promise<{ code: string; year: number }> {
  const year = requestCodeYear(now);
  const sequence = await tx.sequence.upsert({
    where: { year },
    create: { year, current: 1 },
    update: { current: { increment: 1 } },
  });

  return { code: formatRequestCode(year, sequence.current), year };
}

export type SequenceStore = {
  next: (now: Date) => Promise<{ code: string; year: number }>;
};

export const prismaSequenceStore: SequenceStore = {
  next: (now) => prisma.$transaction((tx) => allocateRequestSequence(tx, now)),
};

export async function nextRequestCode(
  now: Date = new Date(),
  store: SequenceStore = prismaSequenceStore,
): Promise<{ code: string; year: number }> {
  return store.next(now);
}
