import { describe, expect, it } from "vitest";
import { buildApp } from "./app.js";
import {
  DEMO_ORG_ID,
  DEMO_ORG_SLUG,
  InMemoryAgentStore,
} from "./modules/agent-gateway/store.js";

describe("@flowsync/api foundation", () => {
  it("serves healthcheck with x-request-id and standard envelope", async () => {
    const app = await buildApp({ logger: false });
    const res = await app.inject({
      method: "GET",
      url: "/health",
      headers: { "x-request-id": "req-health-1" },
    });

    expect(res.statusCode).toBe(200);
    expect(res.headers["x-request-id"]).toBe("req-health-1");
    const json = res.json();
    expect(json.success).toBe(true);
    expect(json.data.status).toBe("ok");
    expect(json.meta.request_id).toBe("req-health-1");
    await app.close();
  });

  it("exposes OpenAPI 3.1 specification at /docs/json", async () => {
    const app = await buildApp({ logger: false });
    const res = await app.inject({ method: "GET", url: "/docs/json" });
    expect(res.statusCode).toBe(200);
    expect(res.json().openapi).toBe("3.1.0");
    await app.close();
  });

  it("allows CORS preflight PATCH requests for admin settings updates", async () => {
    const app = await buildApp({ logger: false, baseDomain: "flowsyncapps.com.br" });
    const res = await app.inject({
      method: "OPTIONS",
      url: "/api/v1/organizations/test/settings",
      headers: {
        origin: "https://flowsyncapps.com.br",
        "access-control-request-method": "PATCH",
        "access-control-request-headers": "authorization,content-type",
      },
    });
    expect(res.statusCode).toBe(204);
    expect(String(res.headers["access-control-allow-methods"] ?? "")).toContain("PATCH");
    await app.close();
  });

  it("enforces agent authentication, scopes, idempotency, and human approval for deposits", async () => {
    const store = new InMemoryAgentStore();
    store.registerCredential("fs_agt_read_only", {
      integrationId: "int-1",
      organizationId: DEMO_ORG_ID,
      organizationSlug: DEMO_ORG_SLUG,
      provider: "muse",
      scopes: ["business:read", "catalog:read"],
      status: "active",
    });
    store.registerCredential("fs_agt_booking", {
      integrationId: "int-2",
      organizationId: DEMO_ORG_ID,
      organizationSlug: DEMO_ORG_SLUG,
      provider: "muse",
      scopes: ["business:read", "catalog:read", "bookings:write"],
      status: "active",
    });

    const app = await buildApp({ logger: false, agentStore: store });

    // 1. Missing auth -> 401
    const unauth = await app.inject({
      method: "GET",
      url: "/api/v1/agent/capabilities",
    });
    expect(unauth.statusCode).toBe(401);
    expect(unauth.json().error.code).toBe("UNAUTHORIZED");

    // 2. Insufficient scope -> 403 INVALID_SCOPE
    const forbidden = await app.inject({
      method: "POST",
      url: "/api/v1/agent/bookings",
      headers: {
        authorization: "Bearer fs_agt_read_only",
        "idempotency-key": "idem-key-0001",
      },
      payload: {
        service_id: "550e8400-e29b-41d4-a716-446655440010",
        starts_at: "2026-12-06T15:00:00Z",
        customer_name: "Ana Paula",
        customer_phone: "+5585999991111",
      },
    });
    expect(forbidden.statusCode).toBe(403);
    expect(forbidden.json().error.code).toBe("INVALID_SCOPE");

    // 3. Valid booking with deposit -> 202 awaiting_confirmation + payment_handoff
    const depositPayload = {
      service_id: "550e8400-e29b-41d4-a716-446655440011",
      starts_at: "2026-12-06T16:00:00Z",
      customer_name: "Carlos Lima",
      customer_phone: "+5585999992222",
    };

    const first = await app.inject({
      method: "POST",
      url: "/api/v1/agent/bookings",
      headers: {
        authorization: "Bearer fs_agt_booking",
        "idempotency-key": "idem-key-deposit-1",
      },
      payload: depositPayload,
    });
    expect(first.statusCode).toBe(202);
    expect(first.json().data.status).toBe("awaiting_confirmation");
    expect(first.json().data.payment_handoff.human_approval_required).toBe(true);

    // 4. Replay with same idempotency key & same payload -> returns exact original operation_id
    const replay = await app.inject({
      method: "POST",
      url: "/api/v1/agent/bookings",
      headers: {
        authorization: "Bearer fs_agt_booking",
        "idempotency-key": "idem-key-deposit-1",
      },
      payload: depositPayload,
    });
    expect(replay.statusCode).toBe(202);
    expect(replay.json().data.operation_id).toBe(first.json().data.operation_id);

    // 5. Same idempotency key with DIFFERENT payload -> 409 IDEMPOTENCY_CONFLICT
    const conflict = await app.inject({
      method: "POST",
      url: "/api/v1/agent/bookings",
      headers: {
        authorization: "Bearer fs_agt_booking",
        "idempotency-key": "idem-key-deposit-1",
      },
      payload: {
        ...depositPayload,
        customer_name: "Outro Cliente",
      },
    });
    expect(conflict.statusCode).toBe(409);
    expect(conflict.json().error.code).toBe("IDEMPOTENCY_CONFLICT");

    await app.close();
  });
});
