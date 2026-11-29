import { describe, expect, it } from "vitest";

import { hashPassword, verifyPassword } from "./password";

describe("senha", () => {
  it("gera hash e valida a senha correta", async () => {
    const hash = await hashPassword("senha-temporaria-123");
    expect(hash).not.toContain("senha-temporaria-123");
    await expect(verifyPassword("senha-temporaria-123", hash)).resolves.toBe(
      true,
    );
  });

  it("rejeita senha incorreta", async () => {
    const hash = await hashPassword("senha-temporaria-123");
    await expect(verifyPassword("outra-senha", hash)).resolves.toBe(false);
  });
});
