import { describe, expect, it } from "vitest";

import {
  createUserSchema,
  setUserActiveSchema,
  updateUserSchema,
} from "./users";

describe("schemas de usuário", () => {
  it("normaliza e-mail, papel e funções no cadastro", () => {
    const parsed = createUserSchema.parse({
      name: "  Ana Maria  ",
      email: "  Ana.Maria@Exemplo.COM ",
      password: "senha-temporaria-123",
      role: "EDITOR",
      functions: ["ARTE", "ARTE", "VIDEO"],
      active: "true",
    });

    expect(parsed.name).toBe("Ana Maria");
    expect(parsed.email).toBe("ana.maria@exemplo.com");
    expect(parsed.role).toBe("EDITOR");
    expect(parsed.functions).toEqual(["ARTE", "VIDEO"]);
    expect(parsed.active).toBe(true);
  });

  it("exige senha temporária válida e papel conhecido", () => {
    const base = {
      name: "Ana",
      email: "ana@exemplo.com",
      password: "senha-temporaria-123",
      role: "EDITOR",
    };

    expect(
      createUserSchema.safeParse({ ...base, password: "curta" }).success,
    ).toBe(false);
    expect(
      createUserSchema.safeParse({ ...base, role: "SUPER" }).success,
    ).toBe(false);
    expect(
      createUserSchema.safeParse({ ...base, functions: ["DESENHO"] }).success,
    ).toBe(false);
  });

  it("mantém a senha atual quando o campo vem vazio na edição", () => {
    const parsed = updateUserSchema.parse({
      name: "",
      email: "",
      password: "",
      role: "ADMIN",
      functions: [],
      active: "false",
    });

    expect(parsed.password).toBeUndefined();
    expect(parsed.name).toBeUndefined();
    expect(parsed.email).toBeUndefined();
    expect(parsed.role).toBe("ADMIN");
    expect(parsed.functions).toEqual([]);
    expect(parsed.active).toBe(false);
  });

  it("aceita redefinição explícita de senha temporária", () => {
    const parsed = updateUserSchema.parse({
      password: "outra-senha-temporaria",
    });

    expect(parsed.password).toBe("outra-senha-temporaria");
  });

  it("coage ativação e rejeita valor inválido", () => {
    expect(setUserActiveSchema.parse({ id: "user-1", active: "false" })).toEqual({
      id: "user-1",
      active: false,
    });
    expect(
      setUserActiveSchema.safeParse({ id: "user-1", active: "talvez" }).success,
    ).toBe(false);
  });
});
