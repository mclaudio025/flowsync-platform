import { z } from "zod";

export const API_VERSION = "v1" as const;

export const ErrorCodeSchema = z.enum([
  "UNAUTHORIZED",
  "FORBIDDEN",
  "INVALID_SCOPE",
  "RESOURCE_NOT_FOUND",
  "SLOT_UNAVAILABLE",
  "VALIDATION_ERROR",
  "IDEMPOTENCY_CONFLICT",
  "RATE_LIMITED",
  "OPERATION_REQUIRES_CONFIRMATION",
  "INTERNAL_ERROR",
]);

export type ErrorCode = z.infer<typeof ErrorCodeSchema>;

export const ResponseMetaSchema = z.object({
  request_id: z.string().min(1),
  api_version: z.literal(API_VERSION).default(API_VERSION),
});

export type ResponseMeta = z.infer<typeof ResponseMetaSchema>;

export function createSuccessEnvelope<T>(data: T, requestId: string) {
  return {
    success: true as const,
    data,
    meta: {
      request_id: requestId,
      api_version: API_VERSION,
    },
  };
}

export function createErrorEnvelope(
  code: ErrorCode,
  message: string,
  requestId: string,
  details?: unknown,
) {
  return {
    success: false as const,
    error: {
      code,
      message,
      ...(details !== undefined ? { details } : {}),
    },
    meta: {
      request_id: requestId,
      api_version: API_VERSION,
    },
  };
}

export const OrganizationStatusSchema = z.enum([
  "active",
  "suspended",
  "cancelled",
]);
export type OrganizationStatus = z.infer<typeof OrganizationStatusSchema>;

export const MemberRoleSchema = z.enum(["owner", "admin", "manager", "member"]);
export type MemberRole = z.infer<typeof MemberRoleSchema>;

export const MemberStatusSchema = z.enum(["active", "invited", "disabled"]);
export type MemberStatus = z.infer<typeof MemberStatusSchema>;

export const DomainVerificationStatusSchema = z.enum([
  "pending",
  "verified",
  "failed",
  "disabled",
]);
export type DomainVerificationStatus = z.infer<
  typeof DomainVerificationStatusSchema
>;

export const HexColorSchema = z
  .string()
  .regex(/^#[0-9A-Fa-f]{6}$/, "Color must be a 6-digit hex code (e.g. #3157D5)");

export const WhiteLabelBrandSchema = z.object({
  displayName: z.string().min(2).max(120),
  shortName: z.string().min(2).max(32),
  description: z.string().max(500).optional(),
  category: z.string().min(2).max(64),
  brandPrimary: HexColorSchema.default("#3157D5"),
  brandSecondary: HexColorSchema.default("#15A6A0"),
  logoUrl: z.string().url().optional(),
  faviconUrl: z.string().url().optional(),
  pwaEnabled: z.boolean().default(true),
  timezone: z.string().default("America/Fortaleza"),
  phone: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  address: z.string().optional(),
});

export type WhiteLabelBrand = z.infer<typeof WhiteLabelBrandSchema>;

export const AgentScopeSchema = z.enum([
  "business:read",
  "catalog:read",
  "availability:read",
  "bookings:read",
  "bookings:write",
  "orders:read",
  "orders:write",
  "operations:read",
]);
export type AgentScope = z.infer<typeof AgentScopeSchema>;

export const AgentOperationStatusSchema = z.enum([
  "pending",
  "validated",
  "awaiting_confirmation",
  "processing",
  "succeeded",
  "rejected",
  "cancelled",
  "failed",
  "expired",
]);
export type AgentOperationStatus = z.infer<typeof AgentOperationStatusSchema>;

export const PublicServiceSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1),
  description: z.string().optional(),
  durationMinutes: z.number().int().positive(),
  priceCents: z.number().int().nonnegative(),
  currency: z.literal("BRL").default("BRL"),
  requiresDeposit: z.boolean().default(false),
  depositCents: z.number().int().nonnegative().optional(),
});
export type PublicService = z.infer<typeof PublicServiceSchema>;

export const AvailabilitySlotSchema = z.object({
  startsAt: z.string().datetime(),
  endsAt: z.string().datetime(),
  professionalName: z.string().min(1),
  available: z.boolean(),
});
export type AvailabilitySlot = z.infer<typeof AvailabilitySlotSchema>;

export const AgentBookingRequestSchema = z.object({
  service_id: z.string().uuid(),
  starts_at: z.string().datetime(),
  customer_name: z.string().min(2).max(120),
  customer_phone: z.string().min(8).max(30),
  notes: z.string().max(500).optional(),
});
export type AgentBookingRequest = z.infer<typeof AgentBookingRequestSchema>;

export const PaymentHandoffSchema = z.object({
  required: z.boolean(),
  amount_cents: z.number().int().nonnegative(),
  currency: z.literal("BRL"),
  checkout_url: z.string().url().optional(),
  pix_copy_paste: z.string().optional(),
  expires_at: z.string().datetime().optional(),
  human_approval_required: z.literal(true),
});
export type PaymentHandoff = z.infer<typeof PaymentHandoffSchema>;

export const DiscoveryManifestSchema = z.object({
  schema_version: z.literal("1.0"),
  platform: z.literal("flowsync"),
  organization: z.object({
    slug: z.string().min(1),
    display_name: z.string().min(1),
    category: z.string().min(1),
    timezone: z.string().min(1),
    booking_url: z.string().url(),
  }),
  endpoints: z.object({
    api_base_url: z.string().url(),
    openapi_url: z.string().url(),
    mcp_endpoint: z.string().url(),
    llms_txt_url: z.string().url(),
  }),
  capabilities: z.array(z.string()),
  authentication: z.object({
    agent_methods: z.array(z.enum(["bearer_api_key", "oauth2"])),
    human_approval_for_payments: z.literal(true),
  }),
});
export type DiscoveryManifest = z.infer<typeof DiscoveryManifestSchema>;

/**
 * Decoupled messaging interface so FlowSync can use uazapi initially
 * and support the official WhatsApp Business Cloud API without touching Business Core.
 */
export interface MessagingSendInput {
  organizationId: string;
  toPhoneE164: string;
  templateKey: string;
  bodyText: string;
  correlationId?: string;
}

export interface MessagingSendResult {
  provider: "uazapi" | "whatsapp_cloud" | "console";
  externalMessageId: string;
  acceptedAt: string;
}

export interface MessagingProvider {
  readonly providerName: "uazapi" | "whatsapp_cloud" | "console";
  sendMessage(input: MessagingSendInput): Promise<MessagingSendResult>;
}
