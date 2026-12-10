import { describe, expect, it } from "vitest";
import { buildSchemaOrgJsonLd, resolveStorefrontForHost } from "./tenant.js";

describe("apps/web tenant & Muse discovery helpers", () => {
  it("resolves subdomain storefront and builds Schema.org ReserveAction JSON-LD", () => {
    const tenant = resolveStorefrontForHost("salao-adelaide.flowsync.local");
    expect(tenant.slug).toBe("salao-adelaide");
    expect(tenant.resolutionKind).toBe("subdomain");
    expect(tenant.brand.pwaEnabled).toBe(true);

    const jsonLd = buildSchemaOrgJsonLd(
      tenant,
      "https://salao-adelaide.flowsync.local",
    );
    expect(jsonLd["@type"]).toBe("HairSalon");
    expect(jsonLd.potentialAction["@type"]).toBe("ReserveAction");
    expect(jsonLd.hasOfferCatalog.itemListElement.length).toBeGreaterThan(0);
  });
});
