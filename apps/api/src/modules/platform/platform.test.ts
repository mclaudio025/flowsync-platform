import { describe, expect, it } from "vitest";
import { buildApp } from "../../app.js";

describe("Sprint 1 — Platform Core (Auth, Onboarding, Multi-Tenant, RBAC, White-Label, Domains & Audit)", () => {
  async function registerAndToken(
    app: Awaited<ReturnType<typeof buildApp>>,
    email: string,
    fullName: string,
    password = "StrongPassword123!",
  ) {
    const res = await app.inject({
      method: "POST",
      url: "/api/v1/auth/register",
      payload: { email, full_name: fullName, password },
    });
    expect(res.statusCode).toBe(201);
    return {
      token: res.json().data.access_token as string,
      userId: res.json().data.user.id as string,
    };
  }

  it("executes full onboarding, white-label/PWA updates, custom domain verification for Caddy, and audit trail", async () => {
    const app = await buildApp({ logger: false, baseDomain: "fsync.app" });

    const owner = await registerAndToken(app, "dono@salaoalpha.com", "João Dono");

    // 1. Atomic onboarding
    const createOrgRes = await app.inject({
      method: "POST",
      url: "/api/v1/organizations",
      headers: { authorization: `Bearer ${owner.token}` },
      payload: {
        name: "Salão Alpha",
        slug: "salao-alpha",
        business_category: "HairSalon",
        timezone: "America/Fortaleza",
      },
    });
    expect(createOrgRes.statusCode).toBe(201);
    const orgId = createOrgRes.json().data.organization.id as string;
    expect(createOrgRes.json().data.organization.role).toBe("owner");
    expect(createOrgRes.json().data.organization.settings.pwa_enabled).toBe(true);

    // 2. Update white-label brand & PWA settings
    const settingsRes = await app.inject({
      method: "PATCH",
      url: `/api/v1/organizations/${orgId}/settings`,
      headers: { authorization: `Bearer ${owner.token}` },
      payload: {
        brand_primary: "#0F766E",
        brand_secondary: "#D97706",
        pwa_enabled: true,
      },
    });
    expect(settingsRes.statusCode).toBe(200);
    expect(settingsRes.json().data.settings.brand_primary).toBe("#0F766E");

    // 3. Public host resolution by subdomain reflects live white-label update
    const resolveSubRes = await app.inject({
      method: "GET",
      url: "/api/v1/public/resolve?host=salao-alpha.fsync.app",
    });
    expect(resolveSubRes.statusCode).toBe(200);
    expect(resolveSubRes.json().data.storefront.brand_primary).toBe("#0F766E");
    expect(resolveSubRes.json().data.storefront.pwa_enabled).toBe(true);

    // 4. Add custom domain (must remain blocked on Caddy TLS until verified!)
    const addDomainRes = await app.inject({
      method: "POST",
      url: `/api/v1/organizations/${orgId}/domains`,
      headers: { authorization: `Bearer ${owner.token}` },
      payload: { domain: "www.salaoalpha.com.br", is_primary: false },
    });
    expect(addDomainRes.statusCode).toBe(201);
    const domainId = addDomainRes.json().data.domain.id as string;
    expect(addDomainRes.json().data.dns_instructions.cname_target).toBe("fsync.app");

    const caddyBefore = await app.inject({
      method: "GET",
      url: "/api/v1/internal/domains/verify?domain=www.salaoalpha.com.br",
    });
    expect(caddyBefore.statusCode).toBe(404);

    // 5. Verify custom domain -> Caddy TLS allows it & storefront resolves by custom domain
    const verifyRes = await app.inject({
      method: "POST",
      url: `/api/v1/organizations/${orgId}/domains/${domainId}/verify`,
      headers: { authorization: `Bearer ${owner.token}` },
    });
    expect(verifyRes.statusCode).toBe(200);
    expect(verifyRes.json().data.domain.verification_status).toBe("verified");

    const caddyAfter = await app.inject({
      method: "GET",
      url: "/api/v1/internal/domains/verify?domain=www.salaoalpha.com.br",
    });
    expect(caddyAfter.statusCode).toBe(200);
    expect(caddyAfter.json().allowed).toBe(true);

    const resolveCustomRes = await app.inject({
      method: "GET",
      url: "/api/v1/public/resolve?host=www.salaoalpha.com.br",
    });
    expect(resolveCustomRes.statusCode).toBe(200);
    expect(resolveCustomRes.json().data.storefront.slug).toBe("salao-alpha");

    // 6. Hiding public_status removes business from public discovery
    const hideRes = await app.inject({
      method: "PATCH",
      url: `/api/v1/organizations/${orgId}/profile`,
      headers: { authorization: `Bearer ${owner.token}` },
      payload: { public_status: false },
    });
    expect(hideRes.statusCode).toBe(200);

    const resolveHidden = await app.inject({
      method: "GET",
      url: "/api/v1/public/resolve?host=www.salaoalpha.com.br",
    });
    expect(resolveHidden.statusCode).toBe(404);

    // 7. Audit logs recorded every mutation
    const auditRes = await app.inject({
      method: "GET",
      url: `/api/v1/organizations/${orgId}/audit-logs`,
      headers: { authorization: `Bearer ${owner.token}` },
    });
    expect(auditRes.statusCode).toBe(200);
    const actions = (auditRes.json().data.logs as Array<{ action: string }>).map(
      (l) => l.action,
    );
    expect(actions).toContain("organization.created");
    expect(actions).toContain("organization_settings.updated");
    expect(actions).toContain("domain.added");
    expect(actions).toContain("domain.verified");
    expect(actions).toContain("business_profile.updated");

    await app.close();
  });

  it("enforces strict cross-tenant isolation, RBAC, anti-escalation, and last-owner protection", async () => {
    const app = await buildApp({ logger: false });

    const ownerA = await registerAndToken(app, "owner-a@test.local", "Owner A");
    const adminA = await registerAndToken(app, "admin-a@test.local", "Admin A");
    const memberA = await registerAndToken(app, "member-a@test.local", "Member A");
    const ownerB = await registerAndToken(app, "owner-b@test.local", "Owner B");

    // Create Org A and Org B
    const orgARes = await app.inject({
      method: "POST",
      url: "/api/v1/organizations",
      headers: { authorization: `Bearer ${ownerA.token}` },
      payload: { name: "Org A", slug: "org-alpha-sec", business_category: "HairSalon" },
    });
    const orgAId = orgARes.json().data.organization.id as string;

    const orgBRes = await app.inject({
      method: "POST",
      url: "/api/v1/organizations",
      headers: { authorization: `Bearer ${ownerB.token}` },
      payload: { name: "Org B", slug: "org-beta-sec", business_category: "BeautySalon" },
    });
    const orgBId = orgBRes.json().data.organization.id as string;

    // Owner A invites Admin A and Member A
    await app.inject({
      method: "POST",
      url: `/api/v1/organizations/${orgAId}/members`,
      headers: { authorization: `Bearer ${ownerA.token}` },
      payload: { email: "admin-a@test.local", role: "admin" },
    });
    await app.inject({
      method: "POST",
      url: `/api/v1/organizations/${orgAId}/members`,
      headers: { authorization: `Bearer ${ownerA.token}` },
      payload: { email: "member-a@test.local", role: "member" },
    });

    // NEGATIVE 1: Cross-tenant read/write blocked (Owner A -> Org B)
    const crossRead = await app.inject({
      method: "GET",
      url: `/api/v1/organizations/${orgBId}`,
      headers: { authorization: `Bearer ${ownerA.token}` },
    });
    expect(crossRead.statusCode).toBe(403);

    const crossAudit = await app.inject({
      method: "GET",
      url: `/api/v1/organizations/${orgBId}/audit-logs`,
      headers: { authorization: `Bearer ${ownerA.token}` },
    });
    expect(crossAudit.statusCode).toBe(403);

    const crossSettings = await app.inject({
      method: "PATCH",
      url: `/api/v1/organizations/${orgBId}/settings`,
      headers: { authorization: `Bearer ${ownerA.token}` },
      payload: { brand_primary: "#000000" },
    });
    expect(crossSettings.statusCode).toBe(403);

    // NEGATIVE 2: Admin A CANNOT promote self to owner
    const adminSelfPromote = await app.inject({
      method: "PATCH",
      url: `/api/v1/organizations/${orgAId}/members/${adminA.userId}`,
      headers: { authorization: `Bearer ${adminA.token}` },
      payload: { role: "owner" },
    });
    expect(adminSelfPromote.statusCode).toBe(403);

    // NEGATIVE 3: Admin A CANNOT demote Owner A
    const adminDemoteOwner = await app.inject({
      method: "PATCH",
      url: `/api/v1/organizations/${orgAId}/members/${ownerA.userId}`,
      headers: { authorization: `Bearer ${adminA.token}` },
      payload: { role: "member" },
    });
    expect(adminDemoteOwner.statusCode).toBe(403);

    // NEGATIVE 4: Admin A CANNOT invite a new owner
    const adminInviteOwner = await app.inject({
      method: "POST",
      url: `/api/v1/organizations/${orgAId}/members`,
      headers: { authorization: `Bearer ${adminA.token}` },
      payload: { email: "fake-owner@test.local", role: "owner" },
    });
    expect(adminInviteOwner.statusCode).toBe(403);

    // NEGATIVE 5: Member A CANNOT read audit logs or edit settings
    const memberAudit = await app.inject({
      method: "GET",
      url: `/api/v1/organizations/${orgAId}/audit-logs`,
      headers: { authorization: `Bearer ${memberA.token}` },
    });
    expect(memberAudit.statusCode).toBe(403);

    const memberSettings = await app.inject({
      method: "PATCH",
      url: `/api/v1/organizations/${orgAId}/settings`,
      headers: { authorization: `Bearer ${memberA.token}` },
      payload: { pwa_enabled: false },
    });
    expect(memberSettings.statusCode).toBe(403);

    // NEGATIVE 6: Last-owner protection — Owner A cannot demote self when sole owner
    const lastOwnerDemote = await app.inject({
      method: "PATCH",
      url: `/api/v1/organizations/${orgAId}/members/${ownerA.userId}`,
      headers: { authorization: `Bearer ${ownerA.token}` },
      payload: { role: "admin" },
    });
    expect(lastOwnerDemote.statusCode).toBe(409);

    // PUBLIC DIRECTORY: only organizations with public_status=true appear
    await app.inject({
      method: "PATCH",
      url: `/api/v1/organizations/${orgAId}/profile`,
      headers: { authorization: `Bearer ${ownerA.token}` },
      payload: { city: "Recife", state: "PE", public_status: true },
    });
    await app.inject({
      method: "PATCH",
      url: `/api/v1/organizations/${orgBId}/profile`,
      headers: { authorization: `Bearer ${ownerB.token}` },
      payload: { city: "Recife", state: "PE", public_status: false },
    });

    const dirRes = await app.inject({
      method: "GET",
      url: "/api/v1/public/directory?city=Recife",
    });
    expect(dirRes.statusCode).toBe(200);
    const dirBody = dirRes.json();
    const slugs = dirBody.data.businesses.map((b: { slug: string }) => b.slug);
    expect(slugs).toContain("org-alpha-sec");
    expect(slugs).not.toContain("org-beta-sec");

    // AUTO-SEED ONBOARDING: diarista template creates 1 professional + 3 starter services
    const seededOrgRes = await app.inject({
      method: "POST",
      url: "/api/v1/organizations",
      headers: { authorization: `Bearer ${ownerA.token}` },
      payload: {
        name: "Maria Diarista Express",
        slug: "maria-diarista-express",
        business_category: "ProfessionalService",
        template_key: "diarista",
        auto_seed_starter: true,
        city: "Fortaleza",
        state: "CE",
        phone: "+55 85 99999-1234",
      },
    });
    expect(seededOrgRes.statusCode).toBe(201);
    const seededOrgId = seededOrgRes.json().data.organization.id as string;

    const seededCatRes = await app.inject({
      method: "GET",
      url: "/api/v1/public/businesses/maria-diarista-express/catalog",
    });
    expect(seededCatRes.statusCode).toBe(200);
    const seededCat = seededCatRes.json().data;
    expect(seededCat.services.length).toBe(3);
    expect(seededCat.professionals.length).toBe(1);
    expect(seededOrgId).toBeTruthy();

    // MAP GEO + NEIGHBORHOOD + LGPD PRIVACY + ANTI-FRAUD INDICATIONS + REPORT + WHATSAPP CLICK
    const geoUpdate = await app.inject({
      method: "PATCH",
      url: `/api/v1/organizations/${seededOrgId}/profile`,
      headers: { authorization: `Bearer ${ownerA.token}` },
      payload: {
        address_line: "Rua Privada da Diarista, 999",
        neighborhood: "Meireles",
        service_neighborhoods: ["Meireles", "Aldeota"],
        latitude: -3.729123,
        longitude: -38.498765,
        hide_exact_address: true,
        visit_fee_label: "Orçamento grátis",
        available_this_week: true,
        logo_url: "data:image/webp;base64,UklGRh4AAABXRUJQVlA4TBEAAAAvAAAAAAfQ//73v/+BiOh/AAA=",
        gallery_photos: [
          "data:image/webp;base64,UklGRh4AAABXRUJQVlA4TBEAAAAvAAAAAAfQ//73v/+BiOh/AAA=",
        ],
        photo_rights_confirmed: true,
        service_mode: "both",
      },
    });
    expect(geoUpdate.statusCode).toBe(200);
    expect(geoUpdate.json().data.profile.neighborhood).toBe("Meireles");
    expect(geoUpdate.json().data.profile.hide_exact_address).toBe(true);

    const byNeighborhood = await app.inject({
      method: "GET",
      url: "/api/v1/public/directory?neighborhood=Aldeota",
    });
    expect(byNeighborhood.statusCode).toBe(200);
    const mariaPublic = byNeighborhood
      .json()
      .data.businesses.find(
        (b: { slug: string }) => b.slug === "maria-diarista-express",
      );
    expect(mariaPublic).toBeTruthy();
    // LGPD: home street address must NEVER leak when hide_exact_address=true
    expect(mariaPublic.address_line).toBeNull();
    expect(mariaPublic.hide_exact_address).toBe(true);
    expect(mariaPublic.latitude).toBe(-3.73);
    expect(mariaPublic.visit_fee_label).toBe("Orçamento grátis");

    const addInd = await app.inject({
      method: "POST",
      url: "/api/v1/public/businesses/maria-diarista-express/indications",
      payload: {
        author_name: "Ana Vizinha",
        author_phone: "(85) 99123-4567",
        author_neighborhood: "Meireles",
        rating: 5,
        comment: "Limpeza impecável e pontual!",
      },
    });
    expect(addInd.statusCode).toBe(201);
    expect(addInd.json().data.indications_count).toBe(1);
    expect(addInd.json().data.rating_avg).toBe(5);
    expect(addInd.json().data.highlight_quote).toBe("Limpeza impecável e pontual!");

    // Anti-fraud: same WhatsApp number cannot vote twice on the same business
    const duplicateInd = await app.inject({
      method: "POST",
      url: "/api/v1/public/businesses/maria-diarista-express/indications",
      payload: {
        author_name: "Ana Vizinha Fake",
        author_phone: "85991234567",
        rating: 5,
      },
    });
    expect(duplicateInd.statusCode).toBe(409);

    const reportRes = await app.inject({
      method: "POST",
      url: "/api/v1/public/businesses/maria-diarista-express/report",
      payload: {
        reason: "wrong_info",
        details: "Telefone desatualizado.",
      },
    });
    expect(reportRes.statusCode).toBe(201);
    expect(reportRes.json().data.status).toBe("open");

    const clickRes = await app.inject({
      method: "POST",
      url: "/api/v1/public/businesses/maria-diarista-express/contact-click",
    });
    expect(clickRes.statusCode).toBe(200);
    expect(clickRes.json().data.whatsapp_clicks_count).toBe(1);

    // DIGITAL SERVICE RECEIPT -> VERIFIED SERVICE REVIEW -> OWNER REPLY
    const createReceiptRes = await app.inject({
      method: "POST",
      url: `/api/v1/organizations/${seededOrgId}/receipts`,
      headers: { authorization: `Bearer ${ownerA.token}` },
      payload: {
        customer_name: "Beatriz Cliente",
        customer_phone: "(85) 99888-7766",
        service_description: "Faxina Completa 8h",
        amount_cents: 24000,
        payment_method: "pix",
      },
    });
    expect(createReceiptRes.statusCode).toBe(201);
    const receiptCode = createReceiptRes.json().data.receipt.receipt_code as string;
    expect(receiptCode.startsWith("FS-")).toBe(true);

    const publicReceiptRes = await app.inject({
      method: "GET",
      url: `/api/v1/public/receipts/${receiptCode}`,
    });
    expect(publicReceiptRes.statusCode).toBe(200);
    expect(publicReceiptRes.json().data.business.slug).toBe("maria-diarista-express");

    const verifiedInd = await app.inject({
      method: "POST",
      url: "/api/v1/public/businesses/maria-diarista-express/indications",
      payload: {
        author_name: "Beatriz Cliente",
        author_phone: "(85) 99888-7766",
        author_neighborhood: "Aldeota",
        rating: 5,
        tags: ["Pontual", "Caprichoso"],
        comment: "Excelente profissional, super recomendo!",
        receipt_code: receiptCode,
      },
    });
    expect(verifiedInd.statusCode).toBe(201);
    expect(verifiedInd.json().data.indication.verified_service).toBe(true);
    const verifiedIndId = verifiedInd.json().data.indication.id as string;

    // Duplicate review on same receipt must be rejected with 409
    const dupReceiptReview = await app.inject({
      method: "POST",
      url: "/api/v1/public/businesses/maria-diarista-express/indications",
      payload: {
        author_name: "Beatriz Duplicada",
        author_phone: "(85) 99888-0000",
        rating: 5,
        receipt_code: receiptCode,
      },
    });
    expect(dupReceiptReview.statusCode).toBe(409);

    // Owner right-of-reply
    const replyRes = await app.inject({
      method: "POST",
      url: `/api/v1/organizations/${seededOrgId}/indications/${verifiedIndId}/reply`,
      headers: { authorization: `Bearer ${ownerA.token}` },
      payload: { owner_reply: "Muito obrigada pela confiança, Beatriz!" },
    });
    expect(replyRes.statusCode).toBe(200);
    expect(replyRes.json().data.indication.owner_reply).toBe(
      "Muito obrigada pela confiança, Beatriz!",
    );

    const indListRes = await app.inject({
      method: "GET",
      url: "/api/v1/public/businesses/maria-diarista-express/indications",
    });
    expect(indListRes.statusCode).toBe(200);
    expect(indListRes.json().data.summary.verified_count).toBe(1);
    expect(indListRes.json().data.summary.breakdown["5"]).toBe(2);

    await app.close();
  });
});
