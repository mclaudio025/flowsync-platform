import { z } from "zod";
import {
  DomainVerificationStatusSchema,
  HexColorSchema,
  MemberRoleSchema,
  MemberStatusSchema,
  OrganizationStatusSchema,
} from "./core.js";

export const SlugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(
    /^[a-z0-9](?:[a-z0-9-]{1,61}[a-z0-9])?$/,
    "Slug deve conter apenas letras minúsculas, números e hífens (3 a 63 caracteres).",
  );

export const DomainNameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(
    /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/,
    "Informe um domínio válido (ex.: salaojoao.com.br).",
  );

// Auth
export const RegisterRequestSchema = z.object({
  email: z.string().trim().email("E-mail inválido.").toLowerCase(),
  password: z.string().min(8, "A senha deve ter pelo menos 8 caracteres.").max(128),
  full_name: z.string().trim().min(2, "Informe seu nome completo.").max(120),
});
export type RegisterRequest = z.infer<typeof RegisterRequestSchema>;

export const LoginRequestSchema = z.object({
  email: z.string().trim().email("E-mail inválido.").toLowerCase(),
  password: z.string().min(1, "Informe sua senha.").max(128),
});
export type LoginRequest = z.infer<typeof LoginRequestSchema>;

export const AuthUserSchema = z.object({
  id: z.string().uuid(),
  email: z.string().email(),
  full_name: z.string(),
  created_at: z.string().datetime(),
});
export type AuthUser = z.infer<typeof AuthUserSchema>;

export const ServiceModeSchema = z.enum(["booking", "quote", "both"]);
export type ServiceMode = z.infer<typeof ServiceModeSchema>;

export const FeaturedTierSchema = z.enum(["free", "indicated", "featured"]);
export type FeaturedTier = z.infer<typeof FeaturedTierSchema>;

export const SafeImageSourceSchema = z
  .string()
  .trim()
  .max(240_000, "Imagem excede o tamanho máximo otimizado (aprox. 180 KB).")
  .refine(
    (val) =>
      /^https?:\/\//i.test(val) ||
      /^data:image\/(webp|jpeg|jpg|png);base64,[A-Za-z0-9+/=]+$/i.test(val),
    "Envie uma imagem válida (WebP, JPEG, PNG) ou URL https.",
  );

// Organizations & Onboarding
export const CreateOrganizationRequestSchema = z.object({
  name: z.string().trim().min(2, "Nome deve ter ao menos 2 caracteres.").max(120),
  slug: SlugSchema,
  business_category: z.string().trim().min(2).max(64).default("HairSalon"),
  timezone: z.string().trim().min(3).max(64).default("America/Fortaleza"),
  template_key: z.string().trim().max(40).optional(),
  auto_seed_starter: z.boolean().optional().default(false),
  city: z.string().trim().max(80).optional(),
  state: z.string().trim().max(40).optional(),
  neighborhood: z.string().trim().max(100).optional(),
  phone: z.string().trim().max(32).optional(),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
  service_mode: ServiceModeSchema.optional(),
});
export type CreateOrganizationRequest = z.infer<
  typeof CreateOrganizationRequestSchema
>;

export const UpdateOrganizationRequestSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  timezone: z.string().trim().min(3).max(64).optional(),
  status: OrganizationStatusSchema.optional(),
});
export type UpdateOrganizationRequest = z.infer<
  typeof UpdateOrganizationRequestSchema
>;

export const BusinessProfileSchema = z.object({
  organization_id: z.string().uuid(),
  legal_name: z.string().nullable().optional(),
  display_name: z.string(),
  description: z.string().nullable().optional(),
  business_category: z.string(),
  email: z.string().email().nullable().optional(),
  phone: z.string().nullable().optional(),
  address_line: z.string().nullable().optional(),
  neighborhood: z.string().nullable().optional(),
  service_neighborhoods: z.array(z.string()).default([]),
  city: z.string().nullable().optional(),
  state: z.string().nullable().optional(),
  latitude: z.number().min(-90).max(90).nullable().optional(),
  longitude: z.number().min(-180).max(180).nullable().optional(),
  hide_exact_address: z.boolean().default(false),
  visit_fee_label: z.string().nullable().optional(),
  available_this_week: z.boolean().default(true),
  isolate_storefront: z.boolean().default(false),
  service_mode: ServiceModeSchema.default("both"),
  featured_tier: FeaturedTierSchema.default("free"),
  indications_count: z.number().int().nonnegative().default(0),
  rating_avg: z.number().min(0).max(5).default(0),
  reviews_count: z.number().int().nonnegative().default(0),
  highlight_quote: z.string().nullable().optional(),
  whatsapp_clicks_count: z.number().int().nonnegative().default(0),
  website_url: z.string().url().nullable().optional(),
  logo_url: z.string().nullable().optional(),
  gallery_photos: z.array(z.string()).default([]),
  photo_rights_confirmed_at: z.string().nullable().optional(),
  public_status: z.boolean(),
});
export type BusinessProfile = z.infer<typeof BusinessProfileSchema>;

export const UpdateBusinessProfileRequestSchema = z.object({
  legal_name: z.string().trim().max(160).nullable().optional(),
  display_name: z.string().trim().min(2).max(120).optional(),
  description: z.string().trim().max(500).nullable().optional(),
  business_category: z.string().trim().min(2).max(64).optional(),
  email: z.string().trim().email().nullable().optional(),
  phone: z.string().trim().max(32).nullable().optional(),
  address_line: z.string().trim().max(200).nullable().optional(),
  neighborhood: z.string().trim().max(100).nullable().optional(),
  service_neighborhoods: z.array(z.string().trim().min(1).max(80)).max(25).optional(),
  city: z.string().trim().max(80).nullable().optional(),
  state: z.string().trim().max(40).nullable().optional(),
  latitude: z.number().min(-90).max(90).nullable().optional(),
  longitude: z.number().min(-180).max(180).nullable().optional(),
  hide_exact_address: z.boolean().optional(),
  visit_fee_label: z.string().trim().max(80).nullable().optional(),
  available_this_week: z.boolean().optional(),
  isolate_storefront: z.boolean().optional(),
  service_mode: ServiceModeSchema.optional(),
  website_url: z.string().trim().url().nullable().optional(),
  logo_url: SafeImageSourceSchema.nullable().optional(),
  gallery_photos: z.array(SafeImageSourceSchema).max(3).optional(),
  photo_rights_confirmed: z.boolean().optional(),
  public_status: z.boolean().optional(),
});
export type UpdateBusinessProfileRequest = z.infer<
  typeof UpdateBusinessProfileRequestSchema
>;

export const ReceiptPaymentMethodSchema = z.enum([
  "pix",
  "dinheiro",
  "cartao_credito",
  "cartao_debito",
  "transferencia",
]);
export type ReceiptPaymentMethod = z.infer<typeof ReceiptPaymentMethodSchema>;

export const REVIEW_PRAISE_TAGS = [
  "Pontual",
  "Preço justo",
  "Caprichoso",
  "Responde rápido",
  "Confiança",
] as const;

export const ServiceReceiptSchema = z.object({
  id: z.string().uuid(),
  organization_id: z.string().uuid(),
  receipt_code: z.string(),
  customer_name: z.string(),
  customer_phone: z.string().nullable().optional(),
  service_description: z.string(),
  amount_cents: z.number().int().nonnegative(),
  payment_method: ReceiptPaymentMethodSchema,
  notes: z.string().nullable().optional(),
  issued_by_name: z.string(),
  issuer_document: z.string().nullable().optional(),
  issued_at: z.string(),
  reviewed_at: z.string().nullable().optional(),
  created_at: z.string(),
});
export type ServiceReceipt = z.infer<typeof ServiceReceiptSchema>;

export const CreateServiceReceiptRequestSchema = z.object({
  customer_name: z
    .string()
    .trim()
    .min(2, "Informe o nome do cliente.")
    .max(120),
  customer_phone: z.string().trim().max(32).nullable().optional(),
  service_description: z
    .string()
    .trim()
    .min(2, "Descreva o serviço realizado.")
    .max(240),
  amount_cents: z.number().int().nonnegative().max(100_000_000),
  payment_method: ReceiptPaymentMethodSchema.default("pix"),
  issuer_document: z.string().trim().max(32).nullable().optional(),
  notes: z.string().trim().max(300).nullable().optional(),
});
export type CreateServiceReceiptRequest = z.infer<
  typeof CreateServiceReceiptRequestSchema
>;

export const BusinessIndicationSchema = z.object({
  id: z.string().uuid(),
  organization_id: z.string().uuid(),
  author_name: z.string(),
  author_neighborhood: z.string().nullable().optional(),
  rating: z.number().int().min(1).max(5),
  comment: z.string().nullable().optional(),
  tags: z.array(z.string()).default([]),
  verified_service: z.boolean().default(false),
  receipt_id: z.string().uuid().nullable().optional(),
  owner_reply: z.string().nullable().optional(),
  owner_replied_at: z.string().nullable().optional(),
  created_at: z.string(),
});
export type BusinessIndication = z.infer<typeof BusinessIndicationSchema>;

export const IndicationsSummarySchema = z.object({
  total: z.number().int().nonnegative(),
  verified_count: z.number().int().nonnegative(),
  rating_avg: z.number().min(0).max(5),
  breakdown: z.object({
    "5": z.number().int().nonnegative(),
    "4": z.number().int().nonnegative(),
    "3": z.number().int().nonnegative(),
    "2": z.number().int().nonnegative(),
    "1": z.number().int().nonnegative(),
  }),
  top_tags: z.array(
    z.object({
      tag: z.string(),
      count: z.number().int().nonnegative(),
    }),
  ),
});
export type IndicationsSummary = z.infer<typeof IndicationsSummarySchema>;

export const CreateBusinessIndicationRequestSchema = z.object({
  author_name: z
    .string()
    .trim()
    .min(2, "Informe seu nome (mínimo 2 caracteres).")
    .max(80),
  author_phone: z
    .string()
    .trim()
    .refine(
      (val) => {
        const digits = val.replace(/\D/g, "");
        return digits.length >= 10 && digits.length <= 13;
      },
      "Informe seu WhatsApp com DDD (usado apenas para antifraude, 1 indicação por número).",
    ),
  author_neighborhood: z.string().trim().max(80).nullable().optional(),
  rating: z.number().int().min(1).max(5).default(5),
  comment: z.string().trim().max(240).nullable().optional(),
  tags: z.array(z.string().trim().min(2).max(40)).max(5).optional().default([]),
  receipt_code: z.string().trim().max(32).nullable().optional(),
});
export type CreateBusinessIndicationRequest = z.infer<
  typeof CreateBusinessIndicationRequestSchema
>;

export const ReplyIndicationRequestSchema = z.object({
  owner_reply: z
    .string()
    .trim()
    .min(2, "Escreva uma resposta de pelo menos 2 caracteres.")
    .max(300),
});
export type ReplyIndicationRequest = z.infer<typeof ReplyIndicationRequestSchema>;

export const ReportReasonSchema = z.enum([
  "fake_review",
  "scam",
  "wrong_info",
  "offensive",
  "other",
]);
export type ReportReason = z.infer<typeof ReportReasonSchema>;

export const CreateBusinessReportRequestSchema = z.object({
  reason: ReportReasonSchema,
  details: z.string().trim().max(500).nullable().optional(),
  reporter_contact: z.string().trim().max(120).nullable().optional(),
});
export type CreateBusinessReportRequest = z.infer<
  typeof CreateBusinessReportRequestSchema
>;

export const OrganizationSettingsSchema = z.object({
  organization_id: z.string().uuid(),
  brand_primary: HexColorSchema,
  brand_secondary: HexColorSchema,
  custom_domain: z.string().nullable().optional(),
  pwa_enabled: z.boolean(),
  settings: z.record(z.unknown()).default({}),
});
export type OrganizationSettings = z.infer<typeof OrganizationSettingsSchema>;

export const UpdateOrganizationSettingsRequestSchema = z.object({
  brand_primary: HexColorSchema.optional(),
  brand_secondary: HexColorSchema.optional(),
  pwa_enabled: z.boolean().optional(),
  settings: z.record(z.unknown()).optional(),
});
export type UpdateOrganizationSettingsRequest = z.infer<
  typeof UpdateOrganizationSettingsRequestSchema
>;

export const OrganizationDetailSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  slug: z.string(),
  status: OrganizationStatusSchema,
  timezone: z.string(),
  role: MemberRoleSchema,
  profile: BusinessProfileSchema,
  settings: OrganizationSettingsSchema,
  created_at: z.string().datetime(),
  updated_at: z.string().datetime(),
});
export type OrganizationDetail = z.infer<typeof OrganizationDetailSchema>;

// Members & RBAC
export const OrganizationMemberSchema = z.object({
  organization_id: z.string().uuid(),
  user_id: z.string().uuid(),
  email: z.string().email(),
  full_name: z.string(),
  role: MemberRoleSchema,
  status: MemberStatusSchema,
  created_at: z.string().datetime(),
});
export type OrganizationMember = z.infer<typeof OrganizationMemberSchema>;

export const InviteMemberRequestSchema = z.object({
  email: z.string().trim().email("E-mail inválido.").toLowerCase(),
  full_name: z.string().trim().min(2).max(120).optional(),
  role: MemberRoleSchema.default("member"),
});
export type InviteMemberRequest = z.infer<typeof InviteMemberRequestSchema>;

export const UpdateMemberRequestSchema = z.object({
  role: MemberRoleSchema.optional(),
  status: MemberStatusSchema.optional(),
});
export type UpdateMemberRequest = z.infer<typeof UpdateMemberRequestSchema>;

// Domains
export const OrganizationDomainSchema = z.object({
  id: z.string().uuid(),
  organization_id: z.string().uuid(),
  domain: z.string(),
  is_primary: z.boolean(),
  verification_status: DomainVerificationStatusSchema,
  verification_token: z.string(),
  verified_at: z.string().datetime().nullable(),
  created_at: z.string().datetime(),
});
export type OrganizationDomain = z.infer<typeof OrganizationDomainSchema>;

export const AddDomainRequestSchema = z.object({
  domain: DomainNameSchema,
  is_primary: z.boolean().default(false),
});
export type AddDomainRequest = z.infer<typeof AddDomainRequestSchema>;

// Audit Logs
export const AuditLogEntrySchema = z.object({
  id: z.string().uuid(),
  organization_id: z.string().uuid(),
  actor_type: z.enum(["user", "agent", "system"]),
  actor_id: z.string().nullable(),
  action: z.string(),
  resource_type: z.string(),
  resource_id: z.string().nullable(),
  metadata: z.record(z.unknown()),
  created_at: z.string().datetime(),
});
export type AuditLogEntry = z.infer<typeof AuditLogEntrySchema>;

// Public Resolved Storefront
export const PublicStorefrontPayloadSchema = z.object({
  organization_id: z.string().uuid(),
  slug: z.string(),
  display_name: z.string(),
  description: z.string().nullable().optional(),
  business_category: z.string(),
  phone: z.string().nullable().optional(),
  address_line: z.string().nullable().optional(),
  neighborhood: z.string().nullable().optional(),
  service_neighborhoods: z.array(z.string()).optional().default([]),
  city: z.string().nullable().optional(),
  state: z.string().nullable().optional(),
  latitude: z.number().nullable().optional(),
  longitude: z.number().nullable().optional(),
  hide_exact_address: z.boolean().optional().default(false),
  visit_fee_label: z.string().nullable().optional(),
  available_this_week: z.boolean().optional().default(true),
  isolate_storefront: z.boolean().optional().default(false),
  service_mode: ServiceModeSchema.optional().default("both"),
  featured_tier: FeaturedTierSchema.optional().default("free"),
  indications_count: z.number().int().nonnegative().optional().default(0),
  rating_avg: z.number().min(0).max(5).optional().default(0),
  reviews_count: z.number().int().nonnegative().optional().default(0),
  highlight_quote: z.string().nullable().optional(),
  whatsapp_clicks_count: z.number().int().nonnegative().optional().default(0),
  website_url: z.string().nullable().optional(),
  logo_url: z.string().nullable().optional(),
  gallery_photos: z.array(z.string()).optional().default([]),
  timezone: z.string(),
  brand_primary: HexColorSchema,
  brand_secondary: HexColorSchema,
  theme_preset: z
    .enum(["dark_luxury", "classic_light", "modern_blue"])
    .default("dark_luxury"),
  pwa_enabled: z.boolean(),
  public_status: z.literal(true),
});
export type PublicStorefrontPayload = z.infer<
  typeof PublicStorefrontPayloadSchema
>;
