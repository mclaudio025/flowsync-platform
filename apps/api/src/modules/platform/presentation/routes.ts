import crypto from "node:crypto";
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import {
  AddDomainRequestSchema,
  CreateBusinessIndicationRequestSchema,
  CreateBusinessReportRequestSchema,
  CreateOrganizationRequestSchema,
  CreateServiceReceiptRequestSchema,
  InviteMemberRequestSchema,
  LoginRequestSchema,
  RegisterRequestSchema,
  ReplyIndicationRequestSchema,
  UpdateBusinessProfileRequestSchema,
  UpdateMemberRequestSchema,
  UpdateOrganizationRequestSchema,
  UpdateOrganizationSettingsRequestSchema,
  createErrorEnvelope,
  createSuccessEnvelope,
  type MemberRole,
} from "@flowsync/shared-types";
import {
  canAssignRole,
  hasRequiredRole,
  resolveTenantFromHost,
} from "@flowsync/tenant-context";
import type { BusinessRepository } from "../../business/domain/repository.js";
import { resolveStarterTemplate } from "../../../shared/starter-templates.js";
import { PlatformError } from "../domain/errors.js";
import type { PlatformRepository } from "../domain/repository.js";
import {
  hashPassword,
  verifyPassword,
  type AuthService,
  type VerifiedSession,
} from "../infrastructure/auth-service.js";

declare module "fastify" {
  interface FastifyRequest {
    userSession?: VerifiedSession;
    orgMembership?: {
      organizationId: string;
      role: MemberRole;
    };
  }
}

export interface PlatformRoutesOptions {
  repo: PlatformRepository;
  businessRepo?: BusinessRepository;
  authService: AuthService;
  baseDomain?: string;
}

export async function registerPlatformRoutes(
  app: FastifyInstance,
  options: PlatformRoutesOptions,
): Promise<void> {
  const { repo, authService } = options;
  const baseDomain =
    options.baseDomain ?? process.env.PLATFORM_BASE_DOMAIN ?? "flowsync.local";

  async function requireUser(req: FastifyRequest, reply: FastifyReply) {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return reply
        .status(401)
        .send(
          createErrorEnvelope(
            "UNAUTHORIZED",
            "Autenticação obrigatória. Envie Authorization: Bearer <token>.",
            req.id,
          ),
        );
    }

    const token = authHeader.slice("Bearer ".length).trim();
    const session = await authService.verifyBearerToken(token);
    const user = await repo.findUserById(session.userId);
    if (!user) {
      return reply
        .status(401)
        .send(
          createErrorEnvelope(
            "UNAUTHORIZED",
            "Usuário da sessão não encontrado.",
            req.id,
          ),
        );
    }

    req.userSession = session;
  }

  function requireOrgRole(allowedRoles?: readonly MemberRole[]) {
    return async (req: FastifyRequest, reply: FastifyReply) => {
      await requireUser(req, reply);
      if (reply.sent || !req.userSession) return;

      const orgId = (req.params as { id?: string }).id;
      if (!orgId) {
        return reply
          .status(400)
          .send(
            createErrorEnvelope(
              "VALIDATION_ERROR",
              "Identificador da organização ausente.",
              req.id,
            ),
          );
      }

      const membership = await repo.getActiveMembership(
        orgId,
        req.userSession.userId,
      );
      if (!membership) {
        return reply
          .status(403)
          .send(
            createErrorEnvelope(
              "FORBIDDEN",
              "Acesso negado a esta organização.",
              req.id,
            ),
          );
      }

      if (allowedRoles && !hasRequiredRole(membership.role, allowedRoles)) {
        return reply
          .status(403)
          .send(
            createErrorEnvelope(
              "FORBIDDEN",
              `Permissão insuficiente. Papel necessário: ${allowedRoles.join(" ou ")}.`,
              req.id,
            ),
          );
      }

      req.orgMembership = {
        organizationId: orgId,
        role: membership.role,
      };
    };
  }

  function parseOrFail<T>(
    schema: { safeParse: (input: unknown) => { success: true; data: T } | { success: false; error: { flatten: () => unknown } } },
    body: unknown,
    message: string,
  ): T {
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      throw new PlatformError(
        422,
        "VALIDATION_ERROR",
        message,
        parsed.error.flatten(),
      );
    }
    return parsed.data;
  }

  // ============================================================================
  // Auth Routes
  // ============================================================================

  app.post("/api/v1/auth/register", async (req, reply) => {
    const data = parseOrFail(
      RegisterRequestSchema,
      req.body,
      "Dados inválidos para cadastro.",
    );

    if (repo.registerAccount) {
      const result = await repo.registerAccount(data);
      return reply.status(201).send(
        createSuccessEnvelope(
          {
            access_token: result.access_token,
            token_type: "Bearer",
            user: result.user,
          },
          req.id,
        ),
      );
    }

    const user = await repo.createUser({
      email: data.email,
      full_name: data.full_name,
      password_hash: hashPassword(data.password),
    });

    const accessToken = authService.issueLocalToken({
      id: user.id,
      email: user.email,
    });

    return reply.status(201).send(
      createSuccessEnvelope(
        {
          access_token: accessToken,
          token_type: "Bearer",
          user: {
            id: user.id,
            email: user.email,
            full_name: user.full_name,
            created_at: user.created_at,
          },
        },
        req.id,
      ),
    );
  });

  app.post("/api/v1/auth/login", async (req, reply) => {
    const data = parseOrFail(
      LoginRequestSchema,
      req.body,
      "Informe e-mail e senha válidos.",
    );

    if (repo.loginAccount) {
      const result = await repo.loginAccount(data);
      return reply.status(200).send(
        createSuccessEnvelope(
          {
            access_token: result.access_token,
            token_type: "Bearer",
            user: result.user,
          },
          req.id,
        ),
      );
    }

    const user = await repo.findUserByEmail(data.email);
    if (!user || !verifyPassword(data.password, user.password_hash)) {
      return reply
        .status(401)
        .send(
          createErrorEnvelope(
            "UNAUTHORIZED",
            "E-mail ou senha incorretos.",
            req.id,
          ),
        );
    }

    const accessToken = authService.issueLocalToken({
      id: user.id,
      email: user.email,
    });

    return reply.status(200).send(
      createSuccessEnvelope(
        {
          access_token: accessToken,
          token_type: "Bearer",
          user: {
            id: user.id,
            email: user.email,
            full_name: user.full_name,
            created_at: user.created_at,
          },
        },
        req.id,
      ),
    );
  });

  app.get(
    "/api/v1/auth/me",
    { preHandler: requireUser },
    async (req) => {
      const user = (await repo.findUserById(req.userSession!.userId))!;
      const organizations = await repo.listOrganizationsForUser(user.id);
      return createSuccessEnvelope(
        {
          user: {
            id: user.id,
            email: user.email,
            full_name: user.full_name,
            created_at: user.created_at,
          },
          organizations,
        },
        req.id,
      );
    },
  );

  // ============================================================================
  // Organizations & Onboarding
  // ============================================================================

  app.get(
    "/api/v1/organizations",
    { preHandler: requireUser },
    async (req) => {
      const organizations = await repo.listOrganizationsForUser(
        req.userSession!.userId,
      );
      return createSuccessEnvelope({ organizations }, req.id);
    },
  );

  app.post(
    "/api/v1/organizations",
    { preHandler: requireUser },
    async (req, reply) => {
      const data = parseOrFail(
        CreateOrganizationRequestSchema,
        req.body,
        "Dados inválidos para criação de estabelecimento.",
      );
      let organization = await repo.createOrganizationWithOwner(
        req.userSession!.userId,
        data,
      );

      // Instant 90-second onboarding: populate location, brand theme, 1st professional & 3 starter services
      if (data.auto_seed_starter) {
        const blueprint = resolveStarterTemplate(
          data.template_key,
          data.business_category,
        );
        const ownerUser = await repo.findUserById(req.userSession!.userId);

        try {
          await repo.updateBusinessProfile(organization.id, {
            description: blueprint.description_suffix,
            service_mode: data.service_mode ?? blueprint.service_mode,
            ...(data.city ? { city: data.city } : {}),
            ...(data.state ? { state: data.state } : {}),
            ...(data.neighborhood
              ? {
                  neighborhood: data.neighborhood,
                  service_neighborhoods: [data.neighborhood],
                }
              : {}),
            ...(data.phone ? { phone: data.phone } : {}),
            ...(data.latitude !== undefined ? { latitude: data.latitude } : {}),
            ...(data.longitude !== undefined ? { longitude: data.longitude } : {}),
            public_status: true,
          });
          await repo.updateOrganizationSettings(organization.id, {
            brand_primary: blueprint.brand_primary,
            brand_secondary: blueprint.brand_secondary,
            pwa_enabled: true,
            settings: { theme_preset: blueprint.theme_preset },
          });

          if (options.businessRepo) {
            await options.businessRepo.createProfessional(organization.id, {
              name: ownerUser?.full_name || organization.name,
              specialty: blueprint.specialty,
              avatar_color: blueprint.brand_primary,
              work_start_hour: 8,
              work_end_hour: 19,
            });
            for (const svc of blueprint.services) {
              await options.businessRepo.createService(organization.id, {
                name: svc.name,
                category: svc.category,
                description: svc.description,
                duration_minutes: svc.duration_minutes,
                price_cents: svc.price_cents,
                requires_deposit: false,
                deposit_cents: null,
              });
            }
          }

          const refreshed = await repo.getOrganizationForUser(
            organization.id,
            req.userSession!.userId,
          );
          if (refreshed) {
            organization = refreshed;
          }
        } catch {
          // Starter seeding is best-effort; never fail organization creation
        }
      }

      return reply
        .status(201)
        .send(createSuccessEnvelope({ organization }, req.id));
    },
  );

  app.get<{ Params: { id: string } }>(
    "/api/v1/organizations/:id",
    { preHandler: requireOrgRole() },
    async (req) => {
      const organization = await repo.getOrganizationForUser(
        req.params.id,
        req.userSession!.userId,
      );
      return createSuccessEnvelope({ organization }, req.id);
    },
  );

  app.patch<{ Params: { id: string } }>(
    "/api/v1/organizations/:id",
    { preHandler: requireOrgRole(["owner", "admin"]) },
    async (req) => {
      const data = parseOrFail(
        UpdateOrganizationRequestSchema,
        req.body,
        "Dados inválidos para atualização da organização.",
      );
      const updated = await repo.updateOrganization(req.params.id, data);
      await repo.appendAuditLog({
        organization_id: req.params.id,
        actor_type: "user",
        actor_id: req.userSession!.userId,
        action: "organization.updated",
        resource_type: "organization",
        resource_id: req.params.id,
        metadata: data as Record<string, unknown>,
      });
      return createSuccessEnvelope({ organization: updated }, req.id);
    },
  );

  // ============================================================================
  // Business Profile & White-Label / PWA Settings
  // ============================================================================

  app.patch<{ Params: { id: string } }>(
    "/api/v1/organizations/:id/profile",
    { preHandler: requireOrgRole(["owner", "admin"]) },
    async (req) => {
      const data = parseOrFail(
        UpdateBusinessProfileRequestSchema,
        req.body,
        "Dados inválidos para perfil comercial.",
      );
      const profile = await repo.updateBusinessProfile(req.params.id, data);
      await repo.appendAuditLog({
        organization_id: req.params.id,
        actor_type: "user",
        actor_id: req.userSession!.userId,
        action: "business_profile.updated",
        resource_type: "business_profile",
        resource_id: req.params.id,
        metadata: {
          public_status: profile.public_status,
          display_name: profile.display_name,
        },
      });
      return createSuccessEnvelope({ profile }, req.id);
    },
  );

  app.patch<{ Params: { id: string } }>(
    "/api/v1/organizations/:id/settings",
    { preHandler: requireOrgRole(["owner", "admin"]) },
    async (req) => {
      const data = parseOrFail(
        UpdateOrganizationSettingsRequestSchema,
        req.body,
        "Configurações white-label/PWA inválidas.",
      );
      const settings = await repo.updateOrganizationSettings(
        req.params.id,
        data,
      );
      await repo.appendAuditLog({
        organization_id: req.params.id,
        actor_type: "user",
        actor_id: req.userSession!.userId,
        action: "organization_settings.updated",
        resource_type: "organization_settings",
        resource_id: req.params.id,
        metadata: {
          brand_primary: settings.brand_primary,
          brand_secondary: settings.brand_secondary,
          pwa_enabled: settings.pwa_enabled,
        },
      });
      return createSuccessEnvelope({ settings }, req.id);
    },
  );

  // ============================================================================
  // Members & RBAC (Anti-Escalation + Last-Owner Protection)
  // ============================================================================

  app.get<{ Params: { id: string } }>(
    "/api/v1/organizations/:id/members",
    { preHandler: requireOrgRole() },
    async (req) => {
      const members = await repo.listMembers(req.params.id);
      return createSuccessEnvelope({ members }, req.id);
    },
  );

  app.post<{ Params: { id: string } }>(
    "/api/v1/organizations/:id/members",
    { preHandler: requireOrgRole(["owner", "admin"]) },
    async (req, reply) => {
      const data = parseOrFail(
        InviteMemberRequestSchema,
        req.body,
        "Dados inválidos para convite de membro.",
      );

      if (!canAssignRole(req.orgMembership!.role, data.role)) {
        return reply
          .status(403)
          .send(
            createErrorEnvelope(
              "FORBIDDEN",
              "Apenas um owner pode adicionar outro owner à organização.",
              req.id,
            ),
          );
      }

      const member = await repo.inviteMember(req.params.id, data);
      await repo.appendAuditLog({
        organization_id: req.params.id,
        actor_type: "user",
        actor_id: req.userSession!.userId,
        action: "member.invited",
        resource_type: "organization_member",
        resource_id: member.user_id,
        metadata: { email: member.email, role: member.role },
      });

      return reply.status(201).send(createSuccessEnvelope({ member }, req.id));
    },
  );

  app.patch<{ Params: { id: string; userId: string } }>(
    "/api/v1/organizations/:id/members/:userId",
    { preHandler: requireOrgRole(["owner", "admin"]) },
    async (req, reply) => {
      const data = parseOrFail(
        UpdateMemberRequestSchema,
        req.body,
        "Dados inválidos para atualização de membro.",
      );

      const targetMembership = await repo.getActiveMembership(
        req.params.id,
        req.params.userId,
      );
      const actorRole = req.orgMembership!.role;

      if (targetMembership?.role === "owner" && actorRole !== "owner") {
        return reply
          .status(403)
          .send(
            createErrorEnvelope(
              "FORBIDDEN",
              "Apenas um owner pode alterar outro owner.",
              req.id,
            ),
          );
      }

      if (data.role && !canAssignRole(actorRole, data.role)) {
        return reply
          .status(403)
          .send(
            createErrorEnvelope(
              "FORBIDDEN",
              "Apenas um owner pode promover um membro para owner.",
              req.id,
            ),
          );
      }

      const member = await repo.updateMember(
        req.params.id,
        req.params.userId,
        data,
      );

      await repo.appendAuditLog({
        organization_id: req.params.id,
        actor_type: "user",
        actor_id: req.userSession!.userId,
        action: "member.updated",
        resource_type: "organization_member",
        resource_id: member.user_id,
        metadata: { role: member.role, status: member.status },
      });

      return createSuccessEnvelope({ member }, req.id);
    },
  );

  // ============================================================================
  // Domains (Multi-Domain & Custom Domains)
  // ============================================================================

  app.get<{ Params: { id: string } }>(
    "/api/v1/organizations/:id/domains",
    { preHandler: requireOrgRole() },
    async (req) => {
      const domains = await repo.listDomains(req.params.id);
      return createSuccessEnvelope({ domains }, req.id);
    },
  );

  app.post<{ Params: { id: string } }>(
    "/api/v1/organizations/:id/domains",
    { preHandler: requireOrgRole(["owner", "admin"]) },
    async (req, reply) => {
      const data = parseOrFail(
        AddDomainRequestSchema,
        req.body,
        "Informe um domínio válido.",
      );

      const domain = await repo.addDomain(req.params.id, data);
      await repo.appendAuditLog({
        organization_id: req.params.id,
        actor_type: "user",
        actor_id: req.userSession!.userId,
        action: "domain.added",
        resource_type: "organization_domain",
        resource_id: domain.id,
        metadata: { domain: domain.domain },
      });

      return reply.status(201).send(
        createSuccessEnvelope(
          {
            domain,
            dns_instructions: {
              cname_target: baseDomain,
              txt_record_name: `_flowsync.${domain.domain}`,
              txt_record_value: domain.verification_token,
            },
          },
          req.id,
        ),
      );
    },
  );

  app.post<{ Params: { id: string; domainId: string } }>(
    "/api/v1/organizations/:id/domains/:domainId/verify",
    { preHandler: requireOrgRole(["owner", "admin"]) },
    async (req) => {
      const domain = await repo.verifyDomain(
        req.params.id,
        req.params.domainId,
      );
      await repo.appendAuditLog({
        organization_id: req.params.id,
        actor_type: "user",
        actor_id: req.userSession!.userId,
        action: "domain.verified",
        resource_type: "organization_domain",
        resource_id: domain.id,
        metadata: { domain: domain.domain },
      });
      return createSuccessEnvelope({ domain }, req.id);
    },
  );

  // ============================================================================
  // Audit Logs (Strictly owner/admin)
  // ============================================================================

  app.get<{ Params: { id: string }; Querystring: { limit?: string } }>(
    "/api/v1/organizations/:id/audit-logs",
    { preHandler: requireOrgRole(["owner", "admin"]) },
    async (req) => {
      const rawLimit = Number(req.query.limit ?? 50);
      const limit = Number.isFinite(rawLimit)
        ? Math.min(Math.max(Math.floor(rawLimit), 1), 200)
        : 50;
      const logs = await repo.listAuditLogs(req.params.id, limit);
      return createSuccessEnvelope({ logs }, req.id);
    },
  );

  // ============================================================================
  // Public Host Resolution (Used by apps/web SSR, PWA manifest & Muse discovery)
  // ============================================================================

  app.get<{ Querystring: { host?: string; slug?: string } }>(
    "/api/v1/public/resolve",
    async (req, reply) => {
      let storefront = undefined;

      if (req.query.slug) {
        storefront = await repo.resolvePublicStorefrontBySlug(req.query.slug);
      } else if (req.query.host) {
        const resolution = resolveTenantFromHost(req.query.host, baseDomain);
        if (resolution.kind === "subdomain") {
          storefront = await repo.resolvePublicStorefrontBySlug(
            resolution.slug,
          );
        } else if (resolution.kind === "custom_domain") {
          storefront = await repo.resolvePublicStorefrontByDomain(
            resolution.domain,
          );
        } else if (resolution.kind === "platform_root") {
          storefront =
            await repo.resolvePublicStorefrontBySlug("barberflow-demo");
        }
      }

      if (!storefront) {
        return reply
          .status(404)
          .send(
            createErrorEnvelope(
              "RESOURCE_NOT_FOUND",
              "Estabelecimento não encontrado ou não publicado.",
              req.id,
            ),
          );
      }

      return createSuccessEnvelope({ storefront }, req.id);
    },
  );

  app.get<{
    Querystring: {
      city?: string;
      neighborhood?: string;
      category?: string;
      q?: string;
      limit?: string;
    };
  }>("/api/v1/public/directory", async (req) => {
    const rawLimit = Number(req.query.limit ?? 60);
    const limit = Number.isFinite(rawLimit)
      ? Math.min(Math.max(Math.floor(rawLimit), 1), 100)
      : 60;

    const businesses = await repo.listPublicDirectory({
      city: req.query.city,
      neighborhood: req.query.neighborhood,
      category: req.query.category,
      q: req.query.q,
      limit,
    });

    return createSuccessEnvelope(
      {
        businesses,
        total: businesses.length,
      },
      req.id,
    );
  });

  app.get<{ Params: { slug: string }; Querystring: { limit?: string } }>(
    "/api/v1/public/businesses/:slug/indications",
    async (req) => {
      const rawLimit = Number(req.query.limit ?? 20);
      const limit = Number.isFinite(rawLimit)
        ? Math.min(Math.max(Math.floor(rawLimit), 1), 50)
        : 20;
      const result = await repo.listBusinessIndications(
        req.params.slug,
        limit,
      );
      return createSuccessEnvelope(result, req.id);
    },
  );

  // Admin: Digital Receipts & Customer Review Replies
  app.get<{ Params: { id: string }; Querystring: { limit?: string } }>(
    "/api/v1/organizations/:id/receipts",
    { preHandler: requireOrgRole() },
    async (req) => {
      const rawLimit = Number(req.query.limit ?? 30);
      const limit = Number.isFinite(rawLimit)
        ? Math.min(Math.max(Math.floor(rawLimit), 1), 100)
        : 30;
      const receipts = await repo.listServiceReceipts(req.params.id, limit);
      return createSuccessEnvelope({ receipts }, req.id);
    },
  );

  app.post<{ Params: { id: string } }>(
    "/api/v1/organizations/:id/receipts",
    { preHandler: requireOrgRole() },
    async (req, reply) => {
      const data = parseOrFail(
        CreateServiceReceiptRequestSchema,
        req.body,
        "Informe nome do cliente, descrição do serviço e valor.",
      );
      const receipt = await repo.createServiceReceipt(req.params.id, data);
      await repo.appendAuditLog({
        organization_id: req.params.id,
        actor_type: "user",
        actor_id: req.userSession!.userId,
        action: "receipt.created",
        resource_type: "service_receipt",
        resource_id: receipt.id,
        metadata: { receipt_code: receipt.receipt_code, amount_cents: receipt.amount_cents },
      });
      return reply.status(201).send(createSuccessEnvelope({ receipt }, req.id));
    },
  );

  app.get<{ Params: { id: string }; Querystring: { limit?: string } }>(
    "/api/v1/organizations/:id/indications",
    { preHandler: requireOrgRole() },
    async (req) => {
      const rawLimit = Number(req.query.limit ?? 50);
      const limit = Number.isFinite(rawLimit)
        ? Math.min(Math.max(Math.floor(rawLimit), 1), 100)
        : 50;
      const result = await repo.listOrganizationIndications(req.params.id, limit);
      return createSuccessEnvelope(result, req.id);
    },
  );

  app.post<{ Params: { id: string; indicationId: string } }>(
    "/api/v1/organizations/:id/indications/:indicationId/reply",
    { preHandler: requireOrgRole(["owner", "admin", "manager"]) },
    async (req) => {
      const data = parseOrFail(
        ReplyIndicationRequestSchema,
        req.body,
        "Escreva sua resposta ao cliente.",
      );
      const indication = await repo.replyToIndication(
        req.params.id,
        req.params.indicationId,
        data,
      );
      return createSuccessEnvelope({ indication }, req.id);
    },
  );

  // Public Digital Receipt Viewer
  app.get<{ Params: { code: string } }>(
    "/api/v1/public/receipts/:code",
    async (req, reply) => {
      const result = await repo.getPublicReceiptByCode(req.params.code);
      if (!result) {
        return reply
          .status(404)
          .send(
            createErrorEnvelope(
              "RESOURCE_NOT_FOUND",
              "Recibo não encontrado.",
              req.id,
            ),
          );
      }
      return createSuccessEnvelope(result, req.id);
    },
  );

  app.post<{ Params: { slug: string } }>(
    "/api/v1/public/businesses/:slug/indications",
    async (req, reply) => {
      const data = parseOrFail(
        CreateBusinessIndicationRequestSchema,
        req.body,
        "Informe seu nome, WhatsApp com DDD e nota para indicar este profissional.",
      );
      const rawIp =
        (typeof req.headers["x-forwarded-for"] === "string"
          ? req.headers["x-forwarded-for"].split(",")[0]
          : req.ip) ?? "";
      const ipHash = rawIp
        ? crypto.createHash("sha256").update(rawIp.trim()).digest("hex")
        : null;
      const result = await repo.addBusinessIndication(req.params.slug, data, {
        ipHash,
      });
      return reply.status(201).send(createSuccessEnvelope(result, req.id));
    },
  );

  app.post<{ Params: { slug: string } }>(
    "/api/v1/public/businesses/:slug/report",
    async (req, reply) => {
      const data = parseOrFail(
        CreateBusinessReportRequestSchema,
        req.body,
        "Selecione o motivo da denúncia.",
      );
      const result = await repo.createBusinessReport(req.params.slug, data);
      return reply.status(201).send(createSuccessEnvelope(result, req.id));
    },
  );

  app.post<{ Params: { slug: string } }>(
    "/api/v1/public/businesses/:slug/contact-click",
    async (req) => {
      const result = await repo.recordWhatsappContactClick(req.params.slug);
      return createSuccessEnvelope(result, req.id);
    },
  );
}
