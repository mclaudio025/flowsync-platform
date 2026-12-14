import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { BookingAppShell } from "@/components/storefront/BookingAppShell";
import {
  buildEnhancedLocalJsonLd,
  getPublicSiteOrigin,
  resolvePublicBusinessPage,
} from "@/lib/directory";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const headerStore = await headers();
  const host = headerStore.get("host");
  const proto = headerStore.get("x-forwarded-proto");
  const origin = getPublicSiteOrigin(host, proto);
  const tenant = await resolvePublicBusinessPage(slug, host);

  if (!tenant) {
    return {
      title: "Estabelecimento não encontrado | FlowSyncApps",
      robots: { index: false, follow: false },
    };
  }

  const location = [tenant.brand.city, tenant.brand.state]
    .filter(Boolean)
    .join(", ");
  const title = location
    ? `${tenant.brand.displayName} em ${location} | Agende Online`
    : `${tenant.brand.displayName} | Agende Online`;
  const description =
    tenant.brand.description ??
    `Veja horários disponíveis, preços e agende online em ${tenant.brand.displayName} pelo celular ou via Meta Muse.`;
  const canonicalUrl = `${origin}/p/${tenant.slug}`;

  return {
    title,
    description,
    manifest: tenant.brand.pwaEnabled
      ? `/manifest.webmanifest?slug=${encodeURIComponent(tenant.slug)}`
      : undefined,
    appleWebApp: tenant.brand.pwaEnabled
      ? {
          capable: true,
          statusBarStyle: "default",
          title: tenant.brand.shortName,
        }
      : undefined,
    icons: {
      icon: "/icon-192.png",
      apple: "/icon-192.png",
    },
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title,
      description,
      url: canonicalUrl,
      type: "website",
      locale: "pt_BR",
      siteName: "FlowSyncApps",
    },
    robots: {
      index: true,
      follow: true,
    },
  };
}

export default async function PublicBusinessProfilePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const headerStore = await headers();
  const host = headerStore.get("host");
  const proto = headerStore.get("x-forwarded-proto");
  const origin = getPublicSiteOrigin(host, proto);

  const tenant = await resolvePublicBusinessPage(slug, host);
  if (!tenant) {
    notFound();
  }

  const canonicalUrl = `${origin}/p/${tenant.slug}`;
  const jsonLd = buildEnhancedLocalJsonLd(tenant, canonicalUrl);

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
          `Agendamento online em ${tenant.brand.displayName} pelo celular ou pelo Meta Muse.`
        }
        address={tenant.brand.address ?? "Atendimento agendado"}
        phone={tenant.brand.phone}
        neighborhood={tenant.neighborhood}
        serviceNeighborhoods={tenant.serviceNeighborhoods}
        hideExactAddress={tenant.hideExactAddress}
        visitFeeLabel={tenant.visitFeeLabel}
        availableThisWeek={tenant.availableThisWeek}
        isolateStorefront={tenant.isolateStorefront}
        serviceMode={tenant.serviceMode}
        featuredTier={tenant.featuredTier}
        indicationsCount={tenant.indicationsCount}
        ratingAvg={tenant.ratingAvg}
        highlightQuote={tenant.highlightQuote}
        logoUrl={tenant.brand.logoUrl}
        galleryPhotos={tenant.galleryPhotos}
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
