import crypto from "node:crypto";
import type { AgentScope, PublicService } from "@flowsync/shared-types";

export interface AgentCredentialRecord {
  integrationId: string;
  organizationId: string;
  organizationSlug: string;
  provider: string;
  credentialHash: string;
  scopes: AgentScope[];
  status: "active" | "revoked" | "suspended";
}

export function hashAgentCredential(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}

export interface StoredIdempotencyRecord {
  payloadHash: string;
  statusCode: number;
  responseBody: unknown;
}

export const DEMO_ORG_ID = "11111111-1111-4111-8111-111111111111";
export const DEMO_ORG_SLUG = "barberflow-demo";

export const PETSHOP_DEMO_ORG_ID = "22222222-2222-4222-8222-222222222222";
export const PETSHOP_DEMO_ORG_SLUG = "petcare-demo";

export const DEMO_PUBLIC_SERVICES: PublicService[] = [
  {
    id: "550e8400-e29b-41d4-a716-446655440010",
    name: "Corte Masculino Tradicional",
    description: "Corte personalizado com lavagem e finalização.",
    durationMinutes: 40,
    priceCents: 4500,
    currency: "BRL",
    requiresDeposit: false,
  },
  {
    id: "550e8400-e29b-41d4-a716-446655440011",
    name: "Corte + Barba Completa",
    description: "Corte, alinhamento de barba com toalha quente e hidratação.",
    durationMinutes: 60,
    priceCents: 7500,
    currency: "BRL",
    requiresDeposit: true,
    depositCents: 2000,
  },
];

/**
 * Sprint 0 in-memory store for contract validation and automated testing.
 * Sprint 1/4 will replace this adapter with Supabase PostgreSQL queries via repository interfaces.
 */
export class InMemoryAgentStore {
  private readonly credentialsByHash = new Map<string, AgentCredentialRecord>();
  private readonly idempotencyRecords = new Map<string, StoredIdempotencyRecord>();
  private readonly verifiedDomains = new Set<string>([
    "localhost",
    "flowsync.local",
    "barberflow-demo.flowsync.local",
  ]);

  registerCredential(rawToken: string, record: Omit<AgentCredentialRecord, "credentialHash">) {
    const credentialHash = hashAgentCredential(rawToken);
    this.credentialsByHash.set(credentialHash, { ...record, credentialHash });
  }

  findCredential(rawToken: string): AgentCredentialRecord | undefined {
    const record = this.credentialsByHash.get(hashAgentCredential(rawToken));
    if (!record || record.status !== "active") return undefined;
    return record;
  }

  isDomainAllowed(domain: string): boolean {
    const normalized = domain.trim().toLowerCase();
    return this.verifiedDomains.has(normalized);
  }

  getIdempotency(
    organizationId: string,
    idempotencyKey: string,
  ): StoredIdempotencyRecord | undefined {
    return this.idempotencyRecords.get(`${organizationId}:${idempotencyKey}`);
  }

  setIdempotency(
    organizationId: string,
    idempotencyKey: string,
    record: StoredIdempotencyRecord,
  ): void {
    this.idempotencyRecords.set(`${organizationId}:${idempotencyKey}`, record);
  }
}
