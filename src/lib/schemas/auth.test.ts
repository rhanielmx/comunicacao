import { describe, expect, it } from "vitest";

import { changePasswordSchema, signInSchema } from "./auth";

describe("signInSchema", () => {
  it("aceita e-mail e senha válidos", () => {
    expect(
      signInSchema.safeParse({ email: "admin@igreja.local", password: "123" })
        .success,
    ).toBe(true);
  });

  it("rejeita e-mail inválido e senha vazia", () => {
    const result = signInSchema.safeParse({ email: "não-email", password: "" });
    expect(result.success).toBe(false);
  });
});

describe("changePasswordSchema", () => {
  it("exige ao menos 8 caracteres e senha diferente da atual", () => {
    expect(
      changePasswordSchema.safeParse({
        currentPassword: "senha-antiga",
        newPassword: "curta",
      }).success,
    ).toBe(false);

    expect(
      changePasswordSchema.safeParse({
        currentPassword: "senha-antiga",
        newPassword: "senha-nova-123",
      }).success,
    ).toBe(true);
  });
});
