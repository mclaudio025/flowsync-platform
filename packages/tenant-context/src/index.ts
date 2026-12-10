import type { AgentScope, MemberRole } from "@flowsync/shared-types";

export type HostResolution =
  | { kind: "platform_root"; host: string }
  | { kind: "subdomain"; host: string; slug: string }
  | { kind: "custom_domain"; host: string; domain: string }
  | { kind: "invalid"; host: string };

const RESERVED_SUBDOMAINS = new Set([
  "www",
  "api",
  "admin",
  "app",
  "mcp",
  "docs",
  "status",
  "auth",
]);

const VALID_HOSTNAME_RE =
  /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)*$/;

export function normalizeHost(rawHost: string | null | undefined): string {
  if (!rawHost) return "";
  const first = rawHost.split(",")[0]?.trim().toLowerCase() ?? "";
  // Strip optional port (IPv4/hostname:port)
  const withoutPort = first.replace(/:\d+$/, "");
  return withoutPort.replace(/\.$/, "");
}

/**
 * Resolves tenant identity strictly from a trusted Host header (never from arbitrary client query params).
 */
export function resolveTenantFromHost(
  rawHost: string | null | undefined,
  rawBaseDomain = "flowsync.local",
): HostResolution {
  const host = normalizeHost(rawHost);
  const baseDomain = normalizeHost(rawBaseDomain);

  if (!host || !VALID_HOSTNAME_RE.test(host)) {
    return { kind: "invalid", host };
  }

  if (
    host === "localhost" ||
    host === "127.0.0.1" ||
    host === baseDomain ||
    host === `www.${baseDomain}`
  ) {
    return { kind: "platform_root", host };
  }

  const suffix = `.${baseDomain}`;
  if (baseDomain && host.endsWith(suffix)) {
    const candidateSlug = host.slice(0, -suffix.length);
    if (
      !candidateSlug ||
      candidateSlug.includes(".") ||
      RESERVED_SUBDOMAINS.has(candidateSlug)
    ) {
      return { kind: "platform_root", host };
    }
    return { kind: "subdomain", host, slug: candidateSlug };
  }

  if (host.endsWith(".localhost")) {
    const candidateSlug = host.slice(0, -".localhost".length);
    if (
      candidateSlug &&
      !candidateSlug.includes(".") &&
      !RESERVED_SUBDOMAINS.has(candidateSlug)
    ) {
      return { kind: "subdomain", host, slug: candidateSlug };
    }
    return { kind: "platform_root", host };
  }

  return { kind: "custom_domain", host, domain: host };
}

export interface AuthenticatedTenantContext {
  organizationId: string;
  organizationSlug: string;
  actorType: "user" | "agent" | "system";
  actorId: string;
  role?: MemberRole;
  scopes?: AgentScope[];
}

const ROLE_WEIGHT: Record<MemberRole, number> = {
  member: 10,
  manager: 20,
  admin: 30,
  owner: 40,
};

export function hasRequiredRole(
  actualRole: MemberRole | undefined,
  allowedRoles: readonly MemberRole[],
): boolean {
  if (!actualRole) return false;
  return allowedRoles.includes(actualRole);
}

export function canAssignRole(
  actorRole: MemberRole,
  targetRole: MemberRole,
): boolean {
  if (actorRole === "owner") return true;
  if (actorRole === "admin") {
    return targetRole !== "owner";
  }
  return false;
}

export function isHigherOrEqualRole(
  role: MemberRole,
  minimumRole: MemberRole,
): boolean {
  return ROLE_WEIGHT[role] >= ROLE_WEIGHT[minimumRole];
}

export function hasRequiredScopes(
  grantedScopes: readonly string[],
  requiredScopes: readonly AgentScope[],
): boolean {
  const granted = new Set(grantedScopes);
  return requiredScopes.every((scope) => granted.has(scope));
}
