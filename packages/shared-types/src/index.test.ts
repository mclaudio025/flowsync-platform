import { describe, expect, it } from "vitest";
import {
  AgentBookingRequestSchema,
  AgentOperationStatusSchema,
  WhiteLabelBrandSchema,
  createErrorEnvelope,
  createSuccessEnvelope,
} from "./index.js";

describe("@flowsync/shared-types", () => {
  it("builds standard success and error envelopes", () => {
    const ok = createSuccessEnvelope({ status: "ok" }, "req-123");
    expect(ok).toEqual({
      success: true,
      data: { status: "ok" },
      meta: { request_id: "req-123", api_version: "v1" },
    });

    const err = createErrorEnvelope(
      "SLOT_UNAVAILABLE",
      "Horário indisponível",
      "req-456",
    );
    expect(err.success).toBe(false);
    expect(err.error.code).toBe("SLOT_UNAVAILABLE");
    expect(err.meta.request_id).toBe("req-456");
  });

  it("validates all STF-001 section 13 agent operation states", () => {
    const states = [
      "pending",
      "validated",
      "awaiting_confirmation",
      "processing",
      "succeeded",
      "rejected",
      "cancelled",
      "failed",
      "expired",
    ];
    for (const state of states) {
      expect(AgentOperationStatusSchema.parse(state)).toBe(state);
    }
  });

  it("rejects invalid hex colors in white-label branding", () => {
    const invalid = WhiteLabelBrandSchema.safeParse({
      displayName: "Barbearia Teste",
      shortName: "Barbearia",
      category: "HairSalon",
      brandPrimary: "red; background:url(evil)",
    });
    expect(invalid.success).toBe(false);
  });

  it("validates agent booking request payload", () => {
    const parsed = AgentBookingRequestSchema.parse({
      service_id: "550e8400-e29b-41d4-a716-446655440000",
      starts_at: "2026-12-05T15:00:00Z",
      customer_name: "Maria Silva",
      customer_phone: "+5585999990000",
    });
    expect(parsed.customer_name).toBe("Maria Silva");
  });
});
