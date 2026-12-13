import { beforeEach, describe, expect, it, vi } from "vitest";

const { findUnique, update, create, transaction, hashPassword, verifyPassword } =
  vi.hoisted(() => ({
    findUnique: vi.fn(),
    update: vi.fn(),
    create: vi.fn(),
    transaction: vi.fn(),
    hashPassword: vi.fn(),
    verifyPassword: vi.fn(),
  }));

vi.mock("@/lib/db", () => ({
  prisma: {
    user: { findUnique, update },
    activity: { create },
    $transaction: transaction,
  },
}));

vi.mock("./password", () => ({ hashPassword, verifyPassword }));

import {
  changePassword,
  InvalidCurrentPasswordError,
  UserNotFoundError,
} from "./change-password";

beforeEach(() => {
  findUnique.mockReset().mockResolvedValue({ passwordHash: "hash-atual" });
  update.mockReset().mockResolvedValue({});
  create.mockReset().mockResolvedValue({});
  transaction.mockReset().mockResolvedValue([]);
  hashPassword.mockReset().mockResolvedValue("hash-novo");
  verifyPassword.mockReset().mockResolvedValue(true);
});

describe("troca de senha", () => {
  it("recusa usuário inexistente", async () => {
    findUnique.mockResolvedValue(null);

    await expect(
      changePassword({
        userId: "user-1",
        currentPassword: "atual",
        newPassword: "nova-senha",
      }),
    ).rejects.toBeInstanceOf(UserNotFoundError);
    expect(transaction).not.toHaveBeenCalled();
  });

  it("recusa senha atual incorreta sem gravar nada", async () => {
    verifyPassword.mockResolvedValue(false);

    await expect(
      changePassword({
        userId: "user-1",
        currentPassword: "errada",
        newPassword: "nova-senha",
      }),
    ).rejects.toBeInstanceOf(InvalidCurrentPasswordError);
    expect(hashPassword).not.toHaveBeenCalled();
    expect(transaction).not.toHaveBeenCalled();
  });

  it("grava o novo hash, limpa a troca obrigatória e registra a atividade", async () => {
    await changePassword({
      userId: "user-1",
      currentPassword: "atual",
      newPassword: "nova-senha",
    });

    expect(verifyPassword).toHaveBeenCalledWith("atual", "hash-atual");
    expect(hashPassword).toHaveBeenCalledWith("nova-senha");
    expect(update).toHaveBeenCalledWith({
      where: { id: "user-1" },
      data: { passwordHash: "hash-novo", mustChangePassword: false },
    });
    expect(create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        action: "PASSWORD_CHANGE",
        entityType: "User",
        entityId: "user-1",
        actorId: "user-1",
      }),
    });
    expect(transaction).toHaveBeenCalledTimes(1);
    expect(transaction.mock.calls[0][0]).toHaveLength(2);
  });
});
