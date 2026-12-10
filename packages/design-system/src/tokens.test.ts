import { describe, expect, it } from "vitest";
import {
  FLOWSYNC_TOKENS,
  buildTenantCssVariables,
  sanitizeHexColor,
} from "./tokens.js";

describe("@flowsync/design-system tokens", () => {
  it("falls back safely when invalid colors are supplied", () => {
    expect(sanitizeHexColor("not-a-color", FLOWSYNC_TOKENS.primary)).toBe(
      "#3157D5",
    );
    expect(
      sanitizeHexColor("#112233; color:red", FLOWSYNC_TOKENS.primary),
    ).toBe("#3157D5");
  });

  it("generates tenant CSS variables including darkened primary", () => {
    const vars = buildTenantCssVariables({
      brandPrimary: "#2563eb",
      brandSecondary: "#0d9488",
    });
    expect(vars["--fs-primary"]).toBe("#2563EB");
    expect(vars["--fs-secondary"]).toBe("#0D9488");
    expect(vars["--fs-primary-dark"]).toMatch(/^#[0-9A-F]{6}$/);
  });
});
