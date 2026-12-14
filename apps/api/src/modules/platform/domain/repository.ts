import type {
  AddDomainRequest,
  AuditLogEntry,
  AuthUser,
  BusinessIndication,
  BusinessProfile,
  CreateBusinessIndicationRequest,
  CreateBusinessReportRequest,
  CreateOrganizationRequest,
  CreateServiceReceiptRequest,
  IndicationsSummary,
  InviteMemberRequest,
  MemberRole,
  MemberStatus,
  OrganizationDetail,
  OrganizationDomain,
  OrganizationMember,
  OrganizationSettings,
  PublicStorefrontPayload,
  ReplyIndicationRequest,
  ServiceReceipt,
  UpdateBusinessProfileRequest,
  UpdateMemberRequest,
  UpdateOrganizationRequest,
  UpdateOrganizationSettingsRequest,
} from "@flowsync/shared-types";

export interface StoredUser extends AuthUser {
  password_hash: string;
}

export interface AppendAuditLogInput {
  organization_id: string;
  actor_type: "user" | "agent" | "system";
  actor_id: string | null;
  action: string;
  resource_type: string;
  resource_id: string | null;
  metadata?: Record<string, unknown>;
}

export interface PlatformRepository {
  // Optional provider-managed Auth (used by SupabasePlatformRepository)
  registerAccount?(input: {
    email: string;
    password: string;
    full_name: string;
  }): Promise<{ access_token: string; user: AuthUser }>;
  loginAccount?(input: {
    email: string;
    password: string;
  }): Promise<{ access_token: string; user: AuthUser }>;

  // Users
  createUser(input: {
    email: string;
    full_name: string;
    password_hash: string;
  }): Promise<StoredUser>;
  findUserByEmail(email: string): Promise<StoredUser | undefined>;
  findUserById(userId: string): Promise<StoredUser | undefined>;

  // Organizations & Onboarding
  createOrganizationWithOwner(
    ownerUserId: string,
    input: CreateOrganizationRequest,
  ): Promise<OrganizationDetail>;
  listOrganizationsForUser(userId: string): Promise<OrganizationDetail[]>;
  getOrganizationForUser(
    organizationId: string,
    userId: string,
  ): Promise<OrganizationDetail | undefined>;
  updateOrganization(
    organizationId: string,
    input: UpdateOrganizationRequest,
  ): Promise<OrganizationDetail>;

  // Profile & White-Label / PWA Settings
  updateBusinessProfile(
    organizationId: string,
    input: UpdateBusinessProfileRequest,
  ): Promise<BusinessProfile>;
  updateOrganizationSettings(
    organizationId: string,
    input: UpdateOrganizationSettingsRequest,
  ): Promise<OrganizationSettings>;

  // Memberships & RBAC
  getActiveMembership(
    organizationId: string,
    userId: string,
  ): Promise<{ role: MemberRole; status: MemberStatus } | undefined>;
  listMembers(organizationId: string): Promise<OrganizationMember[]>;
  inviteMember(
    organizationId: string,
    input: InviteMemberRequest,
  ): Promise<OrganizationMember>;
  updateMember(
    organizationId: string,
    targetUserId: string,
    input: UpdateMemberRequest,
  ): Promise<OrganizationMember>;

  // Domains (Multi-domain & Caddy On-Demand TLS)
  listDomains(organizationId: string): Promise<OrganizationDomain[]>;
  addDomain(
    organizationId: string,
    input: AddDomainRequest,
  ): Promise<OrganizationDomain>;
  verifyDomain(
    organizationId: string,
    domainId: string,
  ): Promise<OrganizationDomain>;
  isDomainAllowedForTls(domain: string): Promise<boolean>;

  // Public Discovery (Storefront / Meta Muse / Directory)
  resolvePublicStorefrontBySlug(
    slug: string,
  ): Promise<PublicStorefrontPayload | undefined>;
  resolvePublicStorefrontByDomain(
    domain: string,
  ): Promise<PublicStorefrontPayload | undefined>;
  listPublicDirectory(filters?: {
    city?: string;
    neighborhood?: string;
    category?: string;
    q?: string;
    limit?: number;
  }): Promise<PublicStorefrontPayload[]>;

  // Neighbor Indications & Contact Leads (Map / Indica+ mechanics)
  listBusinessIndications(
    slug: string,
    limit?: number,
  ): Promise<{ indications: BusinessIndication[]; summary: IndicationsSummary }>;
  listOrganizationIndications(
    organizationId: string,
    limit?: number,
  ): Promise<{ indications: BusinessIndication[]; summary: IndicationsSummary }>;
  addBusinessIndication(
    slug: string,
    input: CreateBusinessIndicationRequest,
    meta?: { ipHash?: string | null },
  ): Promise<{
    indication: BusinessIndication;
    indications_count: number;
    rating_avg: number;
    reviews_count: number;
    highlight_quote: string | null;
  }>;
  replyToIndication(
    organizationId: string,
    indicationId: string,
    input: ReplyIndicationRequest,
  ): Promise<BusinessIndication>;
  createBusinessReport(
    slug: string,
    input: CreateBusinessReportRequest,
  ): Promise<{ id: string; status: string }>;
  recordWhatsappContactClick(slug: string): Promise<{ whatsapp_clicks_count: number }>;

  // Digital Service Receipts (Paid feature + Verified Review Loop)
  createServiceReceipt(
    organizationId: string,
    input: CreateServiceReceiptRequest,
  ): Promise<ServiceReceipt>;
  listServiceReceipts(
    organizationId: string,
    limit?: number,
  ): Promise<ServiceReceipt[]>;
  getPublicReceiptByCode(code: string): Promise<
    | {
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
      }
    | undefined
  >;

  // Audit Logs
  appendAuditLog(input: AppendAuditLogInput): Promise<AuditLogEntry>;
  listAuditLogs(
    organizationId: string,
    limit?: number,
  ): Promise<AuditLogEntry[]>;
}
