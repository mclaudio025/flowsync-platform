import { NextResponse } from "next/server";
import { resolveStorefrontLive } from "@/lib/tenant";

export async function GET(request: Request) {
  const tenant = await resolveStorefrontLive(request.headers.get("host"));

  if (!tenant.brand.pwaEnabled) {
    return NextResponse.json(
      { error: "PWA disabled for this organization" },
      { status: 404 },
    );
  }

  const manifest = {
    name: tenant.brand.displayName,
    short_name: tenant.brand.shortName,
    description: tenant.brand.description,
    start_url: "/?source=pwa",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#F7F9FC",
    theme_color: tenant.brand.brandPrimary,
    lang: "pt-BR",
    categories: ["business", "lifestyle"],
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any maskable",
      },
    ],
  };

  return new NextResponse(JSON.stringify(manifest, null, 2), {
    status: 200,
    headers: {
      "Content-Type": "application/manifest+json; charset=utf-8",
      "Cache-Control": "public, max-age=300",
    },
  });
}
