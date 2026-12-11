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

  it("resolves flowsyncapps.com.br and www.flowsyncapps.com.br as platform_root landing page", () => {
    expect(resolveStorefrontForHost("flowsyncapps.com.br").resolutionKind).toBe(
      "platform_root",
    );
    expect(
      resolveStorefrontForHost("www.flowsyncapps.com.br").resolutionKind,
    ).toBe("platform_root");
    const sub = resolveStorefrontForHost("maria.flowsyncapps.com.br");
    expect(sub.resolutionKind).toBe("subdomain");
    expect(sub.slug).toBe("maria");
  });
});
