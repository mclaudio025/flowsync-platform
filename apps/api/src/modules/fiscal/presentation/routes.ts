import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import {
  IssueInvoiceRequestSchema,
  UpdateFiscalProfileRequestSchema,
  createErrorEnvelope,
  createSuccessEnvelope,
  type MemberRole,
} from "@flowsync/shared-types";
import { hasRequiredRole } from "@flowsync/tenant-context";
import type { BusinessRepository } from "../../business/domain/repository.js";
import { PlatformError } from "../../platform/domain/errors.js";
import type { PlatformRepository } from "../../platform/domain/repository.js";
import type { AuthService } from "../../platform/infrastructure/auth-service.js";
import type { FiscalRepository } from "../domain/repository.js";

export interface FiscalRoutesOptions {
  fiscalRepo: FiscalRepository;
  businessRepo: BusinessRepository;
  platformRepo: PlatformRepository;
  authService: AuthService;
}

export async function registerFiscalRoutes(
  app: FastifyInstance,
  options: FiscalRoutesOptions,
): Promise<void> {
  const { fiscalRepo, businessRepo, platformRepo, authService } = options;

  function requireOrgRole(allowedRoles: readonly MemberRole[]) {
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
      if (!membership || !hasRequiredRole(membership.role, allowedRoles)) {
        return reply
          .status(403)
          .send(
            createErrorEnvelope(
              "FORBIDDEN",
              "Acesso negado ao módulo fiscal desta organização.",
              req.id,
            ),
          );
      }

      req.userSession = session;
      req.orgMembership = { organizationId: orgId, role: membership.role };
    };
  }

  app.get<{ Params: { id: string } }>(
    "/api/v1/organizations/:id/fiscal/profile",
    { preHandler: requireOrgRole(["owner", "admin", "manager"]) },
    async (req) => {
      const profile = await fiscalRepo.getOrCreateProfile(req.params.id);
      return createSuccessEnvelope({ profile }, req.id);
    },
  );

  app.patch<{ Params: { id: string } }>(
    "/api/v1/organizations/:id/fiscal/profile",
    { preHandler: requireOrgRole(["owner", "admin"]) },
    async (req) => {
      const parsed = UpdateFiscalProfileRequestSchema.safeParse(req.body);
      if (!parsed.success) {
        throw new PlatformError(
          422,
          "VALIDATION_ERROR",
          "Dados fiscais inválidos.",
          parsed.error.flatten(),
        );
      }

      const profile = await fiscalRepo.updateProfile(
        req.params.id,
        parsed.data,
      );

      await platformRepo.appendAuditLog({
        organization_id: req.params.id,
        actor_type: "user",
        actor_id: req.userSession!.userId,
        action: "fiscal_profile.updated",
        resource_type: "organization_fiscal_profile",
        resource_id: req.params.id,
        metadata: {
          tax_regime: profile.tax_regime,
          reduction_category: profile.reduction_category,
          default_nbs_code: profile.default_nbs_code,
          provider: profile.provider,
        },
      });

      return createSuccessEnvelope({ profile }, req.id);
    },
  );

  app.get<{ Params: { id: string } }>(
    "/api/v1/organizations/:id/fiscal/invoices",
    { preHandler: requireOrgRole(["owner", "admin", "manager"]) },
    async (req) => {
      const invoices = await fiscalRepo.listInvoices(req.params.id);
      return createSuccessEnvelope({ invoices }, req.id);
    },
  );

  app.post<{ Params: { id: string } }>(
    "/api/v1/organizations/:id/fiscal/invoices",
    { preHandler: requireOrgRole(["owner", "admin", "manager"]) },
    async (req, reply) => {
      const parsed = IssueInvoiceRequestSchema.safeParse(req.body);
      if (!parsed.success) {
        throw new PlatformError(
          422,
          "VALIDATION_ERROR",
          "Dados inválidos para emissão de NFS-e.",
          parsed.error.flatten(),
        );
      }

      let customerName = parsed.data.customer_name;
      let serviceDescription = parsed.data.service_description;
      let amountCents = parsed.data.amount_cents;

      if (parsed.data.booking_id) {
        const allBookings = await businessRepo.listBookings(req.params.id);
        const booking = allBookings.find(
          (b) => b.id === parsed.data.booking_id,
        );
        if (!booking) {
          throw new PlatformError(
            404,
            "RESOURCE_NOT_FOUND",
            "Agendamento não encontrado para emissão fiscal.",
          );
        }
        customerName = customerName ?? booking.customer_name;
        serviceDescription =
          serviceDescription ??
          `${booking.service_name} (${booking.date} ${booking.start_time})`;
        amountCents = amountCents ?? booking.price_cents;
      }

      if (!customerName || !serviceDescription || !amountCents) {
        throw new PlatformError(
          422,
          "VALIDATION_ERROR",
          "Informe booking_id ou os campos customer_name, service_description e amount_cents.",
        );
      }

      const { invoice, idempotentReplay } = await fiscalRepo.issueInvoice({
        organizationId: req.params.id,
        bookingId: parsed.data.booking_id ?? null,
        customerName,
        customerDocument: parsed.data.customer_document ?? null,
        serviceDescription,
        nbsCode: parsed.data.nbs_code,
        amountCents,
      });

      if (!idempotentReplay) {
        await platformRepo.appendAuditLog({
          organization_id: req.params.id,
          actor_type: "user",
          actor_id: req.userSession!.userId,
          action: "fiscal_invoice.issued",
          resource_type: "fiscal_invoice",
          resource_id: invoice.id,
          metadata: {
            nfse_number: invoice.nfse_number,
            nbs_code: invoice.nbs_code,
            amount_cents: invoice.amount_cents,
            booking_id: invoice.booking_id,
          },
        });
      }

      return reply
        .status(idempotentReplay ? 200 : 201)
        .send(
          createSuccessEnvelope(
            { invoice, idempotent_replay: idempotentReplay },
            req.id,
          ),
        );
    },
  );

  app.post<{ Params: { id: string; invoiceId: string } }>(
    "/api/v1/organizations/:id/fiscal/invoices/:invoiceId/cancel",
    { preHandler: requireOrgRole(["owner", "admin"]) },
    async (req) => {
      const invoice = await fiscalRepo.cancelInvoice(
        req.params.id,
        req.params.invoiceId,
      );
      await platformRepo.appendAuditLog({
        organization_id: req.params.id,
        actor_type: "user",
        actor_id: req.userSession!.userId,
        action: "fiscal_invoice.cancelled",
        resource_type: "fiscal_invoice",
        resource_id: invoice.id,
        metadata: { nfse_number: invoice.nfse_number },
      });
      return createSuccessEnvelope({ invoice }, req.id);
    },
  );
}
