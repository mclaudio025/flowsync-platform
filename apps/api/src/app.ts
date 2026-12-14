import crypto from "node:crypto";
import Fastify, { type FastifyInstance, type FastifyRequest } from "fastify";
import cors from "@fastify/cors";
import helmet from "@fastify/helmet";
import rateLimit from "@fastify/rate-limit";
import swagger from "@fastify/swagger";
import swaggerUi from "@fastify/swagger-ui";
import {
  AgentBookingRequestSchema,
  type AgentScope,
  createErrorEnvelope,
  createSuccessEnvelope,
} from "@flowsync/shared-types";
import { hasRequiredScopes } from "@flowsync/tenant-context";
import {
  InMemoryAgentStore,
  type AgentCredentialRecord,
} from "./modules/agent-gateway/store.js";
import type { BusinessRepository } from "./modules/business/domain/repository.js";
import { InMemoryBusinessRepository } from "./modules/business/infrastructure/in-memory-business-repository.js";
import { SupabaseBusinessRepository } from "./modules/business/infrastructure/supabase-business-repository.js";
import { registerBusinessRoutes } from "./modules/business/presentation/routes.js";
import type { FiscalRepository } from "./modules/fiscal/domain/repository.js";
import { InMemoryFiscalRepository } from "./modules/fiscal/infrastructure/in-memory-fiscal-repository.js";
import { SupabaseFiscalRepository } from "./modules/fiscal/infrastructure/supabase-fiscal-repository.js";
import { registerFiscalRoutes } from "./modules/fiscal/presentation/routes.js";
import { PlatformError } from "./modules/platform/domain/errors.js";
import type { PlatformRepository } from "./modules/platform/domain/repository.js";
import { AuthService } from "./modules/platform/infrastructure/auth-service.js";
import { InMemoryPlatformRepository } from "./modules/platform/infrastructure/in-memory-repository.js";
import { SupabasePlatformRepository } from "./modules/platform/infrastructure/supabase-platform-repository.js";
import { registerPlatformRoutes } from "./modules/platform/presentation/routes.js";
import { createSupabaseClientsFromEnv } from "./shared/supabase.js";

export interface BuildAppOptions {
  logger?: boolean;
  agentStore?: InMemoryAgentStore;
  platformRepo?: PlatformRepository;
  businessRepo?: BusinessRepository;
  fiscalRepo?: FiscalRepository;
  authService?: AuthService;
  baseDomain?: string;
}

declare module "fastify" {
  interface FastifyRequest {
    agentAuth?: AgentCredentialRecord;
  }
}

export async function buildApp(
  options: BuildAppOptions = {},
): Promise<FastifyInstance> {
  const baseDomain =
    options.baseDomain ?? process.env.PLATFORM_BASE_DOMAIN ?? "flowsync.local";
  const supabaseClients =
    options.platformRepo || options.businessRepo || options.fiscalRepo
      ? null
      : createSupabaseClientsFromEnv();

  const databaseMode = supabaseClients ? "supabase_cloud" : "in_memory_demo";
  const agentStore = options.agentStore ?? new InMemoryAgentStore();
  const platformRepo =
    options.platformRepo ??
    (supabaseClients
      ? new SupabasePlatformRepository(supabaseClients, { baseDomain })
      : new InMemoryPlatformRepository({ baseDomain }));
  const businessRepo =
    options.businessRepo ??
    (supabaseClients
      ? new SupabaseBusinessRepository(supabaseClients)
      : new InMemoryBusinessRepository());
  const fiscalRepo =
    options.fiscalRepo ??
    (supabaseClients
      ? new SupabaseFiscalRepository(supabaseClients)
      : new InMemoryFiscalRepository());
  const authService = options.authService ?? new AuthService();

  const app = Fastify({
    bodyLimit: 2 * 1024 * 1024, // 2 MiB for compressed WebP/JPEG profile & gallery photos
    genReqId: (req) => {
      const incoming = req.headers["x-request-id"];
      if (typeof incoming === "string" && incoming.trim().length > 0) {
        return incoming.trim().slice(0, 128);
      }
      return crypto.randomUUID();
    },
    logger:
      options.logger === false
        ? false
        : {
            level: process.env.LOG_LEVEL ?? "info",
            redact: {
              paths: [
                "req.headers.authorization",
                "req.headers.cookie",
                "req.headers['x-api-key']",
                "*.password",
                "*.token",
                "*.credential",
              ],
              censor: "[REDACTED]",
            },
          },
  });

  await app.register(helmet, {
    contentSecurityPolicy: false,
  });

  const allowedOrigins = process.env.CORS_ORIGINS?.split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  await app.register(cors, {
    origin:
      allowedOrigins && allowedOrigins.length > 0
        ? (origin, cb) => {
            if (
              !origin ||
              allowedOrigins.includes(origin) ||
              origin === `https://${baseDomain}` ||
              origin === `https://www.${baseDomain}` ||
              origin.endsWith(`.${baseDomain}`)
            ) {
              cb(null, true);
              return;
            }
            cb(null, false);
          }
        : true,
    methods: ["GET", "HEAD", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: [
      "Content-Type",
      "Authorization",
      "Idempotency-Key",
      "X-Request-Id",
    ],
  });

  await app.register(rateLimit, {
    max: 180,
    timeWindow: "1 minute",
    errorResponseBuilder: (req) =>
      createErrorEnvelope(
        "RATE_LIMITED",
        "Limite de requisições excedido. Tente novamente em instantes.",
        req.id,
      ),
  });

  await app.register(swagger, {
    openapi: {
      openapi: "3.1.0",
      info: {
        title: "FlowSync Platform API & Agent Gateway",
        description:
          "API REST operacional, Platform Core, Business Core e Agent Gateway multi-tenant da FlowSync Platform (STF-001).",
        version: "1.2.0",
      },
      components: {
        securitySchemes: {
          UserBearer: {
            type: "http",
            scheme: "bearer",
            bearerFormat: "JWT",
          },
          AgentBearer: {
            type: "http",
            scheme: "bearer",
            bearerFormat: "FlowSync Agent API Key",
          },
        },
      },
    },
  });

  await app.register(swaggerUi, {
    routePrefix: "/docs",
  });

  app.addHook("onSend", async (req, reply, payload) => {
    reply.header("x-request-id", req.id);
    return payload;
  });

  app.setErrorHandler((err, req, reply) => {
    if (err instanceof PlatformError) {
      return reply
        .status(err.statusCode)
        .send(createErrorEnvelope(err.code, err.message, req.id, err.details));
    }

    req.log.error({ err }, "Unhandled error");
    const statusCode =
      typeof (err as { statusCode?: number }).statusCode === "number"
        ? (err as { statusCode: number }).statusCode
        : 500;
    const code = statusCode === 429 ? "RATE_LIMITED" : "INTERNAL_ERROR";
    const errMessage =
      err instanceof Error && err.message
        ? err.message
        : "Erro ao processar requisição.";
    return reply
      .status(statusCode)
      .send(
        createErrorEnvelope(
          code,
          statusCode === 500 ? "Erro interno inesperado." : errMessage,
          req.id,
        ),
      );
  });

  // Register Sprint 1 (Platform Core) & Sprint 2 (Business Core) Routes
  await registerPlatformRoutes(app, {
    repo: platformRepo,
    businessRepo,
    authService,
    baseDomain,
  });

  await registerBusinessRoutes(app, {
    businessRepo,
    platformRepo,
    authService,
  });

  await registerFiscalRoutes(app, {
    fiscalRepo,
    businessRepo,
    platformRepo,
    authService,
  });

  function requireAgentScope(requiredScopes: readonly AgentScope[]) {
    return async (
      req: FastifyRequest,
      reply: import("fastify").FastifyReply,
    ) => {
      const authHeader = req.headers.authorization;
      if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return reply
          .status(401)
          .send(
            createErrorEnvelope(
              "UNAUTHORIZED",
              "Credencial de agente ausente ou malformada.",
              req.id,
            ),
          );
      }

      const rawToken = authHeader.slice("Bearer ".length).trim();
      const credential = agentStore.findCredential(rawToken);
      if (!credential) {
        return reply
          .status(401)
          .send(
            createErrorEnvelope(
              "UNAUTHORIZED",
              "Credencial de agente inválida ou revogada.",
              req.id,
            ),
          );
      }

      if (!hasRequiredScopes(credential.scopes, requiredScopes)) {
        return reply
          .status(403)
          .send(
            createErrorEnvelope(
              "INVALID_SCOPE",
              `Escopo insuficiente. Necessário: ${requiredScopes.join(", ")}.`,
              req.id,
            ),
          );
      }

      req.agentAuth = credential;
    };
  }

  // Healthcheck
  app.get("/health", async (req) =>
    createSuccessEnvelope(
      {
        status: "ok",
        service: "flowsync-api",
        database_mode: databaseMode,
        timestamp: new Date().toISOString(),
      },
      req.id,
    ),
  );

  // Internal domain verification endpoint for Caddy On-Demand TLS (VPS Contabo)
  app.get<{ Querystring: { domain?: string } }>(
    "/api/v1/internal/domains/verify",
    async (req, reply) => {
      const domain = req.query.domain?.trim().toLowerCase() ?? "";
      const allowed =
        Boolean(domain) &&
        ((await platformRepo.isDomainAllowedForTls(domain)) ||
          agentStore.isDomainAllowed(domain));

      if (!allowed) {
        return reply
          .status(404)
          .send(
            createErrorEnvelope(
              "RESOURCE_NOT_FOUND",
              "Domínio não autorizado para emissão TLS.",
              req.id,
            ),
          );
      }
      return reply.status(200).send({ allowed: true, domain });
    },
  );

  // Public Discovery Endpoints (Storefront / Meta Muse / SEO)
  app.get<{ Params: { slug: string } }>(
    "/api/v1/public/businesses/:slug",
    async (req, reply) => {
      const storefront = await platformRepo.resolvePublicStorefrontBySlug(
        req.params.slug,
      );
      if (!storefront) {
        return reply
          .status(404)
          .send(
            createErrorEnvelope(
              "RESOURCE_NOT_FOUND",
              "Estabelecimento não encontrado ou não público.",
              req.id,
            ),
          );
      }
      return createSuccessEnvelope(storefront, req.id);
    },
  );

  app.get<{ Params: { slug: string } }>(
    "/api/v1/public/businesses/:slug/services",
    async (req, reply) => {
      const storefront = await platformRepo.resolvePublicStorefrontBySlug(
        req.params.slug,
      );
      if (!storefront) {
        return reply
          .status(404)
          .send(
            createErrorEnvelope(
              "RESOURCE_NOT_FOUND",
              "Estabelecimento não encontrado.",
              req.id,
            ),
          );
      }
      const services = await businessRepo.listServices(
        storefront.organization_id,
        true,
      );
      return createSuccessEnvelope({ services }, req.id);
    },
  );

  // Agent Gateway Endpoints (Authenticated + Scoped + Idempotent + Unified with Business Core)
  app.get(
    "/api/v1/agent/capabilities",
    { preHandler: requireAgentScope(["business:read"]) },
    async (req) =>
      createSuccessEnvelope(
        {
          organization_id: req.agentAuth!.organizationId,
          organization_slug: req.agentAuth!.organizationSlug,
          granted_scopes: req.agentAuth!.scopes,
          supported_operations: [
            "get_business_profile",
            "list_services",
            "get_availability",
            "create_booking",
            "get_operation_status",
          ],
          human_approval_for_payments: true,
        },
        req.id,
      ),
  );

  app.get(
    "/api/v1/agent/services",
    { preHandler: requireAgentScope(["catalog:read"]) },
    async (req) => {
      const services = await businessRepo.listServices(
        req.agentAuth!.organizationId,
        true,
      );
      return createSuccessEnvelope(
        {
          organization_id: req.agentAuth!.organizationId,
          services,
        },
        req.id,
      );
    },
  );

  app.get<{
    Querystring: {
      date?: string;
      service_id?: string;
      professional_id?: string;
    };
  }>(
    "/api/v1/agent/availability",
    { preHandler: requireAgentScope(["availability:read"]) },
    async (req, reply) => {
      const { date, service_id, professional_id } = req.query;
      if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !service_id) {
        return reply
          .status(422)
          .send(
            createErrorEnvelope(
              "VALIDATION_ERROR",
              "Informe date (YYYY-MM-DD) e service_id.",
              req.id,
            ),
          );
      }
      const slots = await businessRepo.getAvailability({
        organizationId: req.agentAuth!.organizationId,
        date,
        serviceId: service_id,
        professionalId: professional_id || undefined,
      });
      return createSuccessEnvelope({ date, slots }, req.id);
    },
  );

  app.post(
    "/api/v1/agent/bookings",
    { preHandler: requireAgentScope(["bookings:write"]) },
    async (req, reply) => {
      const idempotencyKey = req.headers["idempotency-key"];
      if (
        typeof idempotencyKey !== "string" ||
        idempotencyKey.trim().length < 8 ||
        idempotencyKey.trim().length > 128
      ) {
        return reply
          .status(422)
          .send(
            createErrorEnvelope(
              "VALIDATION_ERROR",
              "Header Idempotency-Key obrigatório (8 a 128 caracteres).",
              req.id,
            ),
          );
      }

      const parsed = AgentBookingRequestSchema.safeParse(req.body);
      if (!parsed.success) {
        return reply
          .status(422)
          .send(
            createErrorEnvelope(
              "VALIDATION_ERROR",
              "Dados inválidos para criação de agendamento.",
              req.id,
              parsed.error.flatten(),
            ),
          );
      }

      const orgId = req.agentAuth!.organizationId;
      const payloadHash = crypto
        .createHash("sha256")
        .update(JSON.stringify(parsed.data))
        .digest("hex");

      const existing = agentStore.getIdempotency(orgId, idempotencyKey.trim());
      if (existing) {
        if (existing.payloadHash !== payloadHash) {
          return reply
            .status(409)
            .send(
              createErrorEnvelope(
                "IDEMPOTENCY_CONFLICT",
                "Idempotency-Key já utilizada com payload diferente.",
                req.id,
              ),
            );
        }
        return reply.status(existing.statusCode).send(existing.responseBody);
      }

      const startsAtDate = new Date(parsed.data.starts_at);
      const isoDate = startsAtDate.toISOString().slice(0, 10);
      const hhmm = startsAtDate.toISOString().slice(11, 16);

      const booking = await businessRepo.createBooking(
        orgId,
        {
          service_id: parsed.data.service_id,
          date: isoDate,
          start_time: hhmm,
          customer_name: parsed.data.customer_name,
          customer_phone: parsed.data.customer_phone,
          payment_method: "pix_psp",
          notes: parsed.data.notes,
        },
        "agent",
      );

      const service = await businessRepo.getService(orgId, booking.service_id);
      const operationId = crypto.randomUUID();
      const requiresPayment =
        booking.status === "awaiting_confirmation" &&
        Boolean(service?.deposit_cents);

      const status = requiresPayment ? "awaiting_confirmation" : "succeeded";
      const responseStatus = requiresPayment ? 202 : 201;

      await platformRepo.appendAuditLog({
        organization_id: orgId,
        actor_type: "agent",
        actor_id: req.agentAuth!.integrationId,
        action: "agent.booking.created",
        resource_type: "booking",
        resource_id: booking.id,
        metadata: {
          provider: req.agentAuth!.provider,
          date: booking.date,
          start_time: booking.start_time,
          professional_name: booking.professional_name,
        },
      });

      const body = createSuccessEnvelope(
        {
          operation_id: operationId,
          status,
          resource: {
            type: "booking",
            id: booking.id,
            service_id: booking.service_id,
            professional_name: booking.professional_name,
            starts_at: booking.starts_at,
          },
          ...(requiresPayment
            ? {
                payment_handoff: {
                  required: true,
                  amount_cents: service!.deposit_cents!,
                  currency: "BRL",
                  checkout_url: `https://pay.flowsync.local/checkout/${booking.id}`,
                  expires_at: new Date(Date.now() + 15 * 60_000).toISOString(),
                  human_approval_required: true,
                },
              }
            : {}),
        },
        req.id,
      );

      agentStore.setIdempotency(orgId, idempotencyKey.trim(), {
        payloadHash,
        statusCode: responseStatus,
        responseBody: body,
      });

      return reply.status(responseStatus).send(body);
    },
  );

  return app;
}
