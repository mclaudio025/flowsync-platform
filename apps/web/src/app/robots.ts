import type { MetadataRoute } from "next";
import { getPublicSiteOrigin } from "@/lib/directory";

export default function robots(): MetadataRoute.Robots {
  const origin = getPublicSiteOrigin();

  return {
    rules: [
      {
        userAgent: "*",
        allow: [
          "/",
          "/p/",
          "/profissionais",
          "/profissionais/",
          "/demo",
          "/demo/",
          "/llms.txt",
          "/.well-known/flowsync.json",
        ],
        disallow: ["/admin", "/admin/", "/api/"],
      },
      {
        userAgent: [
          "Meta-ExternalAgent",
          "Meta-ExternalFetcher",
          "Googlebot",
          "Bingbot",
          "OAI-SearchBot",
          "GPTBot",
          "PerplexityBot",
        ],
        allow: [
          "/",
          "/p/",
          "/profissionais",
          "/profissionais/",
          "/demo",
          "/demo/",
          "/llms.txt",
          "/.well-known/flowsync.json",
        ],
        disallow: ["/admin", "/admin/"],
      },
    ],
    sitemap: `${origin}/sitemap.xml`,
    host: origin,
  };
}
