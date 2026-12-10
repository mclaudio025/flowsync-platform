import { describe, expect, it } from "vitest";
import {
  canAssignRole,
  hasRequiredRole,
  hasRequiredScopes,
  resolveTenantFromHost,
} from "./index.js";

describe("@flowsync/tenant-context", () => {
  it("resolves tenant subdomains against configurable base domain", () => {
    expect(
      resolveTenantFromHost("barbeariajoao.fsync.app:443", "fsync.app"),
    ).toEqual({
      kind: "subdomain",
      host: "barbeariajoao.fsync.app",
      slug: "barbeariajoao",
    });
  });

  it("treats reserved subdomains and root domains as platform_root", () => {
    expect(resolveTenantFromHost("api.fsync.app", "fsync.app")).toEqual({
      kind: "platform_root",
      host: "api.fsync.app",
    });
    expect(resolveTenantFromHost("localhost:3000", "fsync.app")).toEqual({
      kind: "platform_root",
      host: "localhost",
    });
  });

  it("resolves verified custom domains cleanly", () => {
    expect(
      resolveTenantFromHost("www.belezaadelaide.com.br", "fsync.app"),
    ).toEqual({
      kind: "custom_domain",
      host: "www.belezaadelaide.com.br",
      domain: "www.belezaadelaide.com.br",
    });
  });

  it("rejects malformed host headers", () => {
    expect(
      resolveTenantFromHost("evil host/path", "fsync.app").kind,
    ).toBe("invalid");
  });

  it("enforces privilege escalation rules and agent scopes", () => {
    expect(canAssignRole("admin", "owner")).toBe(false);
    expect(canAssignRole("admin", "manager")).toBe(true);
    expect(canAssignRole("owner", "owner")).toBe(true);
    expect(hasRequiredRole("member", ["owner", "admin"])).toBe(false);
    expect(
      hasRequiredScopes(
        ["business:read", "catalog:read"],
        ["business:read", "bookings:write"],
      ),
    ).toBe(false);
    expect(
      hasRequiredScopes(
        ["business:read", "bookings:write"],
        ["business:read", "bookings:write"],
      ),
    ).toBe(true);
  });
});
