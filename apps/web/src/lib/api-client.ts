import type {
  AddDomainRequest,
  AuditLogEntry,
  AuthUser,
  BookingRecord,
  BusinessIndication,
  BusinessProfile,
  CreateBookingRequest,
  CreateBusinessIndicationRequest,
  CreateBusinessReportRequest,
  CreateCustomerRequest,
  CreateOrganizationRequest,
  CreateProfessionalRequest,
  CreateServiceReceiptRequest,
  CreateServiceRequest,
  Customer,
  FiscalInvoice,
  IndicationsSummary,
  InviteMemberRequest,
  IssueInvoiceRequest,
  LoginRequest,
  OrganizationDetail,
  OrganizationDomain,
  OrganizationFiscalProfile,
  OrganizationMember,
  OrganizationSettings,
  PaymentHandoff,
  Professional,
  RegisterRequest,
  ReplyIndicationRequest,
  ServiceItem,
  ServiceReceipt,
  TimeSlot,
  UpdateBusinessProfileRequest,
  UpdateFiscalProfileRequest,
  UpdateMemberRequest,
  UpdateOrganizationSettingsRequest,
  UpdateServiceRequest,
} from "@flowsync/shared-types";

function resolveApiBase(): string {
  const configured = process.env.NEXT_PUBLIC_API_URL?.trim();
  if (
    configured &&
    /^https?:\/\//i.test(configured) &&
    !configured.includes(",") &&
    !configured.includes("SEU-DOMINIO")
  ) {
    return configured.replace(/\/$/, "");
  }

  if (typeof window !== "undefined") {
    const host = window.location.hostname.toLowerCase();
    if (host === "flowsyncapps.com.br" || host.endsWith(".flowsyncapps.com.br")) {
      return "https://api.flowsyncapps.com.br";
    }
  }

  return "http://localhost:4000";
}

export class ApiClientError extends Error {
  readonly code: string;
  readonly status: number;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

async function apiRequest<T>(
  path: string,
  options: {
    method?: "GET" | "POST" | "PATCH";
    token?: string | null;
    body?: unknown;
  } = {},
): Promise<T> {
  const headers: Record<string, string> = {
    Accept: "application/json",
  };
  if (options.body !== undefined) {
    headers["Content-Type"] = "application/json";
  }
  if (options.token) {
    headers.Authorization = `Bearer ${options.token}`;
  }

  const res = await fetch(`${resolveApiBase()}${path}`, {
    method: options.method ?? "GET",
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  const json = (await res.json()) as {
    success?: boolean;
    data?: T;
    error?: { code?: string; message?: string };
  };

  if (!res.ok || !json.success || json.data === undefined) {
    throw new ApiClientError(
      res.status,
      json.error?.code ?? "INTERNAL_ERROR",
      json.error?.message ?? "Falha ao comunicar com a API FlowSync.",
    );
  }

  return json.data;
}

export const platformApi = {
  // Public Storefront & Booking APIs
  getPublicCatalog(slug: string) {
    return apiRequest<{
      organization_id: string;
      slug: string;
      services: ServiceItem[];
      professionals: Professional[];
    }>(`/api/v1/public/businesses/${encodeURIComponent(slug)}/catalog`);
  },

  getPublicAvailability(
    slug: string,
    params: { date: string; serviceId: string; professionalId?: string },
  ) {
    const qs = new URLSearchParams({
      date: params.date,
      service_id: params.serviceId,
    });
    if (params.professionalId) {
      qs.set("professional_id", params.professionalId);
    }
    return apiRequest<{ date: string; slots: TimeSlot[] }>(
      `/api/v1/public/businesses/${encodeURIComponent(slug)}/availability?${qs.toString()}`,
    );
  },

  createPublicBooking(slug: string, input: CreateBookingRequest) {
    return apiRequest<{
      booking: BookingRecord;
      payment_handoff?: PaymentHandoff;
    }>(`/api/v1/public/businesses/${encodeURIComponent(slug)}/bookings`, {
      method: "POST",
      body: input,
    });
  },

  listBusinessIndications(slug: string, limit = 20) {
    return apiRequest<{
      indications: BusinessIndication[];
      summary: IndicationsSummary;
    }>(
      `/api/v1/public/businesses/${encodeURIComponent(slug)}/indications?limit=${limit}`,
    );
  },

  getPublicReceipt(code: string) {
    return apiRequest<{
      receipt: ServiceReceipt;
      business: {
        slug: string;
        display_name: string;
        business_category: string;
        phone: string | null;
        neighborhood: string | null;
        city: string | null;
        state: string | null;
        logo_url: string | null;
        brand_primary: string;
      };
    }>(`/api/v1/public/receipts/${encodeURIComponent(code)}`);
  },

  listOrganizationIndications(token: string, orgId: string, limit = 50) {
    return apiRequest<{
      indications: BusinessIndication[];
      summary: IndicationsSummary;
    }>(`/api/v1/organizations/${orgId}/indications?limit=${limit}`, { token });
  },

  replyToIndication(
    token: string,
    orgId: string,
    indicationId: string,
    input: ReplyIndicationRequest,
  ) {
    return apiRequest<{ indication: BusinessIndication }>(
      `/api/v1/organizations/${orgId}/indications/${indicationId}/reply`,
      { method: "POST", token, body: input },
    );
  },

  listReceipts(token: string, orgId: string, limit = 30) {
    return apiRequest<{ receipts: ServiceReceipt[] }>(
      `/api/v1/organizations/${orgId}/receipts?limit=${limit}`,
      { token },
    );
  },

  createReceipt(
    token: string,
    orgId: string,
    input: CreateServiceReceiptRequest,
  ) {
    return apiRequest<{ receipt: ServiceReceipt }>(
      `/api/v1/organizations/${orgId}/receipts`,
      { method: "POST", token, body: input },
    );
  },

  addBusinessIndication(slug: string, input: CreateBusinessIndicationRequest) {
    return apiRequest<{
      indication: BusinessIndication;
      indications_count: number;
      rating_avg: number;
      reviews_count: number;
      highlight_quote: string | null;
    }>(`/api/v1/public/businesses/${encodeURIComponent(slug)}/indications`, {
      method: "POST",
      body: input,
    });
  },

  createBusinessReport(slug: string, input: CreateBusinessReportRequest) {
    return apiRequest<{ id: string; status: string }>(
      `/api/v1/public/businesses/${encodeURIComponent(slug)}/report`,
      {
        method: "POST",
        body: input,
      },
    );
  },

  recordWhatsappContactClick(slug: string) {
    return apiRequest<{ whatsapp_clicks_count: number }>(
      `/api/v1/public/businesses/${encodeURIComponent(slug)}/contact-click`,
      { method: "POST" },
    );
  },

  // Auth
  register(input: RegisterRequest) {
    return apiRequest<{ access_token: string; user: AuthUser }>(
      "/api/v1/auth/register",
      { method: "POST", body: input },
    );
  },

  login(input: LoginRequest) {
    return apiRequest<{ access_token: string; user: AuthUser }>(
      "/api/v1/auth/login",
      { method: "POST", body: input },
    );
  },

  me(token: string) {
    return apiRequest<{ user: AuthUser; organizations: OrganizationDetail[] }>(
      "/api/v1/auth/me",
      { token },
    );
  },

  // Organizations & Platform Core
  createOrganization(token: string, input: CreateOrganizationRequest) {
    return apiRequest<{ organization: OrganizationDetail }>(
      "/api/v1/organizations",
      { method: "POST", token, body: input },
    );
  },

  updateProfile(
    token: string,
    orgId: string,
    input: UpdateBusinessProfileRequest,
  ) {
    return apiRequest<{ profile: BusinessProfile }>(
      `/api/v1/organizations/${orgId}/profile`,
      { method: "PATCH", token, body: input },
    );
  },

  updateSettings(
    token: string,
    orgId: string,
    input: UpdateOrganizationSettingsRequest,
  ) {
    return apiRequest<{ settings: OrganizationSettings }>(
      `/api/v1/organizations/${orgId}/settings`,
      { method: "PATCH", token, body: input },
    );
  },

  listMembers(token: string, orgId: string) {
    return apiRequest<{ members: OrganizationMember[] }>(
      `/api/v1/organizations/${orgId}/members`,
      { token },
    );
  },

  inviteMember(token: string, orgId: string, input: InviteMemberRequest) {
    return apiRequest<{ member: OrganizationMember }>(
      `/api/v1/organizations/${orgId}/members`,
      { method: "POST", token, body: input },
    );
  },

  updateMember(
    token: string,
    orgId: string,
    userId: string,
    input: UpdateMemberRequest,
  ) {
    return apiRequest<{ member: OrganizationMember }>(
      `/api/v1/organizations/${orgId}/members/${userId}`,
      { method: "PATCH", token, body: input },
    );
  },

  listDomains(token: string, orgId: string) {
    return apiRequest<{ domains: OrganizationDomain[] }>(
      `/api/v1/organizations/${orgId}/domains`,
      { token },
    );
  },

  addDomain(token: string, orgId: string, input: AddDomainRequest) {
    return apiRequest<{
      domain: OrganizationDomain;
      dns_instructions: {
        cname_target: string;
        txt_record_name: string;
        txt_record_value: string;
      };
    }>(`/api/v1/organizations/${orgId}/domains`, {
      method: "POST",
      token,
      body: input,
    });
  },

  verifyDomain(token: string, orgId: string, domainId: string) {
    return apiRequest<{ domain: OrganizationDomain }>(
      `/api/v1/organizations/${orgId}/domains/${domainId}/verify`,
      { method: "POST", token },
    );
  },

  listAuditLogs(token: string, orgId: string) {
    return apiRequest<{ logs: AuditLogEntry[] }>(
      `/api/v1/organizations/${orgId}/audit-logs?limit=50`,
      { token },
    );
  },

  // Business Core Admin APIs
  listServices(token: string, orgId: string) {
    return apiRequest<{ services: ServiceItem[] }>(
      `/api/v1/organizations/${orgId}/services`,
      { token },
    );
  },

  createService(token: string, orgId: string, input: CreateServiceRequest) {
    return apiRequest<{ service: ServiceItem }>(
      `/api/v1/organizations/${orgId}/services`,
      { method: "POST", token, body: input },
    );
  },

  updateService(
    token: string,
    orgId: string,
    serviceId: string,
    input: UpdateServiceRequest,
  ) {
    return apiRequest<{ service: ServiceItem }>(
      `/api/v1/organizations/${orgId}/services/${serviceId}`,
      { method: "PATCH", token, body: input },
    );
  },

  listProfessionals(token: string, orgId: string) {
    return apiRequest<{ professionals: Professional[] }>(
      `/api/v1/organizations/${orgId}/professionals`,
      { token },
    );
  },

  createProfessional(
    token: string,
    orgId: string,
    input: CreateProfessionalRequest,
  ) {
    return apiRequest<{ professional: Professional }>(
      `/api/v1/organizations/${orgId}/professionals`,
      { method: "POST", token, body: input },
    );
  },

  listCustomers(token: string, orgId: string) {
    return apiRequest<{ customers: Customer[] }>(
      `/api/v1/organizations/${orgId}/customers`,
      { token },
    );
  },

  createCustomer(token: string, orgId: string, input: CreateCustomerRequest) {
    return apiRequest<{ customer: Customer }>(
      `/api/v1/organizations/${orgId}/customers`,
      { method: "POST", token, body: input },
    );
  },

  listBookings(token: string, orgId: string, date?: string) {
    const qs = date ? `?date=${encodeURIComponent(date)}` : "";
    return apiRequest<{ bookings: BookingRecord[] }>(
      `/api/v1/organizations/${orgId}/bookings${qs}`,
      { token },
    );
  },

  createAdminBooking(
    token: string,
    orgId: string,
    input: CreateBookingRequest,
  ) {
    return apiRequest<{ booking: BookingRecord }>(
      `/api/v1/organizations/${orgId}/bookings`,
      { method: "POST", token, body: input },
    );
  },

  cancelBooking(token: string, orgId: string, bookingId: string) {
    return apiRequest<{ booking: BookingRecord }>(
      `/api/v1/organizations/${orgId}/bookings/${bookingId}/cancel`,
      { method: "POST", token },
    );
  },

  cancelPublicBooking(slug: string, bookingId: string, customerPhone: string) {
    return apiRequest<{ booking: BookingRecord }>(
      `/api/v1/public/businesses/${encodeURIComponent(slug)}/bookings/${encodeURIComponent(bookingId)}/cancel`,
      { method: "POST", body: { customer_phone: customerPhone } },
    );
  },

  // Fiscal Core (NFS-e Padrão Nacional / Reforma 2027)
  getFiscalProfile(token: string, orgId: string) {
    return apiRequest<{ profile: OrganizationFiscalProfile }>(
      `/api/v1/organizations/${orgId}/fiscal/profile`,
      { token },
    );
  },

  updateFiscalProfile(
    token: string,
    orgId: string,
    input: UpdateFiscalProfileRequest,
  ) {
    return apiRequest<{ profile: OrganizationFiscalProfile }>(
      `/api/v1/organizations/${orgId}/fiscal/profile`,
      { method: "PATCH", token, body: input },
    );
  },

  listFiscalInvoices(token: string, orgId: string) {
    return apiRequest<{ invoices: FiscalInvoice[] }>(
      `/api/v1/organizations/${orgId}/fiscal/invoices`,
      { token },
    );
  },

  issueFiscalInvoice(
    token: string,
    orgId: string,
    input: IssueInvoiceRequest,
  ) {
    return apiRequest<{ invoice: FiscalInvoice; idempotent_replay: boolean }>(
      `/api/v1/organizations/${orgId}/fiscal/invoices`,
      { method: "POST", token, body: input },
    );
  },

  cancelFiscalInvoice(token: string, orgId: string, invoiceId: string) {
    return apiRequest<{ invoice: FiscalInvoice }>(
      `/api/v1/organizations/${orgId}/fiscal/invoices/${invoiceId}/cancel`,
      { method: "POST", token },
    );
  },
};
