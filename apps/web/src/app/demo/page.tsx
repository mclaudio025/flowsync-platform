import { headers } from "next/headers";
import { BookingAppShell } from "@/components/storefront/BookingAppShell";
import { buildSchemaOrgJsonLd, resolveStorefrontLive } from "@/lib/tenant";

export default async function DemoStorefrontPage() {
  const headerStore = await headers();
  const host = headerStore.get("host") ?? "localhost:3000";
  const proto = headerStore.get("x-forwarded-proto") ?? "http";
  const origin = `${proto}://${host}`;
  const tenant = await resolveStorefrontLive(host);
  const jsonLd = buildSchemaOrgJsonLd(tenant, `${origin}/demo`);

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
