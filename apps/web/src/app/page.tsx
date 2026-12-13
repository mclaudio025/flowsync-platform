import { headers } from "next/headers";
import { FlowSyncLanding } from "@/components/landing/FlowSyncLanding";
import { BookingAppShell } from "@/components/storefront/BookingAppShell";
import { buildSchemaOrgJsonLd, resolveStorefrontLive } from "@/lib/tenant";

export default async function RootPage() {
  const headerStore = await headers();
  const host = headerStore.get("host") ?? "localhost:3000";
  const proto = headerStore.get("x-forwarded-proto") ?? "http";
  const origin = `${proto}://${host}`;
  const tenant = await resolveStorefrontLive(host);

  // Platform root domain (flowsyncapps.com.br / localhost:3000) renders the commercial landing page
  if (tenant.resolutionKind === "platform_root") {
    const supportWhatsapp =
      process.env.SUPPORT_WHATSAPP ?? process.env.NEXT_PUBLIC_SUPPORT_WHATSAPP;
    return <FlowSyncLanding supportWhatsapp={supportWhatsapp} />;
  }

  // Tenant subdomain or custom domain renders the white-label PWA booking app + Muse JSON-LD
  const jsonLd = buildSchemaOrgJsonLd(tenant, origin);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <BookingAppShell
        slug={tenant.slug}
        displayName={tenant.brand.displayName}
        shortName={tenant.brand.shortName}
        description={
          tenant.brand.description ??
          "Agendamento online instantâneo pelo app PWA ou por agentes de IA."
        }
        address={tenant.brand.address ?? "Atendimento presencial"}
        openingHours={tenant.openingHours}
        brandPrimary={tenant.brand.brandPrimary}
        themePreset={tenant.themePreset}
        businessCategory={tenant.brand.category}
        pwaEnabled={tenant.brand.pwaEnabled}
        initialServices={tenant.catalogServices}
        initialProfessionals={tenant.professionals}
      />
    </>
  );
}
