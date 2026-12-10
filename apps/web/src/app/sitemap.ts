import type { MetadataRoute } from "next";
import { headers } from "next/headers";
import {
  DIRECTORY_CATEGORIES,
  fetchPublicDirectory,
  getPublicSiteOrigin,
  inferCategorySlugForBusiness,
  slugifyPath,
} from "@/lib/directory";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const headerStore = await headers();
  const origin = getPublicSiteOrigin(
    headerStore.get("host"),
    headerStore.get("x-forwarded-proto"),
  );
  const now = new Date();

  const { businesses } = await fetchPublicDirectory({ limit: 100 });

  const entries: MetadataRoute.Sitemap = [
    {
      url: `${origin}/`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 1,
    },
    {
      url: `${origin}/profissionais`,
      lastModified: now,
      changeFrequency: "hourly",
      priority: 0.95,
    },
    {
      url: `${origin}/llms.txt`,
      lastModified: now,
      changeFrequency: "hourly",
      priority: 0.8,
    },
  ];

  // Dynamic public profile pages (/p/[slug])
  const seenCityCategory = new Set<string>();
  for (const biz of businesses) {
    entries.push({
      url: `${origin}/p/${biz.slug}`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 0.9,
    });

    if (biz.city) {
      const citySlug = slugifyPath(biz.city);
      const catSlug = inferCategorySlugForBusiness(biz);
      const key = `${citySlug}/${catSlug}`;
      if (citySlug && !seenCityCategory.has(key)) {
        seenCityCategory.add(key);
        entries.push({
          url: `${origin}/profissionais/${citySlug}/${catSlug}`,
          lastModified: now,
          changeFrequency: "daily",
          priority: 0.85,
        });
      }
    }
  }

  // Ensure main Fortaleza discovery pages exist in sitemap even before first local tenant
  for (const cat of DIRECTORY_CATEGORIES.slice(0, 6)) {
    const key = `fortaleza/${cat.slug}`;
    if (!seenCityCategory.has(key)) {
      seenCityCategory.add(key);
      entries.push({
        url: `${origin}/profissionais/fortaleza/${cat.slug}`,
        lastModified: now,
        changeFrequency: "weekly",
        priority: 0.75,
      });
    }
  }

  // Showcase vertical demos
  for (const demoPath of [
    "/demo",
    "/demo/diarista",
    "/demo/petshop",
    "/demo/cabeleireiro",
    "/demo/manicure",
    "/demo/psicologo",
    "/demo/advogado",
  ]) {
    entries.push({
      url: `${origin}${demoPath}`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.7,
    });
  }

  return entries;
}
