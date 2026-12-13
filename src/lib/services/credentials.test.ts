import { beforeEach, describe, expect, it, vi } from "vitest";

const { findUnique, verifyPassword } = vi.hoisted(() => ({
  findUnique: vi.fn(),
  verifyPassword: vi.fn(),
}));

vi.mock("@/lib/db", () => ({
  prisma: { user: { findUnique } },
}));

vi.mock("./password", () => ({ verifyPassword }));

import { authenticateUser } from "./credentials";

const storedUser = {
  id: "user-1",
  name: "Ana",
  email: "ana@igreja.test",
  role: "EDITOR",
  active: true,
  passwordHash: "hash",
  mustChangePassword: false,
};

beforeEach(() => {
  findUnique.mockReset();
  verifyPassword.mockReset();
});

describe("credenciais", () => {
  it("normaliza o e-mail antes de consultar", async () => {
    findUnique.mockResolvedValue(storedUser);
    verifyPassword.mockResolvedValue(true);

    await authenticateUser({
      email: "  ANA@Igreja.Test ",
      password: "segredo",
    });

    expect(findUnique).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { email: "ana@igreja.test" },
      }),
    );
  });

  it("devolve apenas os dados públicos da sessão", async () => {
    findUnique.mockResolvedValue(storedUser);
    verifyPassword.mockResolvedValue(true);

    await expect(
      authenticateUser({ email: "ana@igreja.test", password: "segredo" }),
    ).resolves.toEqual({
      id: "user-1",
      name: "Ana",
      email: "ana@igreja.test",
      role: "EDITOR",
      mustChangePassword: false,
    });
  });

  it("recusa usuário ausente, inativo ou com senha errada", async () => {
    findUnique.mockResolvedValue(null);
    await expect(
      authenticateUser({ email: "ana@igreja.test", password: "segredo" }),
    ).resolves.toBeNull();

    findUnique.mockResolvedValue({ ...storedUser, active: false });
    await expect(
      authenticateUser({ email: "ana@igreja.test", password: "segredo" }),
    ).resolves.toBeNull();
    expect(verifyPassword).not.toHaveBeenCalled();

    findUnique.mockResolvedValue(storedUser);
    verifyPassword.mockResolvedValue(false);
    await expect(
      authenticateUser({ email: "ana@igreja.test", password: "errada" }),
    ).resolves.toBeNull();
  });
});
