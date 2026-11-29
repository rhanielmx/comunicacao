import { RequestStatus } from "@prisma/client";
import { describe, expect, it } from "vitest";

import {
  activeWorkloadByAssignee,
  canManageUsers,
  isOverloaded,
  OVERLOAD_THRESHOLD,
  userChangesForActivity,
  type UserChange,
  type WorkloadGroup,
} from "./users";

describe("regras da equipe", () => {
  it("só ADMIN pode alterar usuários e papéis", () => {
    expect(canManageUsers("ADMIN")).toBe(true);
    expect(canManageUsers("EDITOR")).toBe(false);
    expect(canManageUsers("VIEWER")).toBe(false);
  });

  it("conta carga ativa por responsável, ignorando status final", () => {
    const groups: WorkloadGroup[] = [
      { assigneeId: "ana", status: RequestStatus.RECEBIDO, _count: 2 },
      { assigneeId: "ana", status: RequestStatus.PRONTO, _count: 9 },
      { assigneeId: "bruno", status: RequestStatus.EM_PRODUCAO, _count: 1 },
      { assigneeId: null, status: RequestStatus.RECEBIDO, _count: 3 },
      { assigneeId: "ana", status: RequestStatus.PUBLICADO, _count: 4 },
      { assigneeId: "bruno", status: RequestStatus.CANCELADO, _count: 2 },
      {
        assigneeId: "carla",
        status: RequestStatus.AGUARDANDO_INFORMACOES,
        _count: 5,
      },
    ];

    expect(activeWorkloadByAssignee(groups)).toEqual({
      ana: 2,
      bruno: 1,
      carla: 5,
    });
  });

  it("detecta sobrecarga pelo limite do service", () => {
    expect(isOverloaded(OVERLOAD_THRESHOLD - 1)).toBe(false);
    expect(isOverloaded(OVERLOAD_THRESHOLD)).toBe(true);
    expect(isOverloaded(OVERLOAD_THRESHOLD + 3)).toBe(true);
  });

  it("nunca registra senha ou hash no Activity", () => {
    const changes: UserChange[] = [
      {
        field: "password",
        label: "Senha",
        from: null,
        to: "senha-temporaria-super-secreta",
      },
      {
        field: "role",
        label: "Papel",
        from: "VIEWER",
        to: "EDITOR",
      },
    ];

    const safe = userChangesForActivity(changes);

    expect(safe[0]).toEqual({
      field: "password",
      label: "Senha",
      from: null,
      to: "Redefinida",
    });
    expect(safe[1]).toEqual(changes[1]);
    expect(JSON.stringify(safe)).not.toContain("super-secreta");
  });
});
