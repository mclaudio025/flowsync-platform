import { z } from "zod";

export const StorefrontThemePresetSchema = z.enum([
  "dark_luxury",
  "classic_light",
  "modern_blue",
]);
export type StorefrontThemePreset = z.infer<typeof StorefrontThemePresetSchema>;

export const BookingStatusSchema = z.enum([
  "pending",
  "awaiting_confirmation",
  "confirmed",
  "completed",
  "cancelled",
  "no_show",
]);
export type BookingStatus = z.infer<typeof BookingStatusSchema>;

export const BookingSourceSchema = z.enum([
  "pwa",
  "admin",
  "agent",
  "whatsapp",
]);
export type BookingSource = z.infer<typeof BookingSourceSchema>;

export const PaymentMethodPreferenceSchema = z.enum([
  "pay_on_site",
  "pix_psp",
  "card_psp",
]);
export type PaymentMethodPreference = z.infer<
  typeof PaymentMethodPreferenceSchema
>;

// Services
export const ServiceItemSchema = z.object({
  id: z.string().uuid(),
  organization_id: z.string().uuid(),
  name: z.string().min(2).max(120),
  category: z.string().min(2).max(60),
  description: z.string().max(400).nullable().optional(),
  duration_minutes: z.number().int().min(10).max(480),
  price_cents: z.number().int().nonnegative(),
  currency: z.literal("BRL").default("BRL"),
  requires_deposit: z.boolean().default(false),
  deposit_cents: z.number().int().nonnegative().nullable().optional(),
  active: z.boolean().default(true),
  created_at: z.string().datetime(),
});
export type ServiceItem = z.infer<typeof ServiceItemSchema>;

export const CreateServiceRequestSchema = z.object({
  name: z.string().trim().min(2, "Informe o nome do serviço.").max(120),
  category: z.string().trim().min(2).max(60).default("Corte"),
  description: z.string().trim().max(400).nullable().optional(),
  duration_minutes: z.number().int().min(10).max(480).default(40),
  price_cents: z.number().int().nonnegative(),
  requires_deposit: z.boolean().default(false),
  deposit_cents: z.number().int().nonnegative().nullable().optional(),
});
export type CreateServiceRequest = z.infer<typeof CreateServiceRequestSchema>;

export const UpdateServiceRequestSchema = CreateServiceRequestSchema.partial().extend({
  active: z.boolean().optional(),
});
export type UpdateServiceRequest = z.infer<typeof UpdateServiceRequestSchema>;

// Professionals
export const ProfessionalSchema = z.object({
  id: z.string().uuid(),
  organization_id: z.string().uuid(),
  name: z.string().min(2).max(120),
  specialty: z.string().min(2).max(120),
  avatar_color: z.string().regex(/^#[0-9A-Fa-f]{6}$/).default("#C99746"),
  work_start_hour: z.number().int().min(5).max(22).default(8),
  work_end_hour: z.number().int().min(6).max(23).default(19),
  active: z.boolean().default(true),
  created_at: z.string().datetime(),
});
export type Professional = z.infer<typeof ProfessionalSchema>;

export const CreateProfessionalRequestSchema = z.object({
  name: z.string().trim().min(2, "Informe o nome do profissional.").max(120),
  specialty: z.string().trim().min(2).max(120).default("Barbeiro Especialista"),
  avatar_color: z.string().regex(/^#[0-9A-Fa-f]{6}$/).default("#C99746"),
  work_start_hour: z.number().int().min(5).max(22).default(8),
  work_end_hour: z.number().int().min(6).max(23).default(19),
});
export type CreateProfessionalRequest = z.infer<
  typeof CreateProfessionalRequestSchema
>;

// Customers
export const CustomerSchema = z.object({
  id: z.string().uuid(),
  organization_id: z.string().uuid(),
  full_name: z.string().min(2).max(120),
  phone: z.string().min(8).max(30),
  email: z.string().email().nullable().optional(),
  notes: z.string().max(400).nullable().optional(),
  total_bookings: z.number().int().nonnegative().default(0),
  created_at: z.string().datetime(),
});
export type Customer = z.infer<typeof CustomerSchema>;

export const CreateCustomerRequestSchema = z.object({
  full_name: z.string().trim().min(2, "Informe o nome do cliente.").max(120),
  phone: z.string().trim().min(8, "Informe um WhatsApp/telefone válido.").max(30),
  email: z.string().trim().email().nullable().optional(),
  notes: z.string().trim().max(400).nullable().optional(),
});
export type CreateCustomerRequest = z.infer<typeof CreateCustomerRequestSchema>;

// Availability & Bookings
export const TimeSlotSchema = z.object({
  time: z.string().regex(/^\d{2}:\d{2}$/),
  starts_at: z.string().datetime(),
  ends_at: z.string().datetime(),
  professional_id: z.string().uuid(),
  professional_name: z.string(),
  available: z.boolean(),
});
export type TimeSlot = z.infer<typeof TimeSlotSchema>;

export const BookingRecordSchema = z.object({
  id: z.string().uuid(),
  organization_id: z.string().uuid(),
  service_id: z.string().uuid(),
  service_name: z.string(),
  professional_id: z.string().uuid(),
  professional_name: z.string(),
  customer_id: z.string().uuid(),
  customer_name: z.string(),
  customer_phone: z.string(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  start_time: z.string().regex(/^\d{2}:\d{2}$/),
  end_time: z.string().regex(/^\d{2}:\d{2}$/),
  starts_at: z.string().datetime(),
  ends_at: z.string().datetime(),
  price_cents: z.number().int().nonnegative(),
  status: BookingStatusSchema,
  source: BookingSourceSchema,
  payment_method: PaymentMethodPreferenceSchema,
  notes: z.string().nullable().optional(),
  created_at: z.string().datetime(),
});
export type BookingRecord = z.infer<typeof BookingRecordSchema>;

export const CreateBookingRequestSchema = z.object({
  service_id: z.string().uuid(),
  professional_id: z.string().uuid().optional(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use formato YYYY-MM-DD."),
  start_time: z.string().regex(/^\d{2}:\d{2}$/, "Use formato HH:MM."),
  customer_name: z.string().trim().min(2, "Informe seu nome.").max(120),
  customer_phone: z.string().trim().min(8, "Informe seu WhatsApp.").max(30),
  payment_method: PaymentMethodPreferenceSchema.default("pay_on_site"),
  notes: z.string().trim().max(400).optional(),
});
export type CreateBookingRequest = z.infer<typeof CreateBookingRequestSchema>;
