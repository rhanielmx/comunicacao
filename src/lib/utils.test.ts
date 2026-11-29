import { describe, expect, it } from "vitest";

import { cn } from "./utils";

describe("cn", () => {
  it("mescla classes condicionais e remove conflitos do Tailwind", () => {
    expect(cn("px-2", false && "px-4", "text-body")).toBe("px-2 text-body");
    expect(cn("text-body text-on-dark")).toBe("text-body text-on-dark");
    expect(cn("text-small text-on-dark-muted")).toBe(
      "text-small text-on-dark-muted",
    );
  });
});
