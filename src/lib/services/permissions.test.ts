import { describe, expect, it } from "vitest";

import {
  canDownloadFiles,
  canManageUsers,
  canMutateEvents,
  canMutateFiles,
  canMutateMinistries,
  canMutateRequests,
  canMutateTemplates,
} from "./permissions";

describe("permissões — matriz por papel", () => {
  it("ADMIN pode tudo", () => {
    expect(canMutateRequests("ADMIN")).toBe(true);
    expect(canMutateEvents("ADMIN")).toBe(true);
    expect(canMutateMinistries("ADMIN")).toBe(true);
    expect(canMutateTemplates("ADMIN")).toBe(true);
    expect(canMutateFiles("ADMIN")).toBe(true);
    expect(canDownloadFiles("ADMIN")).toBe(true);
    expect(canManageUsers("ADMIN")).toBe(true);
  });

  it("EDITOR altera conteúdo, mas não ministérios nem equipe", () => {
    expect(canMutateRequests("EDITOR")).toBe(true);
    expect(canMutateEvents("EDITOR")).toBe(true);
    expect(canMutateMinistries("EDITOR")).toBe(false);
    expect(canMutateTemplates("EDITOR")).toBe(true);
    expect(canMutateFiles("EDITOR")).toBe(true);
    expect(canDownloadFiles("EDITOR")).toBe(true);
    expect(canManageUsers("EDITOR")).toBe(false);
  });

  it("VIEWER só consulta e baixa", () => {
    expect(canMutateRequests("VIEWER")).toBe(false);
    expect(canMutateEvents("VIEWER")).toBe(false);
    expect(canMutateMinistries("VIEWER")).toBe(false);
    expect(canMutateTemplates("VIEWER")).toBe(false);
    expect(canMutateFiles("VIEWER")).toBe(false);
    expect(canDownloadFiles("VIEWER")).toBe(true);
    expect(canManageUsers("VIEWER")).toBe(false);
  });
});
