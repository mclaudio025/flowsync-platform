import type {
  Professional,
  PublicStorefrontPayload,
  ServiceItem,
} from "@flowsync/shared-types";
import type { ResolvedTenantStorefront } from "./tenant";
import { resolveStorefrontForHost } from "./tenant";

export interface DirectoryCategoryMeta {
  slug: string;
  label: string;
  pluralLabel: string;
  schemaCategory: string;
  keywords: string[];
}

export const DIRECTORY_CATEGORIES: readonly DirectoryCategoryMeta[] = [
  {
    slug: "diarista",
    label: "Diarista",
    pluralLabel: "Diaristas e Limpeza Residencial",
    schemaCategory: "ProfessionalService",
    keywords: ["diarista", "faxina", "limpeza", "passadoria", "organizacao"],
  },
  {
    slug: "barbearia",
    label: "Barbearia",
    pluralLabel: "Barbearias",
    schemaCategory: "HairSalon",
    keywords: ["barbearia", "barber", "barba", "degrade"],
  },
  {
    slug: "cabeleireiro",
    label: "Cabeleireiro",
    pluralLabel: "Cabeleireiros e Salões",
    schemaCategory: "HairSalon",
    keywords: ["salao", "cabeleireiro", "escova", "mechas", "cabelo"],
  },
  {
    slug: "petshop",
    label: "Pet Shop",
    pluralLabel: "Pet Shops e Banho & Tosa",
    schemaCategory: "PetStore",
    keywords: ["pet", "banho", "tosa", "cachorro", "gato"],
  },
  {
    slug: "manicure",
    label: "Manicure",
    pluralLabel: "Manicures e Nail Designers",
    schemaCategory: "BeautySalon",
    keywords: ["manicure", "nail", "unha", "pedicure"],
  },
  {
    slug: "estetica",
    label: "Estética",
    pluralLabel: "Clínicas de Estética",
    schemaCategory: "BeautySalon",
    keywords: ["estetica", "facial", "drenagem", "sobrancelha"],
  },
  {
    slug: "psicologo",
    label: "Psicólogo & Saúde",
    pluralLabel: "Psicólogos e Profissionais de Saúde",
    schemaCategory: "MedicalBusiness",
    keywords: ["psicologo", "terapia", "clinica", "dentista", "saude", "nutricionista"],
  },
  {
    slug: "advogado",
    label: "Advogado & Consultoria",
    pluralLabel: "Advogados e Consultores",
    schemaCategory: "LegalService",
    keywords: ["advogado", "juridico", "oab", "direito", "consultoria"],
  },
  {
    slug: "autonomo",
    label: "Autônomo & Técnico",
    pluralLabel: "Autônomos e Prestadores Técnicos",
    schemaCategory: "ProfessionalService",
    keywords: ["eletricista", "tecnico", "encanador", "marido de aluguel", "autonomo"],
  },
] as const;

export function slugifyPath(value: string | null | undefined): string {
  return (value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function titleCaseFromSlug(slug: string): string {
  return slug
    .split("-")
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

export function findCategoryMetaBySlug(
  slug: string,
): DirectoryCategoryMeta | undefined {
  const normalized = slugifyPath(slug);
  return DIRECTORY_CATEGORIES.find((c) => c.slug === normalized);
}

export function inferCategorySlugForBusiness(
  business: Pick<
    PublicStorefrontPayload,
    "business_category" | "display_name" | "description"
  >,
): string {
  const haystack = slugifyPath(
    `${business.display_name} ${business.description ?? ""}`,
  );
  for (const cat of DIRECTORY_CATEGORIES) {
    if (cat.keywords.some((kw) => haystack.includes(slugifyPath(kw)))) {
      return cat.slug;
    }
  }
  const bySchema = DIRECTORY_CATEGORIES.find(
    (c) =>
      c.schemaCategory.toLowerCase() ===
      business.business_category.toLowerCase(),
  );
  return bySchema?.slug ?? "autonomo";
}

export function formatCategoryLabel(
  business: Pick<
    PublicStorefrontPayload,
    "business_category" | "display_name" | "description"
  >,
): string {
  const slug = inferCategorySlugForBusiness(business);
  return findCategoryMetaBySlug(slug)?.label ?? business.business_category;
}

export function getPublicSiteOrigin(rawHost?: string | null, proto?: string | null): string {
  const envOrigin = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "");
  if (envOrigin) return envOrigin;

  const host = (rawHost ?? "").trim();
  if (host) {
    const scheme =
      proto ??
      (host.includes("localhost") || host.startsWith("127.0.0.1")
        ? "http"
        : "https");
    return `${scheme}://${host}`;
  }

  const baseDomain =
    process.env.NEXT_PUBLIC_PLATFORM_BASE_DOMAIN ?? "flowsyncapps.com.br";
  if (baseDomain.includes("localhost") || baseDomain.endsWith(".local")) {
    return "http://localhost:3010";
  }
  return `https://${baseDomain}`;
}

const FALLBACK_DIRECTORY_BUSINESSES: PublicStorefrontPayload[] = [
  {
    organization_id: "11111111-1111-4111-8111-111111111111",
    slug: "barberflow-demo",
    display_name: "BarberFlow Studio",
    description:
      "Barbearia moderna com corte clássico, degradê navalhado e barba terapia. Agende online pelo celular ou pelo Meta Muse.",
    business_category: "HairSalon",
    phone: "+55 85 99999-0000",
    address_line: "Av. Santos Dumont, 1200",
    city: "Fortaleza",
    state: "CE",
    website_url: null,
    logo_url: null,
    timezone: "America/Fortaleza",
    brand_primary: "#C99746",
    brand_secondary: "#15A6A0",
    theme_preset: "dark_luxury",
    pwa_enabled: true,
    public_status: true,
  },
  {
    organization_id: "22222222-2222-4222-8222-222222222222",
    slug: "petcare-demo",
    display_name: "PetCare Banho & Tosa",
    description:
      "Banho, tosa na tesoura, hidratação e bem-estar pet com agendamento instantâneo pelo app PWA ou pelo Meta Muse.",
    business_category: "PetStore",
    phone: "+55 85 98888-1122",
    address_line: "Rua Monsenhor Tabosa, 840",
    city: "Fortaleza",
    state: "CE",
    website_url: null,
    logo_url: null,
    timezone: "America/Fortaleza",
    brand_primary: "#15A6A0",
    brand_secondary: "#E07A38",
    theme_preset: "classic_light",
    pwa_enabled: true,
    public_status: true,
  },
];

function getServerApiCandidates(rawHost?: string | null): string[] {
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

async function fetchFromApiCandidates(
  path: string,
  rawHost?: string | null,
): Promise<{ response: Response; baseUrl: string } | null> {
  const candidates = getServerApiCandidates(rawHost);

  for (let i = 0; i < candidates.length; i += 1) {
    const baseUrl = candidates[i]!;
    const timeoutMs = i === 0 && baseUrl.startsWith("http://flowsync") ? 2500 : 6000;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetch(`${baseUrl}${path}`, {
        cache: "no-store",
        signal: controller.signal,
      });
      clearTimeout(timeout);

      // If this endpoint answered (200 or real 404), trust it; only fallback on 5xx/network error
      if (response.status < 500) {
        return { response, baseUrl };
      }
    } catch {
      clearTimeout(timeout);
    }
  }

  return null;
}

export async function fetchPublicDirectory(filters?: {
  city?: string;
  categorySlug?: string;
  q?: string;
  limit?: number;
  rawHost?: string | null;
}): Promise<{ businesses: PublicStorefrontPayload[]; source: "api" | "fallback" }> {
  const params = new URLSearchParams();
  if (filters?.city) params.set("city", filters.city);
  if (filters?.q) params.set("q", filters.q);
  if (filters?.limit) params.set("limit", String(filters.limit));

  const categoryMeta = filters?.categorySlug
    ? findCategoryMetaBySlug(filters.categorySlug)
    : undefined;
  if (categoryMeta) {
    params.set("category", categoryMeta.schemaCategory);
  }

  let businesses: PublicStorefrontPayload[] = [];
  let source: "api" | "fallback" = "fallback";

  const path = `/api/v1/public/directory${params.toString() ? `?${params.toString()}` : ""}`;
  const hit = await fetchFromApiCandidates(path, filters?.rawHost);

  if (hit && hit.response.ok) {
    try {
      const json = (await hit.response.json()) as {
        success?: boolean;
        data?: { businesses?: PublicStorefrontPayload[] };
      };
      if (json.success && Array.isArray(json.data?.businesses)) {
        businesses = json.data.businesses;
        source = "api";
      }
    } catch {
      businesses = FALLBACK_DIRECTORY_BUSINESSES;
      source = "fallback";
    }
  } else {
    businesses = FALLBACK_DIRECTORY_BUSINESSES;
    source = "fallback";
  }

  // Refine local filtering when falling back or narrowing shared Schema.org categories (e.g. diarista vs autonomo)
  if (source === "fallback") {
    const cityNorm = slugifyPath(filters?.city);
    const qNorm = slugifyPath(filters?.q);
    businesses = businesses.filter((b) => {
      if (cityNorm && !slugifyPath(b.city).includes(cityNorm)) return false;
      if (
        categoryMeta &&
        b.business_category.toLowerCase() !==
          categoryMeta.schemaCategory.toLowerCase()
      ) {
        return false;
      }
      if (qNorm) {
        const hay = slugifyPath(
          `${b.display_name} ${b.description ?? ""} ${b.city ?? ""} ${b.address_line ?? ""}`,
        );
        if (!hay.includes(qNorm)) return false;
      }
      return true;
    });
  }

  return { businesses, source };
}

export async function resolvePublicBusinessPage(
  slug: string,
  rawHost: string | null | undefined,
): Promise<ResolvedTenantStorefront | null> {
  const cleanSlug = slug.trim().toLowerCase();
  if (!cleanSlug) return null;

  const baseFallback = resolveStorefrontForHost(rawHost);

  const hit = await fetchFromApiCandidates(
    `/api/v1/public/resolve?slug=${encodeURIComponent(cleanSlug)}`,
    rawHost,
  );

  if (!hit) {
    // Allow built-in demo slug if API is temporarily unreachable
    if (cleanSlug === "barberflow-demo") return baseFallback;
    return null;
  }

  if (hit.response.status === 404) {
    return null;
  }

  if (hit.response.ok) {
    try {
      const envelope = (await hit.response.json()) as {
        success?: boolean;
        data?: { storefront?: PublicStorefrontPayload };
      };
      const sf = envelope.data?.storefront;
      if (!envelope.success || !sf) return null;

      let catalogServices: ServiceItem[] = [];
      let professionals: Professional[] = [];

      try {
        const catController = new AbortController();
        const catTimeout = setTimeout(() => catController.abort(), 5000);
        const catRes = await fetch(
          `${hit.baseUrl}/api/v1/public/businesses/${encodeURIComponent(sf.slug)}/catalog`,
          { cache: "no-store", signal: catController.signal },
        );
        clearTimeout(catTimeout);
        if (catRes.ok) {
          const catJson = (await catRes.json()) as {
            success?: boolean;
            data?: { services?: ServiceItem[]; professionals?: Professional[] };
          };
          if (catJson.success && Array.isArray(catJson.data?.services)) {
            catalogServices = catJson.data.services;
          }
          if (catJson.success && Array.isArray(catJson.data?.professionals)) {
            professionals = catJson.data.professionals;
          }
        }
      } catch {
        // Keep empty arrays if catalog fails
      }

      const fullAddress = [sf.address_line, sf.city, sf.state]
        .filter(Boolean)
        .join(" — ");

      return {
        ...baseFallback,
        slug: sf.slug,
        source: "api",
        themePreset: sf.theme_preset ?? "dark_luxury",
        brand: {
          displayName: sf.display_name,
          shortName: sf.display_name.slice(0, 18),
          description:
            sf.description ??
            `Agende online em ${sf.display_name} pelo celular ou pelo Meta Muse.`,
          category: sf.business_category,
          brandPrimary: sf.brand_primary,
          brandSecondary: sf.brand_secondary,
          logoUrl: sf.logo_url ?? undefined,
          pwaEnabled: sf.pwa_enabled,
          timezone: sf.timezone,
          phone: sf.phone ?? undefined,
          city: sf.city ?? undefined,
          state: sf.state ?? undefined,
          address: fullAddress || "Atendimento agendado",
        },
        services: catalogServices.map((s) => ({
          id: s.id,
          name: s.name,
          description: s.description ?? undefined,
          durationMinutes: s.duration_minutes,
          priceCents: s.price_cents,
          currency: s.currency,
          requiresDeposit: s.requires_deposit,
          depositCents: s.deposit_cents ?? undefined,
        })),
        catalogServices,
        professionals,
      };
    } catch {
      return null;
    }
  }

  return null;
}

export function buildEnhancedLocalJsonLd(
  tenant: ResolvedTenantStorefront,
  canonicalUrl: string,
) {
  const areaName = [tenant.brand.city, tenant.brand.state]
    .filter(Boolean)
    .join(", ");

  return {
    "@context": "https://schema.org",
    "@type": tenant.brand.category || "LocalBusiness",
    name: tenant.brand.displayName,
    description: tenant.brand.description,
    url: canonicalUrl,
    ...(tenant.brand.phone ? { telephone: tenant.brand.phone } : {}),
    address: {
      "@type": "PostalAddress",
      ...(tenant.brand.address ? { streetAddress: tenant.brand.address } : {}),
      ...(tenant.brand.city ? { addressLocality: tenant.brand.city } : {}),
      ...(tenant.brand.state ? { addressRegion: tenant.brand.state } : {}),
      addressCountry: "BR",
    },
    ...(areaName
      ? {
          areaServed: {
            "@type": "City",
            name: areaName,
          },
        }
      : {}),
    openingHours: tenant.openingHours,
    ...(tenant.services.length > 0
      ? {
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
        }
      : {}),
    potentialAction: {
      "@type": "ReserveAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: `${canonicalUrl}#agendamento`,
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

export function buildDirectoryItemListJsonLd(
  businesses: PublicStorefrontPayload[],
  origin: string,
  pageTitle: string,
) {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: pageTitle,
    numberOfItems: businesses.length,
    itemListElement: businesses.map((biz, index) => ({
      "@type": "ListItem",
      position: index + 1,
      item: {
        "@type": biz.business_category || "LocalBusiness",
        name: biz.display_name,
        description: biz.description ?? undefined,
        url: `${origin}/p/${biz.slug}`,
        ...(biz.phone ? { telephone: biz.phone } : {}),
        address: {
          "@type": "PostalAddress",
          ...(biz.address_line ? { streetAddress: biz.address_line } : {}),
          ...(biz.city ? { addressLocality: biz.city } : {}),
          ...(biz.state ? { addressRegion: biz.state } : {}),
          addressCountry: "BR",
        },
      },
    })),
  };
}
