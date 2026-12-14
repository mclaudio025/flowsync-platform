import { NextResponse } from "next/server";
import { resolvePublicBusinessPage } from "@/lib/directory";
import { resolveStorefrontLive } from "@/lib/tenant";

const PNG_ICONS = [
  {
    src: "/icon-192.png",
    sizes: "192x192",
    type: "image/png",
    purpose: "any",
  },
  {
    src: "/icon-512.png",
    sizes: "512x512",
    type: "image/png",
    purpose: "any",
  },
  {
    src: "/icon-512.png",
    sizes: "512x512",
    type: "image/png",
    purpose: "maskable",
  },
];

export async function GET(request: Request) {
  const url = new URL(request.url);
  const slugParam = url.searchParams.get("slug")?.trim().toLowerCase();
  const host = request.headers.get("host");

  // Per-business white-label PWA manifest for /p/[slug]
  if (slugParam) {
    const biz = await resolvePublicBusinessPage(slugParam, host);
    if (!biz || !biz.brand.pwaEnabled) {
      return NextResponse.json(
        { error: "PWA disabled or organization not found" },
        { status: 404 },
      );
    }

    const manifest = {
      id: `/p/${biz.slug}`,
      name: biz.brand.displayName,
      short_name: biz.brand.shortName.slice(0, 14),
      description: biz.brand.description,
      start_url: `/p/${biz.slug}?source=pwa`,
      scope: `/p/${biz.slug}`,
      display: "standalone",
      orientation: "portrait",
      prefer_related_applications: false,
      background_color:
        biz.themePreset === "dark_luxury" ? "#0B0D12" : "#F7F9FC",
      theme_color: biz.brand.brandPrimary || "#3157D5",
      lang: "pt-BR",
      categories: ["business", "lifestyle"],
      icons: PNG_ICONS,
    };

    return new NextResponse(JSON.stringify(manifest, null, 2), {
      status: 200,
      headers: {
        "Content-Type": "application/manifest+json; charset=utf-8",
        "Cache-Control": "public, max-age=300",
      },
    });
  }

  const tenant = await resolveStorefrontLive(host);

  if (tenant.resolutionKind === "platform_root") {
    const rootManifest = {
      id: "/",
      name: "FlowSyncApps — Mapa de Profissionais",
      short_name: "FlowSyncApps",
      description:
        "Encontre no mapa profissionais indicados no seu bairro com orçamento no WhatsApp e agendamento online.",
      start_url: "/profissionais?source=pwa",
      scope: "/",
      display: "standalone",
      orientation: "portrait",
      prefer_related_applications: false,
      background_color: "#0B1014",
      theme_color: "#0B1014",
      lang: "pt-BR",
      categories: ["business", "lifestyle", "navigation"],
      shortcuts: [
        {
          name: "Mapa de Profissionais",
          short_name: "Mapa",
          url: "/profissionais?source=pwa",
          icons: [{ src: "/icon-192.png", sizes: "192x192", type: "image/png" }],
        },
        {
          name: "Painel do Profissional",
          short_name: "Painel",
          url: "/admin?source=pwa",
          icons: [{ src: "/icon-192.png", sizes: "192x192", type: "image/png" }],
        },
      ],
      icons: PNG_ICONS,
    };

    return new NextResponse(JSON.stringify(rootManifest, null, 2), {
      status: 200,
      headers: {
        "Content-Type": "application/manifest+json; charset=utf-8",
        "Cache-Control": "public, max-age=300",
      },
    });
  }

  if (!tenant.brand.pwaEnabled) {
    return NextResponse.json(
      { error: "PWA disabled for this organization" },
      { status: 404 },
    );
  }

  const manifest = {
    id: "/",
    name: tenant.brand.displayName,
    short_name: tenant.brand.shortName.slice(0, 14),
    description: tenant.brand.description,
    start_url: "/?source=pwa",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color:
      tenant.themePreset === "dark_luxury" ? "#0B0D12" : "#F7F9FC",
    theme_color: tenant.brand.brandPrimary,
    lang: "pt-BR",
    categories: ["business", "lifestyle"],
    icons: PNG_ICONS,
  };

  return new NextResponse(JSON.stringify(manifest, null, 2), {
    status: 200,
    headers: {
      "Content-Type": "application/manifest+json; charset=utf-8",
      "Cache-Control": "public, max-age=300",
    },
  });
}
