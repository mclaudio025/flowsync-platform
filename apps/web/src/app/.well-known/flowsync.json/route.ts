import { NextResponse } from "next/server";
import { DiscoveryManifestSchema } from "@flowsync/shared-types";
import { resolveStorefrontLive } from "@/lib/tenant";

export async function GET(request: Request) {
  const host = request.headers.get("host") ?? "localhost:3000";
  const proto = request.headers.get("x-forwarded-proto") ?? "http";
  const origin = `${proto}://${host}`;
  const tenant = await resolveStorefrontLive(host);
  const apiBase =
    process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

  const payload = DiscoveryManifestSchema.parse({
    schema_version: "1.0",
    platform: "flowsync",
    organization: {
      slug: tenant.slug,
      display_name: tenant.brand.displayName,
      category: tenant.brand.category,
      timezone: tenant.brand.timezone,
      booking_url: `${origin}/#agendamento`,
    },
    endpoints: {
      api_base_url: `${apiBase}/api/v1`,
      openapi_url: `${apiBase}/docs/json`,
      mcp_endpoint: `${apiBase}/api/v1/agent/capabilities`,
      llms_txt_url: `${origin}/llms.txt`,
    },
    capabilities: [
      "public.business_profile",
      "public.services",
      "public.availability",
      "agent.create_booking",
      "agent.payment_handoff_human_approval",
      "pwa.white_label",
    ],
    authentication: {
      agent_methods: ["bearer_api_key", "oauth2"],
      human_approval_for_payments: true,
    },
  });

  return NextResponse.json(payload, {
    headers: {
      "Cache-Control": "public, max-age=300",
    },
  });
}
