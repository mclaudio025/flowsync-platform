import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import {
  CreateBookingRequestSchema,
  CreateCustomerRequestSchema,
  CreateProfessionalRequestSchema,
  CreateServiceRequestSchema,
  UpdateServiceRequestSchema,
  createErrorEnvelope,
  createSuccessEnvelope,
  type MemberRole,
} from "@flowsync/shared-types";
import { hasRequiredRole } from "@flowsync/tenant-context";
import { PlatformError } from "../../platform/domain/errors.js";
import type { PlatformRepository } from "../../platform/domain/repository.js";
import type { AuthService } from "../../platform/infrastructure/auth-service.js";
import { dispatchBookingWebhook } from "../../../shared/webhook-dispatcher.js";
import type { BusinessRepository } from "../domain/repository.js";

export interface BusinessRoutesOptions {
  businessRepo: BusinessRepository;
  platformRepo: PlatformRepository;
  authService: AuthService;
}

export async function registerBusinessRoutes(
  app: FastifyInstance,
  options: BusinessRoutesOptions,
): Promise<void> {
  const { businessRepo, platformRepo, authService } = options;

  function requireOrgRole(allowedRoles?: readonly MemberRole[]) {
    return async (req: FastifyRequest, reply: FastifyReply) => {
      const authHeader = req.headers.authorization;
      if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return reply
          .status(401)
          .send(
            createErrorEnvelope(
              "UNAUTHORIZED",
              "Autenticação obrigatória.",
              req.id,
            ),
          );
      }

      const token = authHeader.slice("Bearer ".length).trim();
      const session = await authService.verifyBearerToken(token);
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

      const membership = await platformRepo.getActiveMembership(
        orgId,
        session.userId,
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

      req.userSession = session;
      req.orgMembership = { organizationId: orgId, role: membership.role };
    };
  }

  function parseOrFail<T>(
    schema: {
      safeParse: (
        input: unknown,
      ) =>
        | { success: true; data: T }
        | { success: false; error: { flatten: () => unknown } };
    },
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
  // Public Storefront & Meta Muse Business Core Endpoints
  // ============================================================================

  app.get<{ Params: { slug: string } }>(
    "/api/v1/public/businesses/:slug/catalog",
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

      const [services, professionals] = await Promise.all([
        businessRepo.listServices(storefront.organization_id, true),
        businessRepo.listProfessionals(storefront.organization_id, true),
      ]);

      return createSuccessEnvelope(
        {
          organization_id: storefront.organization_id,
          slug: storefront.slug,
          services,
          professionals,
        },
        req.id,
      );
    },
  );

  app.get<{
    Params: { slug: string };
    Querystring: {
      date?: string;
      service_id?: string;
      professional_id?: string;
    };
  }>("/api/v1/public/businesses/:slug/availability", async (req, reply) => {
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

    const { date, service_id, professional_id } = req.query;
    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !service_id) {
      return reply
        .status(422)
        .send(
          createErrorEnvelope(
            "VALIDATION_ERROR",
            "Informe os parâmetros date (YYYY-MM-DD) e service_id.",
            req.id,
          ),
        );
    }

    const slots = await businessRepo.getAvailability({
      organizationId: storefront.organization_id,
      date,
      serviceId: service_id,
      professionalId: professional_id || undefined,
    });

    return createSuccessEnvelope({ date, slots }, req.id);
  });

  app.post<{ Params: { slug: string } }>(
    "/api/v1/public/businesses/:slug/bookings",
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

      const data = parseOrFail(
        CreateBookingRequestSchema,
        req.body,
        "Dados inválidos para agendamento.",
      );

      const booking = await businessRepo.createBooking(
        storefront.organization_id,
        data,
        "pwa",
      );

      const service = await businessRepo.getService(
        storefront.organization_id,
        booking.service_id,
      );
      const requiresDeposit =
        booking.status === "awaiting_confirmation" &&
        Boolean(service?.deposit_cents);

      await platformRepo.appendAuditLog({
        organization_id: storefront.organization_id,
        actor_type: "system",
        actor_id: booking.customer_id,
        action: "booking.created",
        resource_type: "booking",
        resource_id: booking.id,
        metadata: {
          source: "pwa",
          service_name: booking.service_name,
          professional_name: booking.professional_name,
          date: booking.date,
          start_time: booking.start_time,
        },
      });

      dispatchBookingWebhook({
        event: "booking.created",
        organizationId: storefront.organization_id,
        storefront,
        booking,
      });

      return reply.status(requiresDeposit ? 202 : 201).send(
        createSuccessEnvelope(
          {
            booking,
            ...(requiresDeposit
              ? {
                  payment_handoff: {
                    required: true,
                    amount_cents: service!.deposit_cents!,
                    currency: "BRL",
                    checkout_url: `https://pay.flowsync.local/checkout/${booking.id}`,
                    pix_copy_paste: `00020126580014BR.GOV.BCB.PIX0136${booking.id}5204000053039865802BR`,
                    expires_at: new Date(
                      Date.now() + 15 * 60_000,
                    ).toISOString(),
                    human_approval_required: true,
                  },
                }
              : {}),
          },
          req.id,
        ),
      );
    },
  );

  app.post<{
    Params: { slug: string; bookingId: string };
    Body: { customer_phone?: string };
  }>(
    "/api/v1/public/businesses/:slug/bookings/:bookingId/cancel",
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

      const rawPhone = (req.body?.customer_phone ?? "").replace(/\D/g, "");
      if (rawPhone.length < 8) {
        return reply
          .status(422)
          .send(
            createErrorEnvelope(
              "VALIDATION_ERROR",
              "Informe o telefone cadastrado no agendamento para cancelar.",
              req.id,
            ),
          );
      }

      const allBookings = await businessRepo.listBookings(
        storefront.organization_id,
      );
      const target = allBookings.find((b) => b.id === req.params.bookingId);
      if (!target) {
        return reply
          .status(404)
          .send(
            createErrorEnvelope(
              "RESOURCE_NOT_FOUND",
              "Agendamento não encontrado.",
              req.id,
            ),
          );
      }

      const targetDigits = target.customer_phone.replace(/\D/g, "");
      if (!targetDigits || targetDigits.slice(-8) !== rawPhone.slice(-8)) {
        return reply
          .status(403)
          .send(
            createErrorEnvelope(
              "FORBIDDEN",
              "Telefone não confere com o titular do agendamento.",
              req.id,
            ),
          );
      }

      const cancelled = await businessRepo.cancelBooking(
        storefront.organization_id,
        req.params.bookingId,
      );

      await platformRepo.appendAuditLog({
        organization_id: storefront.organization_id,
        actor_type: "system",
        actor_id: cancelled.customer_id,
        action: "booking.cancelled",
        resource_type: "booking",
        resource_id: cancelled.id,
        metadata: {
          source: "pwa_customer",
          date: cancelled.date,
          start_time: cancelled.start_time,
        },
      });

      dispatchBookingWebhook({
        event: "booking.cancelled",
        organizationId: storefront.organization_id,
        storefront,
        booking: cancelled,
      });

      return createSuccessEnvelope({ booking: cancelled }, req.id);
    },
  );

  // ============================================================================
  // Authenticated Admin Business Core Endpoints
  // ============================================================================

  app.get<{ Params: { id: string } }>(
    "/api/v1/organizations/:id/services",
    { preHandler: requireOrgRole() },
    async (req) => {
      const services = await businessRepo.listServices(req.params.id, false);
      return createSuccessEnvelope({ services }, req.id);
    },
  );

  app.post<{ Params: { id: string } }>(
    "/api/v1/organizations/:id/services",
    { preHandler: requireOrgRole(["owner", "admin", "manager"]) },
    async (req, reply) => {
      const data = parseOrFail(
        CreateServiceRequestSchema,
        req.body,
        "Dados inválidos para criação de serviço.",
      );
      const service = await businessRepo.createService(req.params.id, data);
      await platformRepo.appendAuditLog({
        organization_id: req.params.id,
        actor_type: "user",
        actor_id: req.userSession!.userId,
        action: "service.created",
        resource_type: "service",
        resource_id: service.id,
        metadata: { name: service.name, price_cents: service.price_cents },
      });
      return reply.status(201).send(createSuccessEnvelope({ service }, req.id));
    },
  );

  app.patch<{ Params: { id: string; serviceId: string } }>(
    "/api/v1/organizations/:id/services/:serviceId",
    { preHandler: requireOrgRole(["owner", "admin", "manager"]) },
    async (req) => {
      const data = parseOrFail(
        UpdateServiceRequestSchema,
        req.body,
        "Dados inválidos para atualização de serviço.",
      );
      const service = await businessRepo.updateService(
        req.params.id,
        req.params.serviceId,
        data,
      );
      return createSuccessEnvelope({ service }, req.id);
    },
  );

  app.get<{ Params: { id: string } }>(
    "/api/v1/organizations/:id/professionals",
    { preHandler: requireOrgRole() },
    async (req) => {
      const professionals = await businessRepo.listProfessionals(
        req.params.id,
        false,
      );
      return createSuccessEnvelope({ professionals }, req.id);
    },
  );

  app.post<{ Params: { id: string } }>(
    "/api/v1/organizations/:id/professionals",
    { preHandler: requireOrgRole(["owner", "admin", "manager"]) },
    async (req, reply) => {
      const data = parseOrFail(
        CreateProfessionalRequestSchema,
        req.body,
        "Dados inválidos para cadastro de profissional.",
      );
      const professional = await businessRepo.createProfessional(
        req.params.id,
        data,
      );
      await platformRepo.appendAuditLog({
        organization_id: req.params.id,
        actor_type: "user",
        actor_id: req.userSession!.userId,
        action: "professional.created",
        resource_type: "professional",
        resource_id: professional.id,
        metadata: { name: professional.name },
      });
      return reply
        .status(201)
        .send(createSuccessEnvelope({ professional }, req.id));
    },
  );

  app.get<{ Params: { id: string } }>(
    "/api/v1/organizations/:id/customers",
    { preHandler: requireOrgRole() },
    async (req) => {
      const customers = await businessRepo.listCustomers(req.params.id);
      return createSuccessEnvelope({ customers }, req.id);
    },
  );

  app.post<{ Params: { id: string } }>(
    "/api/v1/organizations/:id/customers",
    { preHandler: requireOrgRole(["owner", "admin", "manager", "member"]) },
    async (req, reply) => {
      const data = parseOrFail(
        CreateCustomerRequestSchema,
        req.body,
        "Dados inválidos para cadastro de cliente.",
      );
      const customer = await businessRepo.createCustomer(req.params.id, data);
      return reply.status(201).send(createSuccessEnvelope({ customer }, req.id));
    },
  );

  app.get<{ Params: { id: string }; Querystring: { date?: string } }>(
    "/api/v1/organizations/:id/bookings",
    { preHandler: requireOrgRole() },
    async (req) => {
      const bookings = await businessRepo.listBookings(
        req.params.id,
        req.query.date,
      );
      return createSuccessEnvelope({ bookings }, req.id);
    },
  );

  app.post<{ Params: { id: string } }>(
    "/api/v1/organizations/:id/bookings",
    { preHandler: requireOrgRole(["owner", "admin", "manager", "member"]) },
    async (req, reply) => {
      const data = parseOrFail(
        CreateBookingRequestSchema,
        req.body,
        "Dados inválidos para agendamento.",
      );
      const booking = await businessRepo.createBooking(
        req.params.id,
        data,
        "admin",
      );
      await platformRepo.appendAuditLog({
        organization_id: req.params.id,
        actor_type: "user",
        actor_id: req.userSession!.userId,
        action: "booking.created",
        resource_type: "booking",
        resource_id: booking.id,
        metadata: {
          source: "admin",
          customer_name: booking.customer_name,
          date: booking.date,
          start_time: booking.start_time,
        },
      });
      const orgDetail = await platformRepo.getOrganizationForUser(
        req.params.id,
        req.userSession!.userId,
      );
      const storefront = orgDetail
        ? await platformRepo.resolvePublicStorefrontBySlug(orgDetail.slug)
        : undefined;
      dispatchBookingWebhook({
        event: "booking.created",
        organizationId: req.params.id,
        storefront,
        booking,
      });
      return reply.status(201).send(createSuccessEnvelope({ booking }, req.id));
    },
  );

  app.post<{ Params: { id: string; bookingId: string } }>(
    "/api/v1/organizations/:id/bookings/:bookingId/cancel",
    { preHandler: requireOrgRole(["owner", "admin", "manager", "member"]) },
    async (req) => {
      const booking = await businessRepo.cancelBooking(
        req.params.id,
        req.params.bookingId,
      );
      await platformRepo.appendAuditLog({
        organization_id: req.params.id,
        actor_type: "user",
        actor_id: req.userSession!.userId,
        action: "booking.cancelled",
        resource_type: "booking",
        resource_id: booking.id,
        metadata: { date: booking.date, start_time: booking.start_time },
      });
      const orgDetail = await platformRepo.getOrganizationForUser(
        req.params.id,
        req.userSession!.userId,
      );
      const storefront = orgDetail
        ? await platformRepo.resolvePublicStorefrontBySlug(orgDetail.slug)
        : undefined;
      dispatchBookingWebhook({
        event: "booking.cancelled",
        organizationId: req.params.id,
        storefront,
        booking,
      });
      return createSuccessEnvelope({ booking }, req.id);
    },
  );
}
