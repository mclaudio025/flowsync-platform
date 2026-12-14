import type {
  FeaturedTier,
  Professional,
  PublicService,
  PublicStorefrontPayload,
  ServiceItem,
  ServiceMode,
  StorefrontThemePreset,
  WhiteLabelBrand,
} from "@flowsync/shared-types";
import { resolveTenantFromHost } from "@flowsync/tenant-context";

export interface ResolvedTenantStorefront {
  slug: string;
  host: string;
  resolutionKind: "platform_root" | "subdomain" | "custom_domain" | "invalid";
  source: "api" | "fallback";
  themePreset: StorefrontThemePreset;
  neighborhood?: string | null;
  serviceNeighborhoods?: string[];
  latitude?: number | null;
  longitude?: number | null;
  hideExactAddress?: boolean;
  visitFeeLabel?: string | null;
  availableThisWeek?: boolean;
  isolateStorefront?: boolean;
  serviceMode?: ServiceMode;
  featuredTier?: FeaturedTier;
  indicationsCount?: number;
  ratingAvg?: number;
  reviewsCount?: number;
  highlightQuote?: string | null;
  galleryPhotos?: string[];
  brand: WhiteLabelBrand;
  services: PublicService[];
  catalogServices: ServiceItem[];
  professionals: Professional[];
  openingHours: string[];
}

const DEMO_ORG_ID = "11111111-1111-4111-8111-111111111111";

const FALLBACK_CATALOG_SERVICES: ServiceItem[] = [
  {
    id: "550e8400-e29b-41d4-a716-446655440010",
    organization_id: DEMO_ORG_ID,
    name: "Corte Masculino Clássico",
    category: "Corte",
    description: "Corte na tesoura ou máquina com lavagem e finalização.",
    duration_minutes: 40,
    price_cents: 5000,
    currency: "BRL",
    requires_deposit: false,
    deposit_cents: null,
    active: true,
    created_at: "2026-12-04T00:00:00.000Z",
  },
  {
    id: "550e8400-e29b-41d4-a716-446655440011",
    organization_id: DEMO_ORG_ID,
    name: "Corte + Barba Premium",
    category: "Combo",
    description: "Degradê navalhado + barba terapia com toalha quente e óleo.",
    duration_minutes: 60,
    price_cents: 8500,
    currency: "BRL",
    requires_deposit: true,
    deposit_cents: 2500,
    active: true,
    created_at: "2026-12-04T00:00:00.000Z",
  },
  {
    id: "550e8400-e29b-41d4-a716-446655440012",
    organization_id: DEMO_ORG_ID,
    name: "Barba Terapia",
    category: "Barba",
    description: "Alinhamento preciso na navalha com vapor de ozônio e balm.",
    duration_minutes: 30,
    price_cents: 4000,
    currency: "BRL",
    requires_deposit: false,
    deposit_cents: null,
    active: true,
    created_at: "2026-12-04T00:00:00.000Z",
  },
  {
    id: "550e8400-e29b-41d4-a716-446655440013",
    organization_id: DEMO_ORG_ID,
    name: "Degradê Navalhado",
    category: "Corte",
    description: "Fade preciso com acabamento limpo e pomada modeladora.",
    duration_minutes: 45,
    price_cents: 5500,
    currency: "BRL",
    requires_deposit: false,
    deposit_cents: null,
    active: true,
    created_at: "2026-12-04T00:00:00.000Z",
  },
  {
    id: "550e8400-e29b-41d4-a716-446655440014",
    organization_id: DEMO_ORG_ID,
    name: "Hidratação & Visagismo",
    category: "Cuidados",
    description: "Tratamento capilar restaurador com consultoria de estilo.",
    duration_minutes: 50,
    price_cents: 7000,
    currency: "BRL",
    requires_deposit: false,
    deposit_cents: null,
    active: true,
    created_at: "2026-12-04T00:00:00.000Z",
  },
];

const FALLBACK_PROFESSIONALS: Professional[] = [
  {
    id: "660e8400-e29b-41d4-a716-446655440001",
    organization_id: DEMO_ORG_ID,
    name: "Rafael Costa",
    specialty: "Master Barber • Corte & Barba",
    avatar_color: "#C99746",
    work_start_hour: 8,
    work_end_hour: 19,
    active: true,
    created_at: "2026-12-04T00:00:00.000Z",
  },
  {
    id: "660e8400-e29b-41d4-a716-446655440002",
    organization_id: DEMO_ORG_ID,
    name: "Lucas Mendes",
    specialty: "Especialista em Degradê & Navalha",
    avatar_color: "#3157D5",
    work_start_hour: 8,
    work_end_hour: 19,
    active: true,
    created_at: "2026-12-04T00:00:00.000Z",
  },
  {
    id: "660e8400-e29b-41d4-a716-446655440003",
    organization_id: DEMO_ORG_ID,
    name: "Carla Nogueira",
    specialty: "Visagismo & Terapia Capilar",
    avatar_color: "#15A6A0",
    work_start_hour: 9,
    work_end_hour: 18,
    active: true,
    created_at: "2026-12-04T00:00:00.000Z",
  },
];

function mapServiceItemsToPublic(items: ServiceItem[]): PublicService[] {
  return items.map((s) => ({
    id: s.id,
    name: s.name,
    description: s.description ?? undefined,
    durationMinutes: s.duration_minutes,
    priceCents: s.price_cents,
    currency: s.currency,
    requiresDeposit: s.requires_deposit,
    depositCents: s.deposit_cents ?? undefined,
  }));
}

export function formatBrl(cents: number): string {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(cents / 100);
}

function resolveEffectiveBaseDomain(rawHost: string | null | undefined): string {
  const normalizedHost = (rawHost ?? "").split(",")[0]?.trim().toLowerCase().replace(/:\d+$/, "") ?? "";
  if (normalizedHost === "flowsync.local" || normalizedHost.endsWith(".flowsync.local")) {
    return "flowsync.local";
  }

  const runtimeBase = process.env.PLATFORM_BASE_DOMAIN?.trim();
  if (runtimeBase && !runtimeBase.includes(",") && !runtimeBase.includes("SEU-DOMINIO")) {
    return runtimeBase;
  }

  const buildBase = process.env.NEXT_PUBLIC_PLATFORM_BASE_DOMAIN?.trim();
  if (buildBase && !buildBase.includes(",") && !buildBase.includes("SEU-DOMINIO")) {
    return buildBase;
  }

  return "flowsyncapps.com.br";
}

/**
 * Synchronous fallback tenant resolver for offline dev/build and unit testing.
 */
export function resolveStorefrontForHost(
  rawHost: string | null | undefined,
): ResolvedTenantStorefront {
  const baseDomain = resolveEffectiveBaseDomain(rawHost);
  const resolution = resolveTenantFromHost(rawHost, baseDomain);

  const slug =
    resolution.kind === "subdomain"
      ? resolution.slug
      : resolution.kind === "custom_domain"
        ? resolution.domain.replace(/^www\./, "").split(".")[0] ||
          "estabelecimento"
        : "barberflow-demo";

  const isCustomOrSubdomain =
    resolution.kind === "subdomain" || resolution.kind === "custom_domain";

  const displayName = isCustomOrSubdomain
    ? slug
        .split("-")
        .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
        .join(" ")
    : "BarberFlow Studio";

  return {
    slug,
    host: resolution.host || "localhost:3000",
    resolutionKind: resolution.kind,
    source: "fallback",
    themePreset: "dark_luxury",
    brand: {
      displayName,
      shortName: displayName.slice(0, 18),
      description:
        "Agendamento online instantâneo pelo app PWA ou pelo seu assistente de IA (Meta Muse).",
      category: "HairSalon",
      brandPrimary: "#C99746",
      brandSecondary: "#15A6A0",
      pwaEnabled: true,
      timezone: "America/Fortaleza",
      phone: "+55 85 99999-0000",
      city: "Fortaleza",
      state: "CE",
      address: "Av. Santos Dumont, 1200 — Fortaleza, CE",
    },
    services: mapServiceItemsToPublic(FALLBACK_CATALOG_SERVICES),
    catalogServices: FALLBACK_CATALOG_SERVICES,
    professionals: FALLBACK_PROFESSIONALS,
    openingHours: ["Mo-Fr 08:00-19:00", "Sa 09:00-17:00"],
  };
}

function getLiveApiCandidates(rawHost: string | null | undefined): string[] {
  const candidates: string[] = [];
  const add = (val: string | undefined) => {
    const clean = val?.trim().replace(/\/$/, "");
    if (
      clean &&
      /^https?:\/\//i.test(clean) &&
      !clean.includes(",") &&
      !clean.includes("SEU-DOMINIO") &&
      !candidates.includes(clean)
    ) {
      candidates.push(clean);
    }
  };
  add(process.env.INTERNAL_API_URL);
  add(process.env.NEXT_PUBLIC_API_URL);
  const host = (rawHost ?? "").split(",")[0]?.trim().toLowerCase() ?? "";
  if (host.includes("flowsyncapps.com.br") || process.env.NODE_ENV === "production") {
    add("https://api.flowsyncapps.com.br");
  }
  add("http://localhost:4000");
  return candidates;
}

/**
 * Live Sprint 1+2 tenant resolver: queries apps/api for both white-label branding
 * and Business Core catalog (services + professionals) using the trusted Host header.
 */
export async function resolveStorefrontLive(
  rawHost: string | null | undefined,
): Promise<ResolvedTenantStorefront> {
  const fallback = resolveStorefrontForHost(rawHost);

  for (const apiUrl of getLiveApiCandidates(rawHost)) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(
        () => controller.abort(),
        apiUrl.startsWith("http://flowsync") ? 2000 : 5000,
      );
      const response = await fetch(
        `${apiUrl}/api/v1/public/resolve?host=${encodeURIComponent(fallback.host)}`,
        { cache: "no-store", signal: controller.signal },
      );
      clearTimeout(timeout);

      if (response.status === 404) return fallback;
      if (!response.ok) continue;
      const envelope = (await response.json()) as {
        success?: boolean;
        data?: { storefront?: PublicStorefrontPayload };
      };
      const sf = envelope.data?.storefront;
      if (!envelope.success || !sf) return fallback;

      let catalogServices = fallback.catalogServices;
      let professionals = fallback.professionals;

      try {
        const catRes = await fetch(
          `${apiUrl}/api/v1/public/businesses/${encodeURIComponent(sf.slug)}/catalog`,
          { cache: "no-store" },
        );
        if (catRes.ok) {
          const catJson = (await catRes.json()) as {
            success?: boolean;
            data?: { services?: ServiceItem[]; professionals?: Professional[] };
          };
          if (catJson.success && catJson.data?.services) {
            catalogServices = catJson.data.services;
          }
          if (catJson.success && catJson.data?.professionals) {
            professionals = catJson.data.professionals;
          }
        }
      } catch {
        // Keep fallback catalog if catalog fetch times out
      }

      const fullAddress = [sf.address_line, sf.city, sf.state]
        .filter(Boolean)
        .join(" — ");

      return {
        ...fallback,
        slug: sf.slug,
        source: "api",
        themePreset: sf.theme_preset ?? "dark_luxury",
        brand: {
          displayName: sf.display_name,
          shortName: sf.display_name.slice(0, 18),
          description: sf.description ?? fallback.brand.description,
          category: sf.business_category,
          brandPrimary: sf.brand_primary,
          brandSecondary: sf.brand_secondary,
          logoUrl: sf.logo_url ?? undefined,
          pwaEnabled: sf.pwa_enabled,
          timezone: sf.timezone,
          phone: sf.phone ?? fallback.brand.phone,
          city: sf.city ?? fallback.brand.city,
          state: sf.state ?? fallback.brand.state,
          address: fullAddress || fallback.brand.address,
        },
        services: mapServiceItemsToPublic(catalogServices),
        catalogServices,
        professionals,
      };
    } catch {
      // Try next API candidate
    }
  }

  return fallback;
}

export async function resolveStorefrontBySlugLive(
  slug: string,
  rawHost: string | null | undefined,
): Promise<ResolvedTenantStorefront> {
  const apiUrl = (
    process.env.INTERNAL_API_URL ??
    process.env.NEXT_PUBLIC_API_URL ??
    "http://localhost:4000"
  ).replace(/\/$/, "");

  const isPetDemo = slug === "petcare-demo";
  const baseFallback = resolveStorefrontForHost(rawHost);

  const fallback: ResolvedTenantStorefront = isPetDemo
    ? {
        ...baseFallback,
        slug: "petcare-demo",
        themePreset: "classic_light",
        brand: {
          displayName: "PetCare Banho & Tosa",
          shortName: "PetCare",
          description:
            "Banho, tosa na tesoura, hidratação e bem-estar pet com agendamento instantâneo pelo app PWA ou pelo Meta Muse.",
          category: "PetStore",
          brandPrimary: "#15A6A0",
          brandSecondary: "#E07A38",
          pwaEnabled: true,
          timezone: "America/Fortaleza",
          phone: "+55 85 98888-1122",
          city: "Fortaleza",
          state: "CE",
          address: "Rua Monsenhor Tabosa, 840 — Fortaleza, CE",
        },
        openingHours: ["Mo-Sa 08:00-18:00"],
      }
    : baseFallback;

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 1500);
    const response = await fetch(
      `${apiUrl}/api/v1/public/resolve?slug=${encodeURIComponent(slug)}`,
      { cache: "no-store", signal: controller.signal },
    );
    clearTimeout(timeout);

    if (!response.ok) return fallback;
    const envelope = (await response.json()) as {
      success?: boolean;
      data?: { storefront?: PublicStorefrontPayload };
    };
    const sf = envelope.data?.storefront;
    if (!envelope.success || !sf) return fallback;

    let catalogServices = fallback.catalogServices;
    let professionals = fallback.professionals;

    try {
      const catRes = await fetch(
        `${apiUrl}/api/v1/public/businesses/${encodeURIComponent(sf.slug)}/catalog`,
        { cache: "no-store" },
      );
      if (catRes.ok) {
        const catJson = (await catRes.json()) as {
          success?: boolean;
          data?: { services?: ServiceItem[]; professionals?: Professional[] };
        };
        if (catJson.success && catJson.data?.services) {
          catalogServices = catJson.data.services;
        }
        if (catJson.success && catJson.data?.professionals) {
          professionals = catJson.data.professionals;
        }
      }
    } catch {
      // Keep fallback catalog on timeout
    }

    const fullAddress = [sf.address_line, sf.city, sf.state]
      .filter(Boolean)
      .join(" — ");

    return {
      ...fallback,
      slug: sf.slug,
      source: "api",
      themePreset: sf.theme_preset ?? fallback.themePreset,
      brand: {
        displayName: sf.display_name,
        shortName: sf.display_name.slice(0, 18),
        description: sf.description ?? fallback.brand.description,
        category: sf.business_category,
        brandPrimary: sf.brand_primary,
        brandSecondary: sf.brand_secondary,
        logoUrl: sf.logo_url ?? undefined,
        pwaEnabled: sf.pwa_enabled,
        timezone: sf.timezone,
        phone: sf.phone ?? fallback.brand.phone,
        city: sf.city ?? fallback.brand.city,
        state: sf.state ?? fallback.brand.state,
        address: fullAddress || fallback.brand.address,
      },
      services: mapServiceItemsToPublic(catalogServices),
      catalogServices,
      professionals,
    };
  } catch {
    return fallback;
  }
}

export function buildSchemaOrgJsonLd(
  tenant: ResolvedTenantStorefront,
  origin: string,
) {
  return {
    "@context": "https://schema.org",
    "@type": tenant.brand.category,
    name: tenant.brand.displayName,
    description: tenant.brand.description,
    url: origin,
    telephone: tenant.brand.phone,
    address: {
      "@type": "PostalAddress",
      streetAddress: tenant.brand.address,
      addressLocality: tenant.brand.city,
      addressRegion: tenant.brand.state,
      addressCountry: "BR",
    },
    openingHours: tenant.openingHours,
    hasOfferCatalog: {
      "@type": "OfferCatalog",
      name: "Serviços Disponíveis",
      itemListElement: tenant.services.map((service) => ({
        "@type": "Offer",
        itemOffered: {
          "@type": "Service",
          name: service.name,
          description: service.description,
        },
        priceCurrency: service.currency,
        price: (service.priceCents / 100).toFixed(2),
      })),
    },
    potentialAction: {
      "@type": "ReserveAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: `${origin}/#agendamento`,
        actionPlatform: [
          "https://schema.org/DesktopWebPlatform",
          "https://schema.org/MobileWebPlatform",
        ],
      },
      result: {
        "@type": "Reservation",
        name: `Agendamento em ${tenant.brand.displayName}`,
      },
    },
  };
}
