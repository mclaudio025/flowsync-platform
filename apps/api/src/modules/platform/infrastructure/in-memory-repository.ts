import crypto from "node:crypto";
import type {
  AddDomainRequest,
  AuditLogEntry,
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
  OrganizationStatus,
  PublicStorefrontPayload,
  ReplyIndicationRequest,
  ServiceReceipt,
  UpdateBusinessProfileRequest,
  UpdateMemberRequest,
  UpdateOrganizationRequest,
  UpdateOrganizationSettingsRequest,
} from "@flowsync/shared-types";
import {
  DEMO_ORG_ID,
  DEMO_ORG_SLUG,
  PETSHOP_DEMO_ORG_ID,
  PETSHOP_DEMO_ORG_SLUG,
} from "../../agent-gateway/store.js";
import { PlatformError } from "../domain/errors.js";
import type {
  AppendAuditLogInput,
  PlatformRepository,
  StoredUser,
} from "../domain/repository.js";
import { hashPassword } from "./auth-service.js";

interface OrgRecord {
  id: string;
  name: string;
  slug: string;
  status: OrganizationStatus;
  timezone: string;
  created_at: string;
  updated_at: string;
}

interface MemberRecord {
  organization_id: string;
  user_id: string;
  role: MemberRole;
  status: MemberStatus;
  created_at: string;
}

export class InMemoryPlatformRepository implements PlatformRepository {
  private readonly baseDomain: string;
  private readonly users = new Map<string, StoredUser>();
  private readonly usersByEmail = new Map<string, string>();
  private readonly orgs = new Map<string, OrgRecord>();
  private readonly orgsBySlug = new Map<string, string>();
  private readonly profiles = new Map<string, BusinessProfile>();
  private readonly settings = new Map<string, OrganizationSettings>();
  private readonly members = new Map<string, MemberRecord>();
  private readonly domains = new Map<string, OrganizationDomain>();
  private readonly domainsByName = new Map<string, string>();
  private readonly indications = new Map<string, BusinessIndication[]>();
  private readonly indicationPhoneHashes = new Map<string, Set<string>>();
  private readonly receipts = new Map<string, ServiceReceipt>();
  private readonly receiptsByCode = new Map<string, string>();
  private readonly reports: Array<{
    id: string;
    organization_id: string;
    reason: string;
    details: string | null;
    created_at: string;
  }> = [];
  private readonly auditLogs: AuditLogEntry[] = [];

  constructor(options?: { baseDomain?: string; seedDemo?: boolean }) {
    this.baseDomain = (
      options?.baseDomain ??
      process.env.PLATFORM_BASE_DOMAIN ??
      "flowsync.local"
    ).toLowerCase();

    if (options?.seedDemo !== false) {
      this.seedDemoTenant();
    }
  }

  private seedDemoTenant(): void {
    const now = new Date().toISOString();
    const demoOwnerId = "00000000-0000-4000-8000-000000000001";
    const demoUser: StoredUser = {
      id: demoOwnerId,
      email: "demo@flowsync.local",
      full_name: "Gestor Demo BarberFlow",
      password_hash: hashPassword("FlowSync123!"),
      created_at: now,
    };
    this.users.set(demoOwnerId, demoUser);
    this.usersByEmail.set(demoUser.email, demoOwnerId);

    this.orgs.set(DEMO_ORG_ID, {
      id: DEMO_ORG_ID,
      name: "BarberFlow Studio (Piloto FlowSync)",
      slug: DEMO_ORG_SLUG,
      status: "active",
      timezone: "America/Fortaleza",
      created_at: now,
      updated_at: now,
    });
    this.orgsBySlug.set(DEMO_ORG_SLUG, DEMO_ORG_ID);

    this.profiles.set(DEMO_ORG_ID, {
      organization_id: DEMO_ORG_ID,
      legal_name: "BarberFlow Studio Ltda",
      display_name: "BarberFlow Studio (Piloto FlowSync)",
      description:
        "Agendamento online instantâneo via aplicativo PWA ou por agentes de IA como o Meta Muse.",
      business_category: "HairSalon",
      email: "contato@barberflow.local",
      phone: "+55 85 99999-0000",
      address_line: "Av. Santos Dumont, 1200",
      neighborhood: "Aldeota",
      service_neighborhoods: ["Aldeota", "Meireles", "Dionísio Torres"],
      city: "Fortaleza",
      state: "CE",
      latitude: -3.7327,
      longitude: -38.5067,
      hide_exact_address: false,
      visit_fee_label: "Agendamento grátis",
      available_this_week: true,
      isolate_storefront: true,
      service_mode: "booking",
      featured_tier: "featured",
      indications_count: 42,
      rating_avg: 4.9,
      reviews_count: 42,
      highlight_quote: "Corte impecável, pontualidade e agendamento pelo celular em segundos.",
      whatsapp_clicks_count: 87,
      website_url: null,
      logo_url: null,
      gallery_photos: [],
      photo_rights_confirmed_at: null,
      public_status: true,
    });

    this.settings.set(DEMO_ORG_ID, {
      organization_id: DEMO_ORG_ID,
      brand_primary: "#C99746",
      brand_secondary: "#15A6A0",
      custom_domain: null,
      pwa_enabled: true,
      settings: { theme_preset: "dark_luxury" },
    });

    this.members.set(`${DEMO_ORG_ID}:${demoOwnerId}`, {
      organization_id: DEMO_ORG_ID,
      user_id: demoOwnerId,
      role: "owner",
      status: "active",
      created_at: now,
    });

    const defaultDomain = `${DEMO_ORG_SLUG}.${this.baseDomain}`;
    const domainId = crypto.randomUUID();
    this.domains.set(domainId, {
      id: domainId,
      organization_id: DEMO_ORG_ID,
      domain: defaultDomain,
      is_primary: true,
      verification_status: "verified",
      verification_token: "flowsync-demo-verified",
      verified_at: now,
      created_at: now,
    });
    this.domainsByName.set(defaultDomain, domainId);

    this.auditLogs.push({
      id: crypto.randomUUID(),
      organization_id: DEMO_ORG_ID,
      actor_type: "system",
      actor_id: "seed",
      action: "organization.created",
      resource_type: "organization",
      resource_id: DEMO_ORG_ID,
      metadata: { slug: DEMO_ORG_SLUG, seeded: true },
      created_at: now,
    });

    // Second real demo tenant: PetCare Banho & Tosa (proves multi-tenant white-label without code fork)
    this.orgs.set(PETSHOP_DEMO_ORG_ID, {
      id: PETSHOP_DEMO_ORG_ID,
      name: "PetCare Banho & Tosa",
      slug: PETSHOP_DEMO_ORG_SLUG,
      status: "active",
      timezone: "America/Fortaleza",
      created_at: now,
      updated_at: now,
    });
    this.orgsBySlug.set(PETSHOP_DEMO_ORG_SLUG, PETSHOP_DEMO_ORG_ID);

    this.profiles.set(PETSHOP_DEMO_ORG_ID, {
      organization_id: PETSHOP_DEMO_ORG_ID,
      legal_name: "PetCare Serviços Pet Ltda",
      display_name: "PetCare Banho & Tosa",
      description:
        "Banho, tosa na tesoura, hidratação e bem-estar pet com agendamento instantâneo pelo app PWA ou pelo Meta Muse.",
      business_category: "PetStore",
      email: "contato@petcare.local",
      phone: "+55 85 98888-1122",
      address_line: "Rua Monsenhor Tabosa, 840",
      neighborhood: "Meireles",
      service_neighborhoods: ["Meireles", "Praia de Iracema", "Aldeota"],
      city: "Fortaleza",
      state: "CE",
      latitude: -3.7261,
      longitude: -38.4975,
      hide_exact_address: false,
      visit_fee_label: "Avaliação grátis",
      available_this_week: true,
      isolate_storefront: false,
      service_mode: "booking",
      featured_tier: "indicated",
      indications_count: 28,
      rating_avg: 4.8,
      reviews_count: 28,
      highlight_quote: "Cuidado carinhoso com meu pet, saiu cheiroso e super tranquilo!",
      whatsapp_clicks_count: 54,
      website_url: null,
      logo_url: null,
      gallery_photos: [],
      photo_rights_confirmed_at: null,
      public_status: true,
    });

    this.settings.set(PETSHOP_DEMO_ORG_ID, {
      organization_id: PETSHOP_DEMO_ORG_ID,
      brand_primary: "#15A6A0",
      brand_secondary: "#E07A38",
      custom_domain: null,
      pwa_enabled: true,
      settings: { theme_preset: "classic_light" },
    });

    this.members.set(`${PETSHOP_DEMO_ORG_ID}:${demoOwnerId}`, {
      organization_id: PETSHOP_DEMO_ORG_ID,
      user_id: demoOwnerId,
      role: "owner",
      status: "active",
      created_at: now,
    });

    const petDomain = `${PETSHOP_DEMO_ORG_SLUG}.${this.baseDomain}`;
    const petDomainId = crypto.randomUUID();
    this.domains.set(petDomainId, {
      id: petDomainId,
      organization_id: PETSHOP_DEMO_ORG_ID,
      domain: petDomain,
      is_primary: true,
      verification_status: "verified",
      verification_token: "flowsync-petcare-verified",
      verified_at: now,
      created_at: now,
    });
    this.domainsByName.set(petDomain, petDomainId);

    this.auditLogs.push({
      id: crypto.randomUUID(),
      organization_id: PETSHOP_DEMO_ORG_ID,
      actor_type: "system",
      actor_id: "seed",
      action: "organization.created",
      resource_type: "organization",
      resource_id: PETSHOP_DEMO_ORG_ID,
      metadata: { slug: PETSHOP_DEMO_ORG_SLUG, category: "PetStore", seeded: true },
      created_at: now,
    });
  }

  async createUser(input: {
    email: string;
    full_name: string;
    password_hash: string;
  }): Promise<StoredUser> {
    const email = input.email.trim().toLowerCase();
    if (this.usersByEmail.has(email)) {
      throw new PlatformError(
        409,
        "VALIDATION_ERROR",
        "Já existe uma conta cadastrada com este e-mail.",
      );
    }
    const user: StoredUser = {
      id: crypto.randomUUID(),
      email,
      full_name: input.full_name.trim(),
      password_hash: input.password_hash,
      created_at: new Date().toISOString(),
    };
    this.users.set(user.id, user);
    this.usersByEmail.set(email, user.id);
    return user;
  }

  async findUserByEmail(email: string): Promise<StoredUser | undefined> {
    const id = this.usersByEmail.get(email.trim().toLowerCase());
    return id ? this.users.get(id) : undefined;
  }

  async findUserById(userId: string): Promise<StoredUser | undefined> {
    return this.users.get(userId);
  }

  async createOrganizationWithOwner(
    ownerUserId: string,
    input: CreateOrganizationRequest,
  ): Promise<OrganizationDetail> {
    const slug = input.slug.trim().toLowerCase();
    if (this.orgsBySlug.has(slug)) {
      throw new PlatformError(
        409,
        "VALIDATION_ERROR",
        `O slug "${slug}" já está em uso por outro estabelecimento.`,
      );
    }

    const now = new Date().toISOString();
    const orgId = crypto.randomUUID();
    const org: OrgRecord = {
      id: orgId,
      name: input.name.trim(),
      slug,
      status: "active",
      timezone: input.timezone,
      created_at: now,
      updated_at: now,
    };
    this.orgs.set(orgId, org);
    this.orgsBySlug.set(slug, orgId);

    const profile: BusinessProfile = {
      organization_id: orgId,
      legal_name: null,
      display_name: input.name.trim(),
      description: `Agende online em ${input.name.trim()} pelo app PWA ou pelo seu agente de IA.`,
      business_category: input.business_category,
      email: null,
      phone: input.phone ?? null,
      address_line: null,
      neighborhood: input.neighborhood ?? null,
      service_neighborhoods: input.neighborhood ? [input.neighborhood] : [],
      city: input.city ?? null,
      state: input.state ?? null,
      latitude: input.latitude ?? null,
      longitude: input.longitude ?? null,
      hide_exact_address: false,
      visit_fee_label: null,
      available_this_week: true,
      isolate_storefront: false,
      service_mode: input.service_mode ?? "both",
      featured_tier: "free",
      indications_count: 0,
      rating_avg: 0,
      reviews_count: 0,
      highlight_quote: null,
      whatsapp_clicks_count: 0,
      website_url: null,
      logo_url: null,
      gallery_photos: [],
      photo_rights_confirmed_at: null,
      public_status: true,
    };
    this.profiles.set(orgId, profile);

    const settings: OrganizationSettings = {
      organization_id: orgId,
      brand_primary: "#3157D5",
      brand_secondary: "#15A6A0",
      custom_domain: null,
      pwa_enabled: true,
      settings: {},
    };
    this.settings.set(orgId, settings);

    this.members.set(`${orgId}:${ownerUserId}`, {
      organization_id: orgId,
      user_id: ownerUserId,
      role: "owner",
      status: "active",
      created_at: now,
    });

    const defaultDomain = `${slug}.${this.baseDomain}`;
    if (!this.domainsByName.has(defaultDomain)) {
      const domainId = crypto.randomUUID();
      this.domains.set(domainId, {
        id: domainId,
        organization_id: orgId,
        domain: defaultDomain,
        is_primary: true,
        verification_status: "verified",
        verification_token: crypto.randomBytes(16).toString("hex"),
        verified_at: now,
        created_at: now,
      });
      this.domainsByName.set(defaultDomain, domainId);
    }

    await this.appendAuditLog({
      organization_id: orgId,
      actor_type: "user",
      actor_id: ownerUserId,
      action: "organization.created",
      resource_type: "organization",
      resource_id: orgId,
      metadata: { slug, category: input.business_category },
    });

    return this.buildOrgDetail(org, "owner");
  }

  async listOrganizationsForUser(userId: string): Promise<OrganizationDetail[]> {
    const results: OrganizationDetail[] = [];
    for (const member of this.members.values()) {
      if (member.user_id === userId && member.status === "active") {
        const org = this.orgs.get(member.organization_id);
        if (org) {
          results.push(this.buildOrgDetail(org, member.role));
        }
      }
    }
    return results.sort((a, b) => b.created_at.localeCompare(a.created_at));
  }

  async getOrganizationForUser(
    organizationId: string,
    userId: string,
  ): Promise<OrganizationDetail | undefined> {
    const member = this.members.get(`${organizationId}:${userId}`);
    if (!member || member.status !== "active") return undefined;
    const org = this.orgs.get(organizationId);
    if (!org) return undefined;
    return this.buildOrgDetail(org, member.role);
  }

  async updateOrganization(
    organizationId: string,
    input: UpdateOrganizationRequest,
  ): Promise<OrganizationDetail> {
    const org = this.orgs.get(organizationId);
    if (!org) {
      throw new PlatformError(404, "RESOURCE_NOT_FOUND", "Organização não encontrada.");
    }
    if (input.name !== undefined) org.name = input.name;
    if (input.timezone !== undefined) org.timezone = input.timezone;
    if (input.status !== undefined) org.status = input.status;
    org.updated_at = new Date().toISOString();
    return this.buildOrgDetail(org, "owner");
  }

  async updateBusinessProfile(
    organizationId: string,
    input: UpdateBusinessProfileRequest,
  ): Promise<BusinessProfile> {
    const existing = this.profiles.get(organizationId);
    if (!existing) {
      throw new PlatformError(404, "RESOURCE_NOT_FOUND", "Perfil comercial não encontrado.");
    }
    const { photo_rights_confirmed, ...rest } = input;
    const updated: BusinessProfile = {
      ...existing,
      ...rest,
      photo_rights_confirmed_at:
        photo_rights_confirmed === true
          ? new Date().toISOString()
          : existing.photo_rights_confirmed_at ?? null,
      organization_id: organizationId,
    };
    this.profiles.set(organizationId, updated);
    return updated;
  }

  async updateOrganizationSettings(
    organizationId: string,
    input: UpdateOrganizationSettingsRequest,
  ): Promise<OrganizationSettings> {
    const existing = this.settings.get(organizationId);
    if (!existing) {
      throw new PlatformError(404, "RESOURCE_NOT_FOUND", "Configurações não encontradas.");
    }
    const updated: OrganizationSettings = {
      ...existing,
      ...(input.brand_primary !== undefined ? { brand_primary: input.brand_primary } : {}),
      ...(input.brand_secondary !== undefined ? { brand_secondary: input.brand_secondary } : {}),
      ...(input.pwa_enabled !== undefined ? { pwa_enabled: input.pwa_enabled } : {}),
      ...(input.settings !== undefined
        ? { settings: { ...existing.settings, ...input.settings } }
        : {}),
      organization_id: organizationId,
    };
    this.settings.set(organizationId, updated);
    return updated;
  }

  async getActiveMembership(
    organizationId: string,
    userId: string,
  ): Promise<{ role: MemberRole; status: MemberStatus } | undefined> {
    const member = this.members.get(`${organizationId}:${userId}`);
    if (!member || member.status !== "active") return undefined;
    return { role: member.role, status: member.status };
  }

  async listMembers(organizationId: string): Promise<OrganizationMember[]> {
    const list: OrganizationMember[] = [];
    for (const member of this.members.values()) {
      if (member.organization_id !== organizationId) continue;
      const user = this.users.get(member.user_id);
      if (!user) continue;
      list.push({
        organization_id: member.organization_id,
        user_id: member.user_id,
        email: user.email,
        full_name: user.full_name,
        role: member.role,
        status: member.status,
        created_at: member.created_at,
      });
    }
    return list;
  }

  async inviteMember(
    organizationId: string,
    input: InviteMemberRequest,
  ): Promise<OrganizationMember> {
    const email = input.email.trim().toLowerCase();
    let user = await this.findUserByEmail(email);
    const now = new Date().toISOString();

    if (!user) {
      user = await this.createUser({
        email,
        full_name: input.full_name?.trim() || email.split("@")[0] || "Membro",
        password_hash: hashPassword(crypto.randomBytes(24).toString("hex")),
      });
    }

    const key = `${organizationId}:${user.id}`;
    if (this.members.has(key)) {
      throw new PlatformError(
        409,
        "VALIDATION_ERROR",
        "Este usuário já faz parte da organização.",
      );
    }

    const record: MemberRecord = {
      organization_id: organizationId,
      user_id: user.id,
      role: input.role,
      status: "active",
      created_at: now,
    };
    this.members.set(key, record);

    return {
      organization_id: organizationId,
      user_id: user.id,
      email: user.email,
      full_name: user.full_name,
      role: record.role,
      status: record.status,
      created_at: record.created_at,
    };
  }

  async updateMember(
    organizationId: string,
    targetUserId: string,
    input: UpdateMemberRequest,
  ): Promise<OrganizationMember> {
    const key = `${organizationId}:${targetUserId}`;
    const existing = this.members.get(key);
    if (!existing) {
      throw new PlatformError(404, "RESOURCE_NOT_FOUND", "Membro não encontrado.");
    }

    const nextRole = input.role ?? existing.role;
    const nextStatus = input.status ?? existing.status;

    // Last active owner protection
    if (
      existing.role === "owner" &&
      existing.status === "active" &&
      (nextRole !== "owner" || nextStatus !== "active")
    ) {
      let activeOwners = 0;
      for (const m of this.members.values()) {
        if (
          m.organization_id === organizationId &&
          m.role === "owner" &&
          m.status === "active"
        ) {
          activeOwners += 1;
        }
      }
      if (activeOwners <= 1) {
        throw new PlatformError(
          409,
          "FORBIDDEN",
          "Não é permitido rebaixar ou desativar o último owner ativo da organização.",
        );
      }
    }

    existing.role = nextRole;
    existing.status = nextStatus;

    const user = this.users.get(targetUserId);
    return {
      organization_id: organizationId,
      user_id: targetUserId,
      email: user?.email ?? "",
      full_name: user?.full_name ?? "",
      role: existing.role,
      status: existing.status,
      created_at: existing.created_at,
    };
  }

  async listDomains(organizationId: string): Promise<OrganizationDomain[]> {
    const results: OrganizationDomain[] = [];
    for (const d of this.domains.values()) {
      if (d.organization_id === organizationId) {
        results.push(d);
      }
    }
    return results.sort((a, b) => Number(b.is_primary) - Number(a.is_primary));
  }

  async addDomain(
    organizationId: string,
    input: AddDomainRequest,
  ): Promise<OrganizationDomain> {
    const normalized = input.domain.trim().toLowerCase();
    if (this.domainsByName.has(normalized)) {
      throw new PlatformError(
        409,
        "VALIDATION_ERROR",
        `O domínio "${normalized}" já está registrado na plataforma.`,
      );
    }

    if (input.is_primary) {
      for (const d of this.domains.values()) {
        if (d.organization_id === organizationId) {
          d.is_primary = false;
        }
      }
    }

    const domain: OrganizationDomain = {
      id: crypto.randomUUID(),
      organization_id: organizationId,
      domain: normalized,
      is_primary: input.is_primary,
      verification_status: "pending",
      verification_token: `flowsync-verify=${crypto.randomBytes(12).toString("hex")}`,
      verified_at: null,
      created_at: new Date().toISOString(),
    };
    this.domains.set(domain.id, domain);
    this.domainsByName.set(normalized, domain.id);
    return domain;
  }

  async verifyDomain(
    organizationId: string,
    domainId: string,
  ): Promise<OrganizationDomain> {
    const existing = this.domains.get(domainId);
    if (!existing || existing.organization_id !== organizationId) {
      throw new PlatformError(404, "RESOURCE_NOT_FOUND", "Domínio não encontrado.");
    }
    existing.verification_status = "verified";
    existing.verified_at = new Date().toISOString();

    const orgSettings = this.settings.get(organizationId);
    if (orgSettings && !existing.domain.endsWith(`.${this.baseDomain}`)) {
      orgSettings.custom_domain = existing.domain;
    }

    return existing;
  }

  async isDomainAllowedForTls(domain: string): Promise<boolean> {
    const normalized = domain.trim().toLowerCase();
    if (normalized === "localhost" || normalized === this.baseDomain) {
      return true;
    }
    const id = this.domainsByName.get(normalized);
    if (!id) return false;
    const record = this.domains.get(id);
    return Boolean(record && record.verification_status === "verified");
  }

  async resolvePublicStorefrontBySlug(
    slug: string,
  ): Promise<PublicStorefrontPayload | undefined> {
    const orgId = this.orgsBySlug.get(slug.trim().toLowerCase());
    if (!orgId) return undefined;
    return this.buildPublicStorefront(orgId);
  }

  async resolvePublicStorefrontByDomain(
    domain: string,
  ): Promise<PublicStorefrontPayload | undefined> {
    const domainId = this.domainsByName.get(domain.trim().toLowerCase());
    if (!domainId) return undefined;
    const domainRecord = this.domains.get(domainId);
    if (!domainRecord || domainRecord.verification_status !== "verified") {
      return undefined;
    }
    return this.buildPublicStorefront(domainRecord.organization_id);
  }

  async listPublicDirectory(filters?: {
    city?: string;
    neighborhood?: string;
    category?: string;
    q?: string;
    limit?: number;
  }): Promise<PublicStorefrontPayload[]> {
    const norm = (val: string | null | undefined) =>
      (val ?? "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .trim();

    const cityFilter = norm(filters?.city);
    const neighborhoodFilter = norm(filters?.neighborhood);
    const categoryFilter = norm(filters?.category);
    const queryFilter = norm(filters?.q);
    const limit = Math.min(Math.max(filters?.limit ?? 60, 1), 100);

    const tierRank = (tier?: string) =>
      tier === "featured" ? 0 : tier === "indicated" ? 1 : 2;

    const results: PublicStorefrontPayload[] = [];
    for (const org of this.orgs.values()) {
      const sf = this.buildPublicStorefront(org.id);
      if (!sf) continue;

      if (cityFilter && !norm(sf.city).includes(cityFilter)) continue;
      if (neighborhoodFilter) {
        const areaText = norm(
          `${sf.neighborhood ?? ""} ${(sf.service_neighborhoods ?? []).join(" ")} ${sf.address_line ?? ""}`,
        );
        if (!areaText.includes(neighborhoodFilter)) continue;
      }
      if (categoryFilter && norm(sf.business_category) !== categoryFilter) {
        continue;
      }
      if (queryFilter) {
        const haystack = norm(
          `${sf.display_name} ${sf.description ?? ""} ${sf.business_category} ${sf.city ?? ""} ${sf.neighborhood ?? ""} ${(sf.service_neighborhoods ?? []).join(" ")} ${sf.address_line ?? ""}`,
        );
        if (!haystack.includes(queryFilter)) continue;
      }

      results.push(sf);
    }

    results.sort((a, b) => {
      const tDiff = tierRank(a.featured_tier) - tierRank(b.featured_tier);
      if (tDiff !== 0) return tDiff;
      const iDiff = (b.indications_count ?? 0) - (a.indications_count ?? 0);
      if (iDiff !== 0) return iDiff;
      return (b.rating_avg ?? 0) - (a.rating_avg ?? 0);
    });

    return results.slice(0, limit);
  }

  private computeIndicationsSummary(list: BusinessIndication[]): IndicationsSummary {
    const breakdown = { "5": 0, "4": 0, "3": 0, "2": 0, "1": 0 };
    const tagCounts = new Map<string, number>();
    let sum = 0;
    let verifiedCount = 0;
    for (const item of list) {
      const r = Math.min(5, Math.max(1, Math.round(item.rating))) as 1 | 2 | 3 | 4 | 5;
      breakdown[String(r) as keyof typeof breakdown] += 1;
      sum += r;
      if (item.verified_service) verifiedCount += 1;
      for (const tag of item.tags ?? []) {
        tagCounts.set(tag, (tagCounts.get(tag) ?? 0) + 1);
      }
    }
    const top_tags = Array.from(tagCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([tag, count]) => ({ tag, count }));
    return {
      total: list.length,
      verified_count: verifiedCount,
      rating_avg: list.length > 0 ? Number((sum / list.length).toFixed(2)) : 0,
      breakdown,
      top_tags,
    };
  }

  async listBusinessIndications(
    slug: string,
    limit = 20,
  ): Promise<{ indications: BusinessIndication[]; summary: IndicationsSummary }> {
    const orgId = this.orgsBySlug.get(slug.trim().toLowerCase());
    if (!orgId) {
      return { indications: [], summary: this.computeIndicationsSummary([]) };
    }
    const list = this.indications.get(orgId) ?? [];
    return {
      indications: list.slice(0, limit),
      summary: this.computeIndicationsSummary(list),
    };
  }

  async listOrganizationIndications(
    organizationId: string,
    limit = 50,
  ): Promise<{ indications: BusinessIndication[]; summary: IndicationsSummary }> {
    const list = this.indications.get(organizationId) ?? [];
    return {
      indications: list.slice(0, limit),
      summary: this.computeIndicationsSummary(list),
    };
  }

  async addBusinessIndication(
    slug: string,
    input: CreateBusinessIndicationRequest,
    _meta?: { ipHash?: string | null },
  ): Promise<{
    indication: BusinessIndication;
    indications_count: number;
    rating_avg: number;
    reviews_count: number;
    highlight_quote: string | null;
  }> {
    const orgId = this.orgsBySlug.get(slug.trim().toLowerCase());
    if (!orgId) {
      throw new PlatformError(404, "RESOURCE_NOT_FOUND", "Profissional não encontrado.");
    }
    const profile = this.profiles.get(orgId);
    if (!profile || !profile.public_status) {
      throw new PlatformError(404, "RESOURCE_NOT_FOUND", "Profissional não publicado.");
    }

    let verifiedService = false;
    let linkedReceipt: ServiceReceipt | undefined;
    if (input.receipt_code?.trim()) {
      const normalizedCode = input.receipt_code.trim().toUpperCase();
      const recId = this.receiptsByCode.get(normalizedCode);
      const rec = recId ? this.receipts.get(recId) : undefined;
      if (!rec || rec.organization_id !== orgId) {
        throw new PlatformError(
          404,
          "RESOURCE_NOT_FOUND",
          "Código de recibo inválido para este profissional.",
        );
      }
      if (rec.reviewed_at) {
        throw new PlatformError(
          409,
          "IDEMPOTENCY_CONFLICT",
          "Este recibo já foi avaliado anteriormente.",
        );
      }
      verifiedService = true;
      linkedReceipt = rec;
    }

    const phoneDigits = input.author_phone.replace(/\D/g, "");
    const phoneHash = crypto
      .createHash("sha256")
      .update(`${orgId}:${phoneDigits}`)
      .digest("hex");

    const seenPhones = this.indicationPhoneHashes.get(orgId) ?? new Set<string>();
    if (!verifiedService && seenPhones.has(phoneHash)) {
      throw new PlatformError(
        409,
        "IDEMPOTENCY_CONFLICT",
        "Este número de WhatsApp já enviou uma indicação para este profissional.",
      );
    }
    seenPhones.add(phoneHash);
    this.indicationPhoneHashes.set(orgId, seenPhones);

    const now = new Date().toISOString();
    const indication: BusinessIndication = {
      id: crypto.randomUUID(),
      organization_id: orgId,
      author_name: input.author_name.trim(),
      author_neighborhood: input.author_neighborhood?.trim() || null,
      rating: input.rating,
      comment: input.comment?.trim() || null,
      tags: Array.from(new Set((input.tags ?? []).map((t) => t.trim()).filter(Boolean))).slice(0, 5),
      verified_service: verifiedService,
      receipt_id: linkedReceipt?.id ?? null,
      owner_reply: null,
      owner_replied_at: null,
      created_at: now,
    };

    if (linkedReceipt) {
      this.receipts.set(linkedReceipt.id, { ...linkedReceipt, reviewed_at: now });
    }

    const existingList = this.indications.get(orgId) ?? [];
    existingList.unshift(indication);
    this.indications.set(orgId, existingList);

    const prevCount = profile.reviews_count ?? 0;
    const prevAvg = profile.rating_avg ?? 0;
    const newReviewsCount = prevCount + 1;
    const newRatingAvg = Number(
      ((prevAvg * prevCount + input.rating) / newReviewsCount).toFixed(2),
    );
    const newIndicationsCount = (profile.indications_count ?? 0) + 1;
    const newQuote =
      indication.comment && indication.comment.length >= 6
        ? indication.comment
        : profile.highlight_quote ?? null;

    this.profiles.set(orgId, {
      ...profile,
      indications_count: newIndicationsCount,
      reviews_count: newReviewsCount,
      rating_avg: newRatingAvg,
      highlight_quote: newQuote,
    });

    return {
      indication,
      indications_count: newIndicationsCount,
      rating_avg: newRatingAvg,
      reviews_count: newReviewsCount,
      highlight_quote: newQuote,
    };
  }

  async replyToIndication(
    organizationId: string,
    indicationId: string,
    input: ReplyIndicationRequest,
  ): Promise<BusinessIndication> {
    const list = this.indications.get(organizationId) ?? [];
    const target = list.find((i) => i.id === indicationId);
    if (!target) {
      throw new PlatformError(404, "RESOURCE_NOT_FOUND", "Avaliação não encontrada.");
    }
    target.owner_reply = input.owner_reply.trim();
    target.owner_replied_at = new Date().toISOString();
    return target;
  }

  async createServiceReceipt(
    organizationId: string,
    input: CreateServiceReceiptRequest,
  ): Promise<ServiceReceipt> {
    const profile = this.profiles.get(organizationId);
    if (!profile) {
      throw new PlatformError(404, "RESOURCE_NOT_FOUND", "Estabelecimento não encontrado.");
    }
    const now = new Date().toISOString();
    const shortCode = `FS-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
    const receipt: ServiceReceipt = {
      id: crypto.randomUUID(),
      organization_id: organizationId,
      receipt_code: shortCode,
      customer_name: input.customer_name.trim(),
      customer_phone: input.customer_phone?.trim() || null,
      service_description: input.service_description.trim(),
      amount_cents: input.amount_cents,
      payment_method: input.payment_method,
      notes: input.notes?.trim() || null,
      issued_by_name: profile.display_name,
      issuer_document: input.issuer_document?.trim() || null,
      issued_at: now,
      reviewed_at: null,
      created_at: now,
    };
    this.receipts.set(receipt.id, receipt);
    this.receiptsByCode.set(shortCode, receipt.id);
    return receipt;
  }

  async listServiceReceipts(
    organizationId: string,
    limit = 30,
  ): Promise<ServiceReceipt[]> {
    return Array.from(this.receipts.values())
      .filter((r) => r.organization_id === organizationId)
      .sort((a, b) => b.issued_at.localeCompare(a.issued_at))
      .slice(0, limit);
  }

  async getPublicReceiptByCode(code: string) {
    const id = this.receiptsByCode.get(code.trim().toUpperCase());
    if (!id) return undefined;
    const receipt = this.receipts.get(id);
    if (!receipt) return undefined;
    const org = this.orgs.get(receipt.organization_id);
    const profile = this.profiles.get(receipt.organization_id);
    const settings = this.settings.get(receipt.organization_id);
    if (!org || !profile || !settings) return undefined;
    return {
      receipt,
      business: {
        slug: org.slug,
        display_name: profile.display_name,
        business_category: profile.business_category,
        phone: profile.phone ?? null,
        neighborhood: profile.neighborhood ?? null,
        city: profile.city ?? null,
        state: profile.state ?? null,
        logo_url: profile.logo_url ?? null,
        brand_primary: settings.brand_primary,
      },
    };
  }

  async createBusinessReport(
    slug: string,
    input: CreateBusinessReportRequest,
  ): Promise<{ id: string; status: string }> {
    const orgId = this.orgsBySlug.get(slug.trim().toLowerCase());
    if (!orgId) {
      throw new PlatformError(404, "RESOURCE_NOT_FOUND", "Profissional não encontrado.");
    }
    const id = crypto.randomUUID();
    this.reports.push({
      id,
      organization_id: orgId,
      reason: input.reason,
      details: input.details?.trim() || null,
      created_at: new Date().toISOString(),
    });
    return { id, status: "open" };
  }

  async recordWhatsappContactClick(
    slug: string,
  ): Promise<{ whatsapp_clicks_count: number }> {
    const orgId = this.orgsBySlug.get(slug.trim().toLowerCase());
    if (!orgId) {
      throw new PlatformError(404, "RESOURCE_NOT_FOUND", "Profissional não encontrado.");
    }
    const profile = this.profiles.get(orgId);
    if (!profile || !profile.public_status) {
      throw new PlatformError(404, "RESOURCE_NOT_FOUND", "Profissional não publicado.");
    }
    const nextCount = (profile.whatsapp_clicks_count ?? 0) + 1;
    this.profiles.set(orgId, {
      ...profile,
      whatsapp_clicks_count: nextCount,
    });
    return { whatsapp_clicks_count: nextCount };
  }

  async appendAuditLog(input: AppendAuditLogInput): Promise<AuditLogEntry> {
    const entry: AuditLogEntry = {
      id: crypto.randomUUID(),
      organization_id: input.organization_id,
      actor_type: input.actor_type,
      actor_id: input.actor_id,
      action: input.action,
      resource_type: input.resource_type,
      resource_id: input.resource_id,
      metadata: input.metadata ?? {},
      created_at: new Date().toISOString(),
    };
    this.auditLogs.push(entry);
    return entry;
  }

  async listAuditLogs(
    organizationId: string,
    limit = 50,
  ): Promise<AuditLogEntry[]> {
    return this.auditLogs
      .filter((entry) => entry.organization_id === organizationId)
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .slice(0, limit);
  }

  private buildOrgDetail(org: OrgRecord, role: MemberRole): OrganizationDetail {
    return {
      ...org,
      role,
      profile: this.profiles.get(org.id)!,
      settings: this.settings.get(org.id)!,
    };
  }

  private buildPublicStorefront(
    orgId: string,
  ): PublicStorefrontPayload | undefined {
    const org = this.orgs.get(orgId);
    const profile = this.profiles.get(orgId);
    const settings = this.settings.get(orgId);
    if (!org || !profile || !settings) return undefined;
    if (org.status !== "active" || !profile.public_status) return undefined;

    const hideAddress = Boolean(profile.hide_exact_address);
    const publicLat =
      typeof profile.latitude === "number"
        ? hideAddress
          ? Number(profile.latitude.toFixed(2))
          : profile.latitude
        : null;
    const publicLng =
      typeof profile.longitude === "number"
        ? hideAddress
          ? Number(profile.longitude.toFixed(2))
          : profile.longitude
        : null;

    return {
      organization_id: org.id,
      slug: org.slug,
      display_name: profile.display_name,
      description: profile.description,
      business_category: profile.business_category,
      phone: profile.phone,
      address_line: hideAddress ? null : profile.address_line,
      neighborhood: profile.neighborhood ?? null,
      service_neighborhoods: profile.service_neighborhoods ?? [],
      city: profile.city,
      state: profile.state,
      latitude: publicLat,
      longitude: publicLng,
      hide_exact_address: hideAddress,
      visit_fee_label: profile.visit_fee_label ?? null,
      available_this_week: profile.available_this_week ?? true,
      isolate_storefront: Boolean(profile.isolate_storefront),
      service_mode: profile.service_mode ?? "both",
      featured_tier: profile.featured_tier ?? "free",
      indications_count: profile.indications_count ?? 0,
      rating_avg: profile.rating_avg ?? 0,
      reviews_count: profile.reviews_count ?? 0,
      highlight_quote: profile.highlight_quote ?? null,
      whatsapp_clicks_count: profile.whatsapp_clicks_count ?? 0,
      website_url: profile.website_url,
      logo_url: profile.logo_url,
      gallery_photos: profile.gallery_photos ?? [],
      timezone: org.timezone,
      brand_primary: settings.brand_primary,
      brand_secondary: settings.brand_secondary,
      theme_preset:
        settings.settings.theme_preset === "classic_light" ||
        settings.settings.theme_preset === "modern_blue"
          ? settings.settings.theme_preset
          : "dark_luxury",
      pwa_enabled: settings.pwa_enabled,
      public_status: true,
    };
  }
}
