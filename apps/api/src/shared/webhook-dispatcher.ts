import crypto from "node:crypto";
import type { BookingRecord, PublicStorefrontPayload } from "@flowsync/shared-types";

export interface BookingWebhookPayload {
  event: "booking.created" | "booking.cancelled";
  timestamp: string;
  organization: {
    id: string;
    slug?: string;
    display_name?: string;
    phone?: string | null;
  };
  booking: {
    id: string;
    date: string;
    start_time: string;
    end_time: string;
    status: string;
    source: string;
    notes: string | null;
  };
  service: {
    id: string;
    name: string;
    price_cents: number;
    price_brl: string;
  };
  professional: {
    id: string;
    name: string;
  };
  customer: {
    id: string;
    name: string;
    phone: string;
  };
  messages: {
    for_customer: string;
    for_business: string;
  };
}

function formatDateBr(isoDate: string): string {
  const [y, m, d] = isoDate.split("-");
  if (!y || !m || !d) return isoDate;
  return `${d}/${m}/${y}`;
}

function formatBrl(cents: number): string {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(cents / 100);
}

/**
 * Fire-and-forget webhook dispatcher for n8n + Uazapi WhatsApp notifications.
 * Never throws or blocks the booking HTTP response.
 */
export function dispatchBookingWebhook(input: {
  event: "booking.created" | "booking.cancelled";
  organizationId: string;
  storefront?: PublicStorefrontPayload;
  booking: BookingRecord;
}): void {
  const webhookUrl = process.env.BOOKING_WEBHOOK_URL?.trim();
  if (!webhookUrl || !/^https?:\/\//i.test(webhookUrl)) {
    return;
  }

  const businessName =
    input.storefront?.display_name ?? "seu estabelecimento FlowSyncApps";
  const dateBr = formatDateBr(input.booking.date);
  const priceBrl = formatBrl(input.booking.price_cents);

  const forCustomer =
    input.event === "booking.created"
      ? `Olá ${input.booking.customer_name}! Seu agendamento em ${businessName} está confirmado para ${dateBr} às ${input.booking.start_time} (${input.booking.service_name} — ${priceBrl}).`
      : `Olá ${input.booking.customer_name}, seu agendamento em ${businessName} do dia ${dateBr} às ${input.booking.start_time} foi cancelado.`;

  const forBusiness =
    input.event === "booking.created"
      ? `Novo agendamento em ${businessName}! Cliente: ${input.booking.customer_name} (${input.booking.customer_phone}) • ${input.booking.service_name} (${priceBrl}) • ${dateBr} às ${input.booking.start_time} com ${input.booking.professional_name}.`
      : `Agendamento cancelado em ${businessName}: ${input.booking.customer_name} • ${input.booking.service_name} • ${dateBr} às ${input.booking.start_time}.`;

  const payload: BookingWebhookPayload = {
    event: input.event,
    timestamp: new Date().toISOString(),
    organization: {
      id: input.organizationId,
      slug: input.storefront?.slug,
      display_name: input.storefront?.display_name,
      phone: input.storefront?.phone ?? null,
    },
    booking: {
      id: input.booking.id,
      date: input.booking.date,
      start_time: input.booking.start_time,
      end_time: input.booking.end_time,
      status: input.booking.status,
      source: input.booking.source,
      notes: input.booking.notes ?? null,
    },
    service: {
      id: input.booking.service_id,
      name: input.booking.service_name,
      price_cents: input.booking.price_cents,
      price_brl: priceBrl,
    },
    professional: {
      id: input.booking.professional_id,
      name: input.booking.professional_name,
    },
    customer: {
      id: input.booking.customer_id,
      name: input.booking.customer_name,
      phone: input.booking.customer_phone,
    },
    messages: {
      for_customer: forCustomer,
      for_business: forBusiness,
    },
  };

  const body = JSON.stringify(payload);
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    "X-FlowSync-Event": input.event,
  };

  const secret = process.env.BOOKING_WEBHOOK_SECRET?.trim();
  if (secret) {
    headers["X-FlowSync-Webhook-Secret"] = secret;
    headers["X-FlowSync-Signature"] = crypto
      .createHmac("sha256", secret)
      .update(body)
      .digest("hex");
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);

  void fetch(webhookUrl, {
    method: "POST",
    headers,
    body,
    signal: controller.signal,
  })
    .catch(() => {
      // Non-blocking: webhook failure must never fail a confirmed booking
    })
    .finally(() => {
      clearTimeout(timeout);
    });
}
