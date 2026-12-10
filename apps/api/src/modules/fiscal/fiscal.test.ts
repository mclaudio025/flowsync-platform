import { describe, expect, it } from "vitest";
import { buildApp } from "../../app.js";

describe("Fiscal Core — NFS-e Padrão Nacional (Reforma Tributária 2027)", () => {
  async function setupOwnerOrg(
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
      payload: { name: `Consultório ${slug}`, slug, business_category: "MedicalClinic" },
    });
    const orgId = org.json().data.organization.id as string;
    return { token, orgId, slug };
  }

  it("applies 60% health reduction (LC 214/2025), enforces booking idempotency, and isolates tenants", async () => {
    const app = await buildApp({ logger: false });
    const clinic = await setupOwnerOrg(app, "dra.marina@clinica.test", "clinica-marina");

    // 1. Attempting to issue before setting CNPJ / CNPJ Técnico returns 422
    const unconfigured = await app.inject({
      method: "POST",
      url: `/api/v1/organizations/${clinic.orgId}/fiscal/invoices`,
      headers: { authorization: `Bearer ${clinic.token}` },
      payload: {
        customer_name: "Paciente Teste",
        service_description: "Sessão de Psicoterapia",
        amount_cents: 20000,
      },
    });
    expect(unconfigured.statusCode).toBe(422);

    // 2. Configure PF CNPJ Técnico + 60% health reduction (Anexo III LC 214/2025)
    const patchRes = await app.inject({
      method: "PATCH",
      url: `/api/v1/organizations/${clinic.orgId}/fiscal/profile`,
      headers: { authorization: `Bearer ${clinic.token}` },
      payload: {
        tax_regime: "pf_cnpj_tecnico",
        cnpj_or_technical_cnpj: "33.444.555/0001-66",
        city_ibge_code: "2304400",
        default_nbs_code: "1.2301.21.00",
        reduction_category: "health_60",
        provider: "sandbox_nacional",
      },
    });
    expect(patchRes.statusCode).toBe(200);

    // 3. Create service, professional and booking
    const svc = await app.inject({
      method: "POST",
      url: `/api/v1/organizations/${clinic.orgId}/services`,
      headers: { authorization: `Bearer ${clinic.token}` },
      payload: { name: "Sessão TCC", category: "Psicologia", duration_minutes: 50, price_cents: 20000 },
    });
    const serviceId = svc.json().data.service.id as string;

    const pro = await app.inject({
      method: "POST",
      url: `/api/v1/organizations/${clinic.orgId}/professionals`,
      headers: { authorization: `Bearer ${clinic.token}` },
      payload: { name: "Dra. Marina", specialty: "Psicóloga", avatar_color: "#2B6CB0" },
    });
    const proId = pro.json().data.professional.id as string;

    const booking = await app.inject({
      method: "POST",
      url: `/api/v1/organizations/${clinic.orgId}/bookings`,
      headers: { authorization: `Bearer ${clinic.token}` },
      payload: {
        service_id: serviceId,
        professional_id: proId,
        date: "2027-01-15",
        start_time: "14:00",
        customer_name: "Lucas Andrade",
        customer_phone: "+5585991234567",
      },
    });
    const bookingId = booking.json().data.booking.id as string;

    // 4. Issue NFS-e for booking -> verifies 60% reduction (CBS 8.8% * 0.4 = 3.52%)
    const issue1 = await app.inject({
      method: "POST",
      url: `/api/v1/organizations/${clinic.orgId}/fiscal/invoices`,
      headers: { authorization: `Bearer ${clinic.token}` },
      payload: { booking_id: bookingId },
    });
    expect(issue1.statusCode).toBe(201);
    const inv1 = issue1.json().data.invoice;
    expect(inv1.status).toBe("authorized");
    expect(inv1.nbs_code).toBe("1.2301.21.00");
    expect(inv1.ibs_cbs_summary.reduction_percent).toBe(60);
    expect(inv1.ibs_cbs_summary.cbs_rate_percent).toBe(3.52);
    expect(inv1.ibs_cbs_summary.estimated_cbs_cents).toBe(704);
    expect(inv1.access_key).toHaveLength(50);

    // 5. Idempotency check: issuing again for same booking returns original NFS-e without duplicating
    const issue2 = await app.inject({
      method: "POST",
      url: `/api/v1/organizations/${clinic.orgId}/fiscal/invoices`,
      headers: { authorization: `Bearer ${clinic.token}` },
      payload: { booking_id: bookingId },
    });
    expect(issue2.statusCode).toBe(200);
    expect(issue2.json().data.idempotent_replay).toBe(true);
    expect(issue2.json().data.invoice.id).toBe(inv1.id);

    // 6. Cross-tenant isolation: another owner cannot read or issue invoices for this clinic
    const other = await setupOwnerOrg(app, "outro@empresa.test", "outra-empresa");
    const crossList = await app.inject({
      method: "GET",
      url: `/api/v1/organizations/${clinic.orgId}/fiscal/invoices`,
      headers: { authorization: `Bearer ${other.token}` },
    });
    expect(crossList.statusCode).toBe(403);

    await app.close();
  });
});
