import { describe, expect, it, vi } from "vitest";
import { AgentGatewayAdapter, FLOWSYNC_MCP_TOOLS } from "./index.js";

describe("@flowsync/mcp-server adapter", () => {
  it("exposes non-administrative tools mapped strictly to Agent Gateway REST endpoints", () => {
    const names = FLOWSYNC_MCP_TOOLS.map((t) => t.name);
    expect(names).toEqual([
      "flowsync.get_capabilities",
      "flowsync.list_services",
      "flowsync.create_booking",
    ]);
    expect(
      FLOWSYNC_MCP_TOOLS.every((t) => t.endpointPath.startsWith("/api/v1/agent/")),
    ).toBe(true);
  });

  it("forwards authorization and idempotency headers to REST Agent Gateway", async () => {
    const mockFetch = vi.fn(async () =>
      new Response(JSON.stringify({ success: true, data: { status: "succeeded" } }), {
        status: 201,
        headers: { "Content-Type": "application/json" },
      }),
    ) as unknown as typeof fetch;

    const adapter = new AgentGatewayAdapter({
      apiBaseUrl: "http://api.local:4000",
      agentToken: "fs_agt_secret",
      fetchImpl: mockFetch,
    });

    const result = await adapter.createBooking(
      {
        service_id: "550e8400-e29b-41d4-a716-446655440010",
        starts_at: "2026-12-06T15:00:00Z",
        customer_name: "João Silva",
        customer_phone: "+5585999990000",
      },
      "idem-mcp-0001",
    );

    expect(result.status).toBe(201);
    expect(mockFetch).toHaveBeenCalledWith(
      "http://api.local:4000/api/v1/agent/bookings",
      expect.objectContaining({
        method: "POST",
        headers: expect.objectContaining({
          Authorization: "Bearer fs_agt_secret",
          "Idempotency-Key": "idem-mcp-0001",
        }),
      }),
    );
  });
});
