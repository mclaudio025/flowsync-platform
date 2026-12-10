import { z } from "zod";

export const TaxRegimeSchema = z.enum([
  "mei",
  "simples_nacional",
  "simples_hibrido",
  "lucro_presumido",
  "pf_cnpj_tecnico",
]);
export type TaxRegime = z.infer<typeof TaxRegimeSchema>;

export const FiscalReductionCategorySchema = z.enum([
  "none",
  "health_60",
  "regulated_profession_30",
]);
export type FiscalReductionCategory = z.infer<
  typeof FiscalReductionCategorySchema
>;

export const FiscalProviderNameSchema = z.enum([
  "sandbox_nacional",
  "nuvem_fiscal",
  "focus_nfe",
  "adn_nacional",
]);
export type FiscalProviderName = z.infer<typeof FiscalProviderNameSchema>;

export const FiscalInvoiceStatusSchema = z.enum([
  "draft",
  "queued",
  "authorized",
  "rejected",
  "cancelled",
]);
export type FiscalInvoiceStatus = z.infer<typeof FiscalInvoiceStatusSchema>;

export const OrganizationFiscalProfileSchema = z.object({
  organization_id: z.string().uuid(),
  tax_regime: TaxRegimeSchema,
  cnpj_or_technical_cnpj: z.string().nullable(),
  municipal_registration: z.string().nullable(),
  city_ibge_code: z.string().nullable(),
  default_cnae: z.string().nullable(),
  default_nbs_code: z.string().nullable(),
  reduction_category: FiscalReductionCategorySchema,
  provider: FiscalProviderNameSchema,
  auto_issue_on_complete: z.boolean(),
  certificate_configured: z.boolean(),
  updated_at: z.string().datetime(),
});
export type OrganizationFiscalProfile = z.infer<
  typeof OrganizationFiscalProfileSchema
>;

export const UpdateFiscalProfileRequestSchema = z.object({
  tax_regime: TaxRegimeSchema.optional(),
  cnpj_or_technical_cnpj: z.string().trim().max(24).nullable().optional(),
  municipal_registration: z.string().trim().max(40).nullable().optional(),
  city_ibge_code: z.string().trim().max(10).nullable().optional(),
  default_cnae: z.string().trim().max(16).nullable().optional(),
  default_nbs_code: z.string().trim().max(16).nullable().optional(),
  reduction_category: FiscalReductionCategorySchema.optional(),
  provider: FiscalProviderNameSchema.optional(),
  auto_issue_on_complete: z.boolean().optional(),
  certificate_configured: z.boolean().optional(),
});
export type UpdateFiscalProfileRequest = z.infer<
  typeof UpdateFiscalProfileRequestSchema
>;

export const IbsCbsSummarySchema = z.object({
  tax_regime: TaxRegimeSchema,
  reduction_percent: z.number().min(0).max(100),
  cbs_rate_percent: z.number().min(0).max(100),
  ibs_rate_percent: z.number().min(0).max(100),
  estimated_cbs_cents: z.number().int().nonnegative(),
  estimated_ibs_cents: z.number().int().nonnegative(),
  note: z.string(),
});
export type IbsCbsSummary = z.infer<typeof IbsCbsSummarySchema>;

export const FiscalInvoiceSchema = z.object({
  id: z.string().uuid(),
  organization_id: z.string().uuid(),
  booking_id: z.string().uuid().nullable(),
  provider: FiscalProviderNameSchema,
  status: FiscalInvoiceStatusSchema,
  nfse_number: z.string().nullable(),
  access_key: z.string().nullable(),
  nbs_code: z.string(),
  service_description: z.string(),
  customer_name: z.string(),
  customer_document: z.string().nullable(),
  amount_cents: z.number().int().nonnegative(),
  currency: z.literal("BRL").default("BRL"),
  ibs_cbs_summary: IbsCbsSummarySchema,
  pdf_url: z.string().nullable(),
  xml_url: z.string().nullable(),
  error_message: z.string().nullable(),
  issued_at: z.string().datetime().nullable(),
  created_at: z.string().datetime(),
});
export type FiscalInvoice = z.infer<typeof FiscalInvoiceSchema>;

export const IssueInvoiceRequestSchema = z.object({
  booking_id: z.string().uuid().optional(),
  customer_name: z.string().trim().min(2).max(120).optional(),
  customer_document: z.string().trim().max(24).nullable().optional(),
  service_description: z.string().trim().min(2).max(240).optional(),
  nbs_code: z.string().trim().min(4).max(16).optional(),
  amount_cents: z.number().int().positive().optional(),
});
export type IssueInvoiceRequest = z.infer<typeof IssueInvoiceRequestSchema>;
