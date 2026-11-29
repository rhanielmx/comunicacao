import {
  ActivityAction,
  MaterialType,
  OriginChannel,
  Priority,
  RequestStatus,
} from "@prisma/client";
import { describe, expect, it } from "vitest";

import {
  activityActionsForChanges,
  canMutateRequests,
  changesForActivity,
  hasRequestFormOptions,
  isRequestOnlyTitle,
  isRequestOverdue,
  type RequestChange,
  type RequestFormOptions,
} from "./requests";

const now = new Date("2026-11-29T12:00:00.000Z");

describe("regras de solicitação", () => {
  it("só ADMIN e EDITOR podem alterar", () => {
    expect(canMutateRequests("ADMIN")).toBe(true);
    expect(canMutateRequests("EDITOR")).toBe(true);
    expect(canMutateRequests("VIEWER")).toBe(false);
  });

  it("não considera atraso sem prazo", () => {
    expect(isRequestOverdue({ dueDate: null, status: "RECEBIDO" }, now)).toBe(false);
  });

  it("considera atraso apenas se o prazo passou", () => {
    const yesterday = new Date("2026-11-28T00:00:00.000Z");
    const today = new Date("2026-11-29T00:00:00.000Z");
    const tomorrow = new Date("2026-11-30T00:00:00.000Z");

    expect(isRequestOverdue({ dueDate: yesterday, status: "RECEBIDO" }, now)).toBe(true);
    expect(isRequestOverdue({ dueDate: today, status: "RECEBIDO" }, now)).toBe(false);
    expect(isRequestOverdue({ dueDate: tomorrow, status: "RECEBIDO" }, now)).toBe(false);
  });

  it("não considera atraso em status final", () => {
    const yesterday = new Date("2026-11-28T00:00:00.000Z");

    for (const status of [
      RequestStatus.PRONTO,
      RequestStatus.PUBLICADO,
      RequestStatus.CANCELADO,
    ]) {
      expect(isRequestOverdue({ dueDate: yesterday, status }, now)).toBe(false);
    }
  });

  it("gera um Activity por tipo de mudança relevante", () => {
    const changes: RequestChange[] = [
      { field: "status", label: "Status", from: "Recebido", to: "Em produção" },
      { field: "assigneeId", label: "Responsável", from: null, to: "Ana" },
      { field: "priority", label: "Prioridade", from: "Média", to: "Alta" },
    ];

    expect(activityActionsForChanges(changes)).toEqual([
      ActivityAction.STATUS_CHANGE,
      ActivityAction.ASSIGN,
      ActivityAction.UPDATE,
    ]);
    expect(changesForActivity(changes, ActivityAction.STATUS_CHANGE)).toHaveLength(1);
    expect(changesForActivity(changes, ActivityAction.ASSIGN)).toHaveLength(1);
    expect(changesForActivity(changes, ActivityAction.UPDATE)).toHaveLength(1);
  });

  it("não gera atividade quando nada mudou", () => {
    expect(activityActionsForChanges([])).toEqual([]);
  });

  it("detecta quando não há opções de cadastro", () => {
    const empty = { ministries: [], users: [], events: [] } as RequestFormOptions;
    expect(hasRequestFormOptions(empty)).toBe(false);
    expect(
      hasRequestFormOptions({
        ...empty,
        ministries: [{ id: "ministry-1", name: "Comunicação" }],
      }),
    ).toBe(true);
  });

  it("reconhece solicitação registrada só com o título", () => {
    const onlyTitle = {
      description: null,
      requesterName: "Não informado",
      requesterContact: null,
      originChannel: OriginChannel.OUTROS,
      ministryId: null,
      eventId: null,
      materialType: MaterialType.OUTROS,
      priority: Priority.MEDIA,
      dueDate: null,
      notes: null,
      assigneeId: null,
      status: RequestStatus.RECEBIDO,
    };

    expect(isRequestOnlyTitle(onlyTitle)).toBe(true);
    expect(isRequestOnlyTitle({ ...onlyTitle, dueDate: new Date(now) })).toBe(false);
    expect(isRequestOnlyTitle({ ...onlyTitle, priority: Priority.ALTA })).toBe(false);
  });
});
