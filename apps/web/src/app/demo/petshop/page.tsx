import type { Metadata } from "next";
import { headers } from "next/headers";
import { BookingAppShell } from "@/components/storefront/BookingAppShell";
import {
  buildSchemaOrgJsonLd,
  resolveStorefrontBySlugLive,
} from "@/lib/tenant";

export const metadata: Metadata = {
  title: "PetCare Banho & Tosa — App PWA Demo | FlowSyncApps",
  description:
    "Demonstração ao vivo do aplicativo PWA white-label para Pet Shop e Banho & Tosa conectado ao Meta Muse.",
};

export default async function PetShopDemoPage() {
  const headerStore = await headers();
  const host = headerStore.get("host") ?? "localhost:3010";
  const proto = headerStore.get("x-forwarded-proto") ?? "http";
  const origin = `${proto}://${host}`;
  const tenant = await resolveStorefrontBySlugLive("petcare-demo", host);
  const jsonLd = buildSchemaOrgJsonLd(tenant, `${origin}/demo/petshop`);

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
          "Banho, tosa na tesoura e bem-estar pet com agendamento instantâneo."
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
