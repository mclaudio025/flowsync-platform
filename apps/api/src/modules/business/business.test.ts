import { describe, expect, it } from "vitest";
import { buildApp } from "../../app.js";
import { InMemoryAgentStore } from "../agent-gateway/store.js";

describe("Sprint 2 — Business Core (Catalog, Availability, Anti-Conflict Bookings & Multi-Tenant)", () => {
  async function createOwnerWithOrg(
    app: Awaited<ReturnType<typeof buildApp>>,
    email: string,
    slug: string,
  ) {
    const reg = await app.inject({
      method: "POST",
      url: "/api/v1/auth/register",
      payload: { email, full_name: `Owner ${slug}`, password: "StrongPassword123!" },
    });
    const token = reg.json().data.access_token as string;

    const org = await app.inject({
      method: "POST",
      url: "/api/v1/organizations",
      headers: { authorization: `Bearer ${token}` },
      payload: { name: `Studio ${slug}`, slug, business_category: "HairSalon" },
    });
    const orgId = org.json().data.organization.id as string;
    return { token, orgId, slug };
  }

  it("prevents double-booking overlaps, frees slots on cancellation, and syncs Agent Gateway with Admin Calendar", async () => {
    const agentStore = new InMemoryAgentStore();
    const app = await buildApp({ logger: false, agentStore });

    const tenant = await createOwnerWithOrg(app, "dono@barbercore.test", "barber-core");

    // 1. Create service (60 min) and professional
    const svcRes = await app.inject({
      method: "POST",
      url: `/api/v1/organizations/${tenant.orgId}/services`,
      headers: { authorization: `Bearer ${tenant.token}` },
      payload: {
        name: "Corte + Barba",
        category: "Combo",
        duration_minutes: 60,
        price_cents: 8000,
        requires_deposit: false,
      },
    });
    expect(svcRes.statusCode).toBe(201);
    const serviceId = svcRes.json().data.service.id as string;

    const proRes = await app.inject({
      method: "POST",
      url: `/api/v1/organizations/${tenant.orgId}/professionals`,
      headers: { authorization: `Bearer ${tenant.token}` },
      payload: {
        name: "Rafael Barber",
        specialty: "Master Barber",
        avatar_color: "#C99746",
        work_start_hour: 9,
        work_end_hour: 18,
      },
    });
    expect(proRes.statusCode).toBe(201);
    const professionalId = proRes.json().data.professional.id as string;

    const testDate = "2026-12-10";

    // 2. Public PWA booking at 10:00 (blocks 10:00-11:00)
    const pwaBook = await app.inject({
      method: "POST",
      url: `/api/v1/public/businesses/${tenant.slug}/bookings`,
      payload: {
        service_id: serviceId,
        professional_id: professionalId,
        date: testDate,
        start_time: "10:00",
        customer_name: "Diego Santos",
        customer_phone: "+5585991112222",
        payment_method: "pay_on_site",
      },
    });
    expect(pwaBook.statusCode).toBe(201);
    const bookingId = pwaBook.json().data.booking.id as string;

    // 3. Overlapping booking at 10:30 MUST fail with 409 SLOT_UNAVAILABLE
    const overlapAttempt = await app.inject({
      method: "POST",
      url: `/api/v1/public/businesses/${tenant.slug}/bookings`,
      payload: {
        service_id: serviceId,
        professional_id: professionalId,
        date: testDate,
        start_time: "10:30",
        customer_name: "Outro Cliente",
        customer_phone: "+5585993334444",
        payment_method: "pay_on_site",
      },
    });
    expect(overlapAttempt.statusCode).toBe(409);
    expect(overlapAttempt.json().error.code).toBe("SLOT_UNAVAILABLE");

    // 4. Availability endpoint reflects 10:00 and 10:30 as unavailable, 11:00 as available
    const availRes = await app.inject({
      method: "GET",
      url: `/api/v1/public/businesses/${tenant.slug}/availability?date=${testDate}&service_id=${serviceId}&professional_id=${professionalId}`,
    });
    expect(availRes.statusCode).toBe(200);
    const slots = availRes.json().data.slots as Array<{ time: string; available: boolean }>;
    expect(slots.find((s) => s.time === "10:00")?.available).toBe(false);
    expect(slots.find((s) => s.time === "10:30")?.available).toBe(false);
    expect(slots.find((s) => s.time === "11:00")?.available).toBe(true);

    // 5. Agent Gateway booking at 14:00 appears on Admin Calendar with source = "agent"
    agentStore.registerCredential("fs_agt_barber_core", {
      integrationId: "int-muse-1",
      organizationId: tenant.orgId,
      organizationSlug: tenant.slug,
      provider: "muse",
      scopes: ["catalog:read", "availability:read", "bookings:write"],
      status: "active",
    });

    const agentBook = await app.inject({
      method: "POST",
      url: "/api/v1/agent/bookings",
      headers: {
        authorization: "Bearer fs_agt_barber_core",
        "idempotency-key": "muse-booking-0001",
      },
      payload: {
        service_id: serviceId,
        starts_at: `${testDate}T14:00:00.000Z`,
        customer_name: "Cliente via Muse",
        customer_phone: "+5585995556666",
      },
    });
    expect(agentBook.statusCode).toBe(201);

    const adminCal = await app.inject({
      method: "GET",
      url: `/api/v1/organizations/${tenant.orgId}/bookings?date=${testDate}`,
      headers: { authorization: `Bearer ${tenant.token}` },
    });
    expect(adminCal.statusCode).toBe(200);
    const calBookings = adminCal.json().data.bookings as Array<{
      source: string;
      start_time: string;
    }>;
    expect(calBookings.some((b) => b.source === "pwa" && b.start_time === "10:00")).toBe(true);
    expect(calBookings.some((b) => b.source === "agent" && b.start_time === "14:00")).toBe(true);

    // 6. Cancel 10:00 booking -> slot 10:00 becomes available again!
    const cancelRes = await app.inject({
      method: "POST",
      url: `/api/v1/organizations/${tenant.orgId}/bookings/${bookingId}/cancel`,
      headers: { authorization: `Bearer ${tenant.token}` },
    });
    expect(cancelRes.statusCode).toBe(200);

    const availAfterCancel = await app.inject({
      method: "GET",
      url: `/api/v1/public/businesses/${tenant.slug}/availability?date=${testDate}&service_id=${serviceId}&professional_id=${professionalId}`,
    });
    const slotsAfter = availAfterCancel.json().data.slots as Array<{
      time: string;
      available: boolean;
    }>;
    expect(slotsAfter.find((s) => s.time === "10:00")?.available).toBe(true);

    // 7. Cross-tenant isolation: another owner gets 403 on Org A's calendar
    const otherTenant = await createOwnerWithOrg(app, "outro@salao.test", "outro-salao");
    const crossCal = await app.inject({
      method: "GET",
      url: `/api/v1/organizations/${tenant.orgId}/bookings`,
      headers: { authorization: `Bearer ${otherTenant.token}` },
    });
    expect(crossCal.statusCode).toBe(403);

    await app.close();
  });
});
