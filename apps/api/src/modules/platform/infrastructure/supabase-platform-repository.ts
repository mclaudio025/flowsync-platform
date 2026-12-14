import crypto from "node:crypto";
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
import type { SupabaseClients } from "../../../shared/supabase.js";
import { PlatformError } from "../domain/errors.js";
import type {
  AppendAuditLogInput,
  PlatformRepository,
  StoredUser,
} from "../domain/repository.js";

export class SupabasePlatformRepository implements PlatformRepository {
  private readonly clients: SupabaseClients;
  private readonly baseDomain: string;

  constructor(clients: SupabaseClients, options?: { baseDomain?: string }) {
    this.clients = clients;
    this.baseDomain = (
      options?.baseDomain ??
      process.env.PLATFORM_BASE_DOMAIN ??
      "flowsync.local"
    ).toLowerCase();
  }

  async registerAccount(input: {
    email: string;
    password: string;
    full_name: string;
  }): Promise<{ access_token: string; user: AuthUser }> {
    const email = input.email.trim().toLowerCase();
    const fullName = input.full_name.trim();

    const { data: created, error: createError } =
      await this.clients.admin.auth.admin.createUser({
        email,
        password: input.password,
        email_confirm: true,
        user_metadata: { full_name: fullName },
      });

    if (createError || !created.user) {
      const msg = createError?.message ?? "Não foi possível criar a conta.";
      const isDuplicate = msg.toLowerCase().includes("already");
      throw new PlatformError(
        isDuplicate ? 409 : 422,
        "VALIDATION_ERROR",
        isDuplicate
          ? "Já existe uma conta cadastrada com este e-mail."
          : msg,
      );
    }

    await this.clients.admin.from("profiles").upsert({
      id: created.user.id,
      full_name: fullName,
    });

    const { data: signedIn, error: signInError } =
      await this.clients.anon.auth.signInWithPassword({
        email,
        password: input.password,
      });

    if (signInError || !signedIn.session) {
      throw new PlatformError(
        500,
        "INTERNAL_ERROR",
        "Conta criada, mas não foi possível iniciar a sessão no Supabase Auth.",
      );
    }

    return {
      access_token: signedIn.session.access_token,
      user: {
        id: created.user.id,
        email,
        full_name: fullName,
        created_at: created.user.created_at,
      },
    };
  }

  async loginAccount(input: {
    email: string;
    password: string;
  }): Promise<{ access_token: string; user: AuthUser }> {
    const email = input.email.trim().toLowerCase();
    const { data, error } = await this.clients.anon.auth.signInWithPassword({
      email,
      password: input.password,
    });

    if (error || !data.session || !data.user) {
      throw new PlatformError(
        401,
        "UNAUTHORIZED",
        "E-mail ou senha incorretos.",
      );
    }

    const { data: profileRow } = await this.clients.admin
      .from("profiles")
      .select("full_name")
      .eq("id", data.user.id)
      .maybeSingle();

    const fullName =
      (profileRow?.full_name as string | null) ??
      (data.user.user_metadata?.full_name as string | undefined) ??
      email.split("@")[0] ??
      "Usuário";

    return {
      access_token: data.session.access_token,
      user: {
        id: data.user.id,
        email,
        full_name: fullName,
        created_at: data.user.created_at,
      },
    };
  }

  async createUser(input: {
    email: string;
    full_name: string;
    password_hash: string;
  }): Promise<StoredUser> {
    const email = input.email.trim().toLowerCase();
    const { data, error } = await this.clients.admin.auth.admin.createUser({
      email,
      password: crypto.randomBytes(24).toString("hex"),
      email_confirm: true,
      user_metadata: { full_name: input.full_name.trim() },
    });

    if (error || !data.user) {
      throw new PlatformError(
        409,
        "VALIDATION_ERROR",
        error?.message ?? "Não foi possível criar o usuário.",
      );
    }

    await this.clients.admin.from("profiles").upsert({
      id: data.user.id,
      full_name: input.full_name.trim(),
    });

    return {
      id: data.user.id,
      email,
      full_name: input.full_name.trim(),
      password_hash: "",
      created_at: data.user.created_at,
    };
  }

  async findUserByEmail(email: string): Promise<StoredUser | undefined> {
    const target = email.trim().toLowerCase();
    const { data, error } = await this.clients.admin.auth.admin.listUsers({
      page: 1,
      perPage: 200,
    });
    if (error || !data?.users) return undefined;
    const match = data.users.find((u) => u.email?.toLowerCase() === target);
    if (!match) return undefined;

    const { data: profile } = await this.clients.admin
      .from("profiles")
      .select("full_name")
      .eq("id", match.id)
      .maybeSingle();

    return {
      id: match.id,
      email: match.email ?? target,
      full_name:
        (profile?.full_name as string | null) ??
        (match.user_metadata?.full_name as string | undefined) ??
        target.split("@")[0] ??
        "Usuário",
      password_hash: "",
      created_at: match.created_at,
    };
  }

  async findUserById(userId: string): Promise<StoredUser | undefined> {
    const { data, error } =
      await this.clients.admin.auth.admin.getUserById(userId);
    if (error || !data.user) return undefined;

    const { data: profile } = await this.clients.admin
      .from("profiles")
      .select("full_name")
      .eq("id", userId)
      .maybeSingle();

    return {
      id: data.user.id,
      email: data.user.email ?? "",
      full_name:
        (profile?.full_name as string | null) ??
        (data.user.user_metadata?.full_name as string | undefined) ??
        data.user.email?.split("@")[0] ??
        "Usuário",
      password_hash: "",
      created_at: data.user.created_at,
    };
  }

  async createOrganizationWithOwner(
    ownerUserId: string,
    input: CreateOrganizationRequest,
  ): Promise<OrganizationDetail> {
    const slug = input.slug.trim().toLowerCase();
    const name = input.name.trim();

    const { data: org, error: orgErr } = await this.clients.admin
      .from("organizations")
      .insert({
        name,
        slug,
        timezone: input.timezone,
      })
      .select("*")
      .single();

    if (orgErr || !org) {
      const isUnique = orgErr?.code === "23505";
      throw new PlatformError(
        isUnique ? 409 : 500,
        isUnique ? "VALIDATION_ERROR" : "INTERNAL_ERROR",
        isUnique
          ? `O slug "${slug}" já está em uso por outro estabelecimento.`
          : orgErr?.message ?? "Erro ao criar organização.",
      );
    }

    const orgId = org.id as string;

    await this.clients.admin.from("organization_members").insert({
      organization_id: orgId,
      user_id: ownerUserId,
      role: "owner",
      status: "active",
    });

    await this.clients.admin.from("business_profiles").insert({
      organization_id: orgId,
      display_name: name,
      description: `Agende online em ${name} pelo app PWA ou pelo seu agente de IA.`,
      business_category: input.business_category,
      public_status: true,
    });

    await this.clients.admin.from("organization_settings").insert({
      organization_id: orgId,
      brand_primary: "#3157D5",
      brand_secondary: "#15A6A0",
      pwa_enabled: true,
      settings: { theme_preset: "dark_luxury" },
    });

    const defaultDomain = `${slug}.${this.baseDomain}`;
    await this.clients.admin.from("organization_domains").insert({
      organization_id: orgId,
      domain: defaultDomain,
      is_primary: true,
      verification_status: "verified",
      verified_at: new Date().toISOString(),
    });

    await this.appendAuditLog({
      organization_id: orgId,
      actor_type: "user",
      actor_id: ownerUserId,
      action: "organization.created",
      resource_type: "organization",
      resource_id: orgId,
      metadata: { slug, category: input.business_category },
    });

    const detail = await this.getOrganizationForUser(orgId, ownerUserId);
    if (!detail) {
      throw new PlatformError(500, "INTERNAL_ERROR", "Erro ao carregar organização criada.");
    }
    return detail;
  }

  async listOrganizationsForUser(userId: string): Promise<OrganizationDetail[]> {
    const { data: memberships, error } = await this.clients.admin
      .from("organization_members")
      .select("organization_id, role")
      .eq("user_id", userId)
      .eq("status", "active");

    if (error || !memberships || memberships.length === 0) return [];

    const results: OrganizationDetail[] = [];
    for (const m of memberships) {
      const detail = await this.fetchOrgDetail(
        m.organization_id as string,
        m.role as MemberRole,
      );
      if (detail) results.push(detail);
    }
    return results.sort((a, b) => b.created_at.localeCompare(a.created_at));
  }

  async getOrganizationForUser(
    organizationId: string,
    userId: string,
  ): Promise<OrganizationDetail | undefined> {
    const membership = await this.getActiveMembership(organizationId, userId);
    if (!membership) return undefined;
    return this.fetchOrgDetail(organizationId, membership.role);
  }

  async updateOrganization(
    organizationId: string,
    input: UpdateOrganizationRequest,
  ): Promise<OrganizationDetail> {
    const { error } = await this.clients.admin
      .from("organizations")
      .update(input)
      .eq("id", organizationId);
    if (error) {
      throw new PlatformError(500, "INTERNAL_ERROR", error.message);
    }
    const detail = await this.fetchOrgDetail(organizationId, "owner");
    if (!detail) {
      throw new PlatformError(404, "RESOURCE_NOT_FOUND", "Organização não encontrada.");
    }
    return detail;
  }

  async updateBusinessProfile(
    organizationId: string,
    input: UpdateBusinessProfileRequest,
  ): Promise<BusinessProfile> {
    const { photo_rights_confirmed, ...rest } = input;
    const payload: Record<string, unknown> = { ...rest };
    if (photo_rights_confirmed === true) {
      payload.photo_rights_confirmed_at = new Date().toISOString();
    }

    const { data, error } = await this.clients.admin
      .from("business_profiles")
      .update(payload)
      .eq("organization_id", organizationId)
      .select("*")
      .single();

    if (error || !data) {
      throw new PlatformError(
        404,
        "RESOURCE_NOT_FOUND",
        error?.message ?? "Perfil comercial não encontrado.",
      );
    }
    return this.normalizeProfileRow(data as Record<string, unknown>);
  }

  async updateOrganizationSettings(
    organizationId: string,
    input: UpdateOrganizationSettingsRequest,
  ): Promise<OrganizationSettings> {
    const { data: current } = await this.clients.admin
      .from("organization_settings")
      .select("*")
      .eq("organization_id", organizationId)
      .single();

    const mergedSettings =
      input.settings !== undefined
        ? { ...((current?.settings as Record<string, unknown>) ?? {}), ...input.settings }
        : current?.settings;

    const { data, error } = await this.clients.admin
      .from("organization_settings")
      .update({
        ...(input.brand_primary !== undefined ? { brand_primary: input.brand_primary } : {}),
        ...(input.brand_secondary !== undefined ? { brand_secondary: input.brand_secondary } : {}),
        ...(input.pwa_enabled !== undefined ? { pwa_enabled: input.pwa_enabled } : {}),
        ...(mergedSettings !== undefined ? { settings: mergedSettings } : {}),
      })
      .eq("organization_id", organizationId)
      .select("*")
      .single();

    if (error || !data) {
      throw new PlatformError(
        404,
        "RESOURCE_NOT_FOUND",
        error?.message ?? "Configurações não encontradas.",
      );
    }
    return data as OrganizationSettings;
  }

  async getActiveMembership(
    organizationId: string,
    userId: string,
  ): Promise<{ role: MemberRole; status: MemberStatus } | undefined> {
    const { data } = await this.clients.admin
      .from("organization_members")
      .select("role, status")
      .eq("organization_id", organizationId)
      .eq("user_id", userId)
      .eq("status", "active")
      .maybeSingle();

    if (!data) return undefined;
    return {
      role: data.role as MemberRole,
      status: data.status as MemberStatus,
    };
  }

  async listMembers(organizationId: string): Promise<OrganizationMember[]> {
    const { data: rows } = await this.clients.admin
      .from("organization_members")
      .select("organization_id, user_id, role, status, created_at")
      .eq("organization_id", organizationId);

    if (!rows || rows.length === 0) return [];

    const out: OrganizationMember[] = [];
    for (const row of rows) {
      const user = await this.findUserById(row.user_id as string);
      out.push({
        organization_id: row.organization_id as string,
        user_id: row.user_id as string,
        email: user?.email ?? "",
        full_name: user?.full_name ?? "Membro",
        role: row.role as MemberRole,
        status: row.status as MemberStatus,
        created_at: row.created_at as string,
      });
    }
    return out;
  }

  async inviteMember(
    organizationId: string,
    input: InviteMemberRequest,
  ): Promise<OrganizationMember> {
    const email = input.email.trim().toLowerCase();
    let user = await this.findUserByEmail(email);
    if (!user) {
      user = await this.createUser({
        email,
        full_name: input.full_name?.trim() || email.split("@")[0] || "Membro",
        password_hash: "",
      });
    }

    const { data, error } = await this.clients.admin
      .from("organization_members")
      .insert({
        organization_id: organizationId,
        user_id: user.id,
        role: input.role,
        status: "active",
      })
      .select("*")
      .single();

    if (error || !data) {
      const isDuplicate = error?.code === "23505";
      throw new PlatformError(
        isDuplicate ? 409 : 500,
        isDuplicate ? "VALIDATION_ERROR" : "INTERNAL_ERROR",
        isDuplicate
          ? "Este usuário já faz parte da organização."
          : error?.message ?? "Erro ao adicionar membro.",
      );
    }

    return {
      organization_id: organizationId,
      user_id: user.id,
      email: user.email,
      full_name: user.full_name,
      role: data.role as MemberRole,
      status: data.status as MemberStatus,
      created_at: data.created_at as string,
    };
  }

  async updateMember(
    organizationId: string,
    targetUserId: string,
    input: UpdateMemberRequest,
  ): Promise<OrganizationMember> {
    const { data: existing } = await this.clients.admin
      .from("organization_members")
      .select("*")
      .eq("organization_id", organizationId)
      .eq("user_id", targetUserId)
      .maybeSingle();

    if (!existing) {
      throw new PlatformError(404, "RESOURCE_NOT_FOUND", "Membro não encontrado.");
    }

    const nextRole = (input.role ?? existing.role) as MemberRole;
    const nextStatus = (input.status ?? existing.status) as MemberStatus;

    if (
      existing.role === "owner" &&
      existing.status === "active" &&
      (nextRole !== "owner" || nextStatus !== "active")
    ) {
      const { count } = await this.clients.admin
        .from("organization_members")
        .select("*", { count: "exact", head: true })
        .eq("organization_id", organizationId)
        .eq("role", "owner")
        .eq("status", "active");

      if ((count ?? 0) <= 1) {
        throw new PlatformError(
          409,
          "FORBIDDEN",
          "Não é permitido rebaixar ou desativar o último owner ativo da organização.",
        );
      }
    }

    const { data: updated, error } = await this.clients.admin
      .from("organization_members")
      .update({ role: nextRole, status: nextStatus })
      .eq("organization_id", organizationId)
      .eq("user_id", targetUserId)
      .select("*")
      .single();

    if (error || !updated) {
      throw new PlatformError(500, "INTERNAL_ERROR", error?.message ?? "Erro ao atualizar membro.");
    }

    const user = await this.findUserById(targetUserId);
    return {
      organization_id: organizationId,
      user_id: targetUserId,
      email: user?.email ?? "",
      full_name: user?.full_name ?? "Membro",
      role: updated.role as MemberRole,
      status: updated.status as MemberStatus,
      created_at: updated.created_at as string,
    };
  }

  async listDomains(organizationId: string): Promise<OrganizationDomain[]> {
    const { data } = await this.clients.admin
      .from("organization_domains")
      .select("*")
      .eq("organization_id", organizationId)
      .order("is_primary", { ascending: false });

    return (data ?? []) as OrganizationDomain[];
  }

  async addDomain(
    organizationId: string,
    input: AddDomainRequest,
  ): Promise<OrganizationDomain> {
    const normalized = input.domain.trim().toLowerCase();
    if (input.is_primary) {
      await this.clients.admin
        .from("organization_domains")
        .update({ is_primary: false })
        .eq("organization_id", organizationId);
    }

    const { data, error } = await this.clients.admin
      .from("organization_domains")
      .insert({
        organization_id: organizationId,
        domain: normalized,
        is_primary: input.is_primary,
        verification_status: "pending",
        verification_token: `flowsync-verify=${crypto.randomBytes(12).toString("hex")}`,
      })
      .select("*")
      .single();

    if (error || !data) {
      const isDup = error?.code === "23505";
      throw new PlatformError(
        isDup ? 409 : 500,
        isDup ? "VALIDATION_ERROR" : "INTERNAL_ERROR",
        isDup
          ? `O domínio "${normalized}" já está registrado na plataforma.`
          : error?.message ?? "Erro ao adicionar domínio.",
      );
    }

    return data as OrganizationDomain;
  }

  async verifyDomain(
    organizationId: string,
    domainId: string,
  ): Promise<OrganizationDomain> {
    const { data, error } = await this.clients.admin
      .from("organization_domains")
      .update({
        verification_status: "verified",
        verified_at: new Date().toISOString(),
      })
      .eq("id", domainId)
      .eq("organization_id", organizationId)
      .select("*")
      .single();

    if (error || !data) {
      throw new PlatformError(404, "RESOURCE_NOT_FOUND", "Domínio não encontrado.");
    }

    const domainName = data.domain as string;
    if (!domainName.endsWith(`.${this.baseDomain}`)) {
      await this.clients.admin
        .from("organization_settings")
        .update({ custom_domain: domainName })
        .eq("organization_id", organizationId);
    }

    return data as OrganizationDomain;
  }

  async isDomainAllowedForTls(domain: string): Promise<boolean> {
    const normalized = domain.trim().toLowerCase();
    if (normalized === "localhost" || normalized === this.baseDomain) {
      return true;
    }
    const { data } = await this.clients.admin
      .from("organization_domains")
      .select("id")
      .eq("domain", normalized)
      .eq("verification_status", "verified")
      .maybeSingle();

    return Boolean(data);
  }

  async resolvePublicStorefrontBySlug(
    slug: string,
  ): Promise<PublicStorefrontPayload | undefined> {
    const { data: org } = await this.clients.admin
      .from("organizations")
      .select("id, slug, status, timezone")
      .eq("slug", slug.trim().toLowerCase())
      .eq("status", "active")
      .maybeSingle();

    if (!org) return undefined;
    return this.buildPublicStorefront(org.id as string, org.slug as string, org.timezone as string);
  }

  async resolvePublicStorefrontByDomain(
    domain: string,
  ): Promise<PublicStorefrontPayload | undefined> {
    const { data: dom } = await this.clients.admin
      .from("organization_domains")
      .select("organization_id")
      .eq("domain", domain.trim().toLowerCase())
      .eq("verification_status", "verified")
      .maybeSingle();

    if (!dom) return undefined;

    const { data: org } = await this.clients.admin
      .from("organizations")
      .select("id, slug, status, timezone")
      .eq("id", dom.organization_id)
      .eq("status", "active")
      .maybeSingle();

    if (!org) return undefined;
    return this.buildPublicStorefront(org.id as string, org.slug as string, org.timezone as string);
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

    const [{ data: orgs }, { data: profiles }, { data: settingsRows }] =
      await Promise.all([
        this.clients.admin
          .from("organizations")
          .select("id, slug, status, timezone")
          .eq("status", "active")
          .limit(200),
        this.clients.admin
          .from("business_profiles")
          .select("*")
          .eq("public_status", true)
          .limit(200),
        this.clients.admin
          .from("organization_settings")
          .select("*")
          .limit(200),
      ]);

    if (!orgs || !profiles) return [];

    const orgMap = new Map(orgs.map((o) => [o.id as string, o]));
    const settingsMap = new Map(
      (settingsRows ?? []).map((s) => [s.organization_id as string, s]),
    );

    const tierRank = (tier?: string) =>
      tier === "featured" ? 0 : tier === "indicated" ? 1 : 2;

    const results: PublicStorefrontPayload[] = [];
    for (const rawProfile of profiles) {
      const profile = this.normalizeProfileRow(rawProfile as Record<string, unknown>);
      const orgId = profile.organization_id;
      const org = orgMap.get(orgId);
      const settings = settingsMap.get(orgId);
      if (!org || !settings) continue;

      const rawPreset = (settings.settings as Record<string, unknown> | null)
        ?.theme_preset;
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

      const sf: PublicStorefrontPayload = {
        organization_id: orgId,
        slug: org.slug as string,
        display_name: profile.display_name,
        description: profile.description ?? null,
        business_category: profile.business_category,
        phone: profile.phone ?? null,
        address_line: hideAddress ? null : profile.address_line ?? null,
        neighborhood: profile.neighborhood ?? null,
        service_neighborhoods: profile.service_neighborhoods ?? [],
        city: profile.city ?? null,
        state: profile.state ?? null,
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
        website_url: profile.website_url ?? null,
        logo_url: profile.logo_url ?? null,
        gallery_photos: profile.gallery_photos ?? [],
        timezone: org.timezone as string,
        brand_primary: (settings.brand_primary as string) ?? "#3157D5",
        brand_secondary: (settings.brand_secondary as string) ?? "#15A6A0",
        theme_preset:
          rawPreset === "classic_light" || rawPreset === "modern_blue"
            ? rawPreset
            : "dark_luxury",
        pwa_enabled: Boolean(settings.pwa_enabled),
        public_status: true,
      };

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

  private normalizeIndicationRow(row: Record<string, unknown>): BusinessIndication {
    return {
      id: row.id as string,
      organization_id: row.organization_id as string,
      author_name: row.author_name as string,
      author_neighborhood: (row.author_neighborhood as string | null) ?? null,
      rating: Number(row.rating ?? 5),
      comment: (row.comment as string | null) ?? null,
      tags: Array.isArray(row.tags) ? (row.tags as string[]) : [],
      verified_service: Boolean(row.verified_service),
      receipt_id: (row.receipt_id as string | null) ?? null,
      owner_reply: (row.owner_reply as string | null) ?? null,
      owner_replied_at: (row.owner_replied_at as string | null) ?? null,
      created_at: row.created_at as string,
    };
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
    const { data: org } = await this.clients.admin
      .from("organizations")
      .select("id")
      .eq("slug", slug.trim().toLowerCase())
      .eq("status", "active")
      .maybeSingle();

    if (!org) {
      return { indications: [], summary: this.computeIndicationsSummary([]) };
    }

    const { data } = await this.clients.admin
      .from("business_indications")
      .select("*")
      .eq("organization_id", org.id)
      .order("created_at", { ascending: false })
      .limit(100);

    const normalized = (data ?? []).map((row) =>
      this.normalizeIndicationRow(row as Record<string, unknown>),
    );
    return {
      indications: normalized.slice(0, limit),
      summary: this.computeIndicationsSummary(normalized),
    };
  }

  async listOrganizationIndications(
    organizationId: string,
    limit = 50,
  ): Promise<{ indications: BusinessIndication[]; summary: IndicationsSummary }> {
    const { data } = await this.clients.admin
      .from("business_indications")
      .select("*")
      .eq("organization_id", organizationId)
      .order("created_at", { ascending: false })
      .limit(100);

    const normalized = (data ?? []).map((row) =>
      this.normalizeIndicationRow(row as Record<string, unknown>),
    );
    return {
      indications: normalized.slice(0, limit),
      summary: this.computeIndicationsSummary(normalized),
    };
  }

  async addBusinessIndication(
    slug: string,
    input: CreateBusinessIndicationRequest,
    meta?: { ipHash?: string | null },
  ): Promise<{
    indication: BusinessIndication;
    indications_count: number;
    rating_avg: number;
    reviews_count: number;
    highlight_quote: string | null;
  }> {
    const { data: org } = await this.clients.admin
      .from("organizations")
      .select("id")
      .eq("slug", slug.trim().toLowerCase())
      .eq("status", "active")
      .maybeSingle();

    if (!org) {
      throw new PlatformError(404, "RESOURCE_NOT_FOUND", "Profissional não encontrado.");
    }

    const orgId = org.id as string;
    const { data: rawProfile } = await this.clients.admin
      .from("business_profiles")
      .select("*")
      .eq("organization_id", orgId)
      .eq("public_status", true)
      .maybeSingle();

    if (!rawProfile) {
      throw new PlatformError(404, "RESOURCE_NOT_FOUND", "Profissional não publicado.");
    }

    let verifiedService = false;
    let linkedReceiptId: string | null = null;
    if (input.receipt_code?.trim()) {
      const normalizedCode = input.receipt_code.trim().toUpperCase();
      const { data: rec } = await this.clients.admin
        .from("service_receipts")
        .select("id, organization_id, reviewed_at")
        .eq("receipt_code", normalizedCode)
        .maybeSingle();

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
      linkedReceiptId = rec.id as string;
    }

    const phoneDigits = input.author_phone.replace(/\D/g, "");
    const phoneHash = crypto
      .createHash("sha256")
      .update(`${orgId}:${phoneDigits}`)
      .digest("hex");

    if (!verifiedService) {
      const { data: existingVote } = await this.clients.admin
        .from("business_indications")
        .select("id")
        .eq("organization_id", orgId)
        .eq("author_phone_hash", phoneHash)
        .maybeSingle();

      if (existingVote) {
        throw new PlatformError(
          409,
          "IDEMPOTENCY_CONFLICT",
          "Este número de WhatsApp já enviou uma indicação para este profissional.",
        );
      }
    }

    const cleanTags = Array.from(
      new Set((input.tags ?? []).map((t) => t.trim()).filter(Boolean)),
    ).slice(0, 5);

    const profile = this.normalizeProfileRow(rawProfile as Record<string, unknown>);
    const { data: inserted, error: insertErr } = await this.clients.admin
      .from("business_indications")
      .insert({
        organization_id: orgId,
        author_name: input.author_name.trim(),
        author_neighborhood: input.author_neighborhood?.trim() || null,
        rating: input.rating,
        comment: input.comment?.trim() || null,
        tags: cleanTags,
        verified_service: verifiedService,
        receipt_id: linkedReceiptId,
        author_phone_hash: verifiedService ? null : phoneHash,
        ip_hash: meta?.ipHash ?? null,
      })
      .select("*")
      .single();

    if (insertErr || !inserted) {
      const isUnique = insertErr?.code === "23505";
      throw new PlatformError(
        isUnique ? 409 : 500,
        isUnique ? "IDEMPOTENCY_CONFLICT" : "INTERNAL_ERROR",
        isUnique
          ? "Já existe uma indicação registrada para este recibo ou número."
          : insertErr?.message ?? "Não foi possível registrar a indicação.",
      );
    }

    if (linkedReceiptId) {
      await this.clients.admin
        .from("service_receipts")
        .update({ reviewed_at: new Date().toISOString() })
        .eq("id", linkedReceiptId);
    }

    const prevCount = profile.reviews_count ?? 0;
    const prevAvg = profile.rating_avg ?? 0;
    const newReviewsCount = prevCount + 1;
    const newRatingAvg = Number(
      ((prevAvg * prevCount + input.rating) / newReviewsCount).toFixed(2),
    );
    const newIndicationsCount = (profile.indications_count ?? 0) + 1;
    const cleanComment = input.comment?.trim() || null;
    const newQuote =
      cleanComment && cleanComment.length >= 6
        ? cleanComment
        : profile.highlight_quote ?? null;

    await this.clients.admin
      .from("business_profiles")
      .update({
        indications_count: newIndicationsCount,
        reviews_count: newReviewsCount,
        rating_avg: newRatingAvg,
        highlight_quote: newQuote,
      })
      .eq("organization_id", orgId);

    return {
      indication: this.normalizeIndicationRow(inserted as Record<string, unknown>),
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
    const { data, error } = await this.clients.admin
      .from("business_indications")
      .update({
        owner_reply: input.owner_reply.trim(),
        owner_replied_at: new Date().toISOString(),
      })
      .eq("id", indicationId)
      .eq("organization_id", organizationId)
      .select("*")
      .single();

    if (error || !data) {
      throw new PlatformError(
        404,
        "RESOURCE_NOT_FOUND",
        error?.message ?? "Avaliação não encontrada.",
      );
    }
    return this.normalizeIndicationRow(data as Record<string, unknown>);
  }

  async createServiceReceipt(
    organizationId: string,
    input: CreateServiceReceiptRequest,
  ): Promise<ServiceReceipt> {
    const { data: profile } = await this.clients.admin
      .from("business_profiles")
      .select("display_name")
      .eq("organization_id", organizationId)
      .maybeSingle();

    if (!profile) {
      throw new PlatformError(404, "RESOURCE_NOT_FOUND", "Estabelecimento não encontrado.");
    }

    const shortCode = `FS-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
    const { data, error } = await this.clients.admin
      .from("service_receipts")
      .insert({
        organization_id: organizationId,
        receipt_code: shortCode,
        customer_name: input.customer_name.trim(),
        customer_phone: input.customer_phone?.trim() || null,
        service_description: input.service_description.trim(),
        amount_cents: input.amount_cents,
        payment_method: input.payment_method,
        notes: input.notes?.trim() || null,
        issued_by_name: profile.display_name as string,
        issuer_document: input.issuer_document?.trim() || null,
      })
      .select("*")
      .single();

    if (error || !data) {
      throw new PlatformError(
        500,
        "INTERNAL_ERROR",
        error?.message ?? "Não foi possível emitir o recibo digital.",
      );
    }
    return data as ServiceReceipt;
  }

  async listServiceReceipts(
    organizationId: string,
    limit = 30,
  ): Promise<ServiceReceipt[]> {
    const { data } = await this.clients.admin
      .from("service_receipts")
      .select("*")
      .eq("organization_id", organizationId)
      .order("issued_at", { ascending: false })
      .limit(limit);

    return (data ?? []) as ServiceReceipt[];
  }

  async getPublicReceiptByCode(code: string) {
    const { data: receipt } = await this.clients.admin
      .from("service_receipts")
      .select("*")
      .eq("receipt_code", code.trim().toUpperCase())
      .maybeSingle();

    if (!receipt) return undefined;
    const orgId = receipt.organization_id as string;
    const [{ data: org }, { data: profile }, { data: settings }] =
      await Promise.all([
        this.clients.admin
          .from("organizations")
          .select("slug")
          .eq("id", orgId)
          .maybeSingle(),
        this.clients.admin
          .from("business_profiles")
          .select("display_name, business_category, phone, neighborhood, city, state, logo_url")
          .eq("organization_id", orgId)
          .maybeSingle(),
        this.clients.admin
          .from("organization_settings")
          .select("brand_primary")
          .eq("organization_id", orgId)
          .maybeSingle(),
      ]);

    if (!org || !profile || !settings) return undefined;
    return {
      receipt: receipt as ServiceReceipt,
      business: {
        slug: org.slug as string,
        display_name: profile.display_name as string,
        business_category: profile.business_category as string,
        phone: (profile.phone as string | null) ?? null,
        neighborhood: (profile.neighborhood as string | null) ?? null,
        city: (profile.city as string | null) ?? null,
        state: (profile.state as string | null) ?? null,
        logo_url: (profile.logo_url as string | null) ?? null,
        brand_primary: (settings.brand_primary as string) ?? "#22C55E",
      },
    };
  }

  async createBusinessReport(
    slug: string,
    input: CreateBusinessReportRequest,
  ): Promise<{ id: string; status: string }> {
    const { data: org } = await this.clients.admin
      .from("organizations")
      .select("id")
      .eq("slug", slug.trim().toLowerCase())
      .eq("status", "active")
      .maybeSingle();

    if (!org) {
      throw new PlatformError(404, "RESOURCE_NOT_FOUND", "Profissional não encontrado.");
    }

    const { data, error } = await this.clients.admin
      .from("business_reports")
      .insert({
        organization_id: org.id,
        reason: input.reason,
        details: input.details?.trim() || null,
        reporter_contact: input.reporter_contact?.trim() || null,
      })
      .select("id, status")
      .single();

    if (error || !data) {
      throw new PlatformError(
        500,
        "INTERNAL_ERROR",
        error?.message ?? "Não foi possível registrar a denúncia.",
      );
    }

    return { id: data.id as string, status: data.status as string };
  }

  async recordWhatsappContactClick(
    slug: string,
  ): Promise<{ whatsapp_clicks_count: number }> {
    const { data: org } = await this.clients.admin
      .from("organizations")
      .select("id")
      .eq("slug", slug.trim().toLowerCase())
      .eq("status", "active")
      .maybeSingle();

    if (!org) {
      throw new PlatformError(404, "RESOURCE_NOT_FOUND", "Profissional não encontrado.");
    }

    const orgId = org.id as string;
    const { data: rawProfile } = await this.clients.admin
      .from("business_profiles")
      .select("*")
      .eq("organization_id", orgId)
      .eq("public_status", true)
      .maybeSingle();

    if (!rawProfile) {
      throw new PlatformError(404, "RESOURCE_NOT_FOUND", "Profissional não publicado.");
    }

    const profile = this.normalizeProfileRow(rawProfile as Record<string, unknown>);
    const nextCount = (profile.whatsapp_clicks_count ?? 0) + 1;

    await this.clients.admin
      .from("business_profiles")
      .update({ whatsapp_clicks_count: nextCount })
      .eq("organization_id", orgId);

    return { whatsapp_clicks_count: nextCount };
  }

  async appendAuditLog(input: AppendAuditLogInput): Promise<AuditLogEntry> {
    const { data, error } = await this.clients.admin
      .from("audit_logs")
      .insert({
        organization_id: input.organization_id,
        actor_type: input.actor_type,
        actor_id: input.actor_id,
        action: input.action,
        resource_type: input.resource_type,
        resource_id: input.resource_id,
        metadata: input.metadata ?? {},
      })
      .select("*")
      .single();

    if (error || !data) {
      throw new PlatformError(500, "INTERNAL_ERROR", error?.message ?? "Erro ao gravar auditoria.");
    }
    return data as AuditLogEntry;
  }

  async listAuditLogs(
    organizationId: string,
    limit = 50,
  ): Promise<AuditLogEntry[]> {
    const { data } = await this.clients.admin
      .from("audit_logs")
      .select("*")
      .eq("organization_id", organizationId)
      .order("created_at", { ascending: false })
      .limit(limit);

    return (data ?? []) as AuditLogEntry[];
  }

  private async fetchOrgDetail(
    organizationId: string,
    role: MemberRole,
  ): Promise<OrganizationDetail | undefined> {
    const [{ data: org }, { data: profile }, { data: settings }] =
      await Promise.all([
        this.clients.admin
          .from("organizations")
          .select("*")
          .eq("id", organizationId)
          .maybeSingle(),
        this.clients.admin
          .from("business_profiles")
          .select("*")
          .eq("organization_id", organizationId)
          .maybeSingle(),
        this.clients.admin
          .from("organization_settings")
          .select("*")
          .eq("organization_id", organizationId)
          .maybeSingle(),
      ]);

    if (!org || !profile || !settings) return undefined;
    return {
      id: org.id as string,
      name: org.name as string,
      slug: org.slug as string,
      status: org.status as OrganizationDetail["status"],
      timezone: org.timezone as string,
      role,
      profile: this.normalizeProfileRow(profile as Record<string, unknown>),
      settings: settings as OrganizationSettings,
      created_at: org.created_at as string,
      updated_at: org.updated_at as string,
    };
  }

  private async buildPublicStorefront(
    orgId: string,
    slug: string,
    timezone: string,
  ): Promise<PublicStorefrontPayload | undefined> {
    const [{ data: profile }, { data: settings }] = await Promise.all([
      this.clients.admin
        .from("business_profiles")
        .select("*")
        .eq("organization_id", orgId)
        .eq("public_status", true)
        .maybeSingle(),
      this.clients.admin
        .from("organization_settings")
        .select("*")
        .eq("organization_id", orgId)
        .maybeSingle(),
    ]);

    if (!profile || !settings) return undefined;
    const normalized = this.normalizeProfileRow(profile as Record<string, unknown>);
    const rawPreset = (settings.settings as Record<string, unknown> | null)
      ?.theme_preset;

    const hideAddress = Boolean(normalized.hide_exact_address);
    const publicLat =
      typeof normalized.latitude === "number"
        ? hideAddress
          ? Number(normalized.latitude.toFixed(2))
          : normalized.latitude
        : null;
    const publicLng =
      typeof normalized.longitude === "number"
        ? hideAddress
          ? Number(normalized.longitude.toFixed(2))
          : normalized.longitude
        : null;

    return {
      organization_id: orgId,
      slug,
      display_name: normalized.display_name,
      description: normalized.description ?? null,
      business_category: normalized.business_category,
      phone: normalized.phone ?? null,
      address_line: hideAddress ? null : normalized.address_line ?? null,
      neighborhood: normalized.neighborhood ?? null,
      service_neighborhoods: normalized.service_neighborhoods ?? [],
      city: normalized.city ?? null,
      state: normalized.state ?? null,
      latitude: publicLat,
      longitude: publicLng,
      hide_exact_address: hideAddress,
      visit_fee_label: normalized.visit_fee_label ?? null,
      available_this_week: normalized.available_this_week ?? true,
      isolate_storefront: Boolean(normalized.isolate_storefront),
      service_mode: normalized.service_mode ?? "both",
      featured_tier: normalized.featured_tier ?? "free",
      indications_count: normalized.indications_count ?? 0,
      rating_avg: normalized.rating_avg ?? 0,
      reviews_count: normalized.reviews_count ?? 0,
      highlight_quote: normalized.highlight_quote ?? null,
      whatsapp_clicks_count: normalized.whatsapp_clicks_count ?? 0,
      website_url: normalized.website_url ?? null,
      logo_url: normalized.logo_url ?? null,
      gallery_photos: normalized.gallery_photos ?? [],
      timezone,
      brand_primary: settings.brand_primary as string,
      brand_secondary: settings.brand_secondary as string,
      theme_preset:
        rawPreset === "classic_light" || rawPreset === "modern_blue"
          ? rawPreset
          : "dark_luxury",
      pwa_enabled: Boolean(settings.pwa_enabled),
      public_status: true,
    };
  }

  private normalizeProfileRow(row: Record<string, unknown>): BusinessProfile {
    const rawMode = row.service_mode;
    const service_mode =
      rawMode === "booking" || rawMode === "quote" || rawMode === "both"
        ? rawMode
        : "both";
    const rawTier = row.featured_tier;
    const featured_tier =
      rawTier === "featured" || rawTier === "indicated" || rawTier === "free"
        ? rawTier
        : "free";
    return {
      organization_id: row.organization_id as string,
      legal_name: (row.legal_name as string | null) ?? null,
      display_name: row.display_name as string,
      description: (row.description as string | null) ?? null,
      business_category: row.business_category as string,
      email: (row.email as string | null) ?? null,
      phone: (row.phone as string | null) ?? null,
      address_line: (row.address_line as string | null) ?? null,
      neighborhood: (row.neighborhood as string | null) ?? null,
      service_neighborhoods: Array.isArray(row.service_neighborhoods)
        ? (row.service_neighborhoods as string[])
        : [],
      city: (row.city as string | null) ?? null,
      state: (row.state as string | null) ?? null,
      latitude:
        typeof row.latitude === "number"
          ? row.latitude
          : row.latitude !== null && row.latitude !== undefined
            ? Number(row.latitude)
            : null,
      longitude:
        typeof row.longitude === "number"
          ? row.longitude
          : row.longitude !== null && row.longitude !== undefined
            ? Number(row.longitude)
            : null,
      hide_exact_address: Boolean(row.hide_exact_address),
      visit_fee_label: (row.visit_fee_label as string | null) ?? null,
      available_this_week:
        row.available_this_week === undefined ? true : Boolean(row.available_this_week),
      isolate_storefront: Boolean(row.isolate_storefront),
      service_mode,
      featured_tier,
      indications_count: Number(row.indications_count ?? 0) || 0,
      rating_avg: Number(row.rating_avg ?? 0) || 0,
      reviews_count: Number(row.reviews_count ?? 0) || 0,
      highlight_quote: (row.highlight_quote as string | null) ?? null,
      whatsapp_clicks_count: Number(row.whatsapp_clicks_count ?? 0) || 0,
      website_url: (row.website_url as string | null) ?? null,
      logo_url: (row.logo_url as string | null) ?? null,
      gallery_photos: Array.isArray(row.gallery_photos)
        ? (row.gallery_photos as string[])
        : [],
      photo_rights_confirmed_at:
        (row.photo_rights_confirmed_at as string | null) ?? null,
      public_status: Boolean(row.public_status),
    };
  }
}
