"use client";

import { useMemo, useState } from "react";
import type {
  BookingRecord,
  PaymentHandoff,
  PaymentMethodPreference,
  Professional,
  ServiceItem,
} from "@flowsync/shared-types";
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  Edit3,
  MapPin,
  MessageCircle,
  Moon,
  Sun,
  Sunset,
  User,
  Video,
} from "lucide-react";

export type WizardStep = 1 | 2 | 3 | 4;

export interface StorefrontPalette {
  isDark: boolean;
  canvas: string;
  surface: string;
  surfaceAlt: string;
  border: string;
  ink: string;
  inkMuted: string;
  inkSoft: string;
  accent: string;
  accentText: string;
  accentSoft: string;
  accentBorder: string;
  headerBg: string;
  navBg: string;
}

export interface ConfirmedBookingReceipt {
  booking: BookingRecord;
  payment_handoff?: PaymentHandoff;
}

interface BookingWizardProps {
  displayName: string;
  address: string;
  businessPhone?: string;
  isPetStore: boolean;
  isLiberalPro: boolean;
  palette: StorefrontPalette;
  galleryPhotos?: string[];
  professionals: Professional[];
  services: ServiceItem[];
  categories: string[];
  availableModes: Array<"presencial" | "online" | "domicilio">;
  upcomingDays: Array<{ iso: string; weekday: string; day: string; month: string }>;
  uniqueTimeSlots: Array<{ time: string; available: boolean }>;
  loadingSlots: boolean;

  step: WizardStep;
  onChangeStep: (next: WizardStep) => void;

  selectedProId: string;
  onSelectProId: (id: string) => void;
  selectedServiceId: string;
  onSelectServiceId: (id: string) => void;
  selectedDate: string;
  onSelectDate: (iso: string) => void;
  selectedTime: string;
  onSelectTime: (time: string) => void;
  attendanceMode: "presencial" | "online" | "domicilio";
  onSelectAttendanceMode: (mode: "presencial" | "online" | "domicilio") => void;
  paymentMethod: PaymentMethodPreference;
  onSelectPaymentMethod: (method: PaymentMethodPreference) => void;

  customerName: string;
  onChangeCustomerName: (v: string) => void;
  customerPhone: string;
  onChangeCustomerPhone: (v: string) => void;
  petName: string;
  onChangePetName: (v: string) => void;
  petDetails: string;
  onChangePetDetails: (v: string) => void;
  petAlerts: string;
  onChangePetAlerts: (v: string) => void;

  submitting: boolean;
  bookingError: string | null;
  confirmedReceipt: ConfirmedBookingReceipt | null;
  onSubmitBooking: (e: React.FormEvent) => void;
  onResetConfirmed: () => void;
  onGoToMyBookings: () => void;
}

function formatBrl(cents: number): string {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(cents / 100);
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/);
  return `${parts[0]?.[0] ?? ""}${parts[1]?.[0] ?? ""}`.toUpperCase() || "FS";
}

function getContrastText(hex: string): string {
  const clean = hex.replace("#", "").trim();
  if (clean.length !== 6) return "#FFFFFF";
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  if ([r, g, b].some((n) => Number.isNaN(n))) return "#FFFFFF";
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.62 ? "#161614" : "#FFFFFF";
}

function formatDateLongPtBr(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  if (!y || !m || !d) return iso;
  const dt = new Date(y, m - 1, d);
  const raw = dt.toLocaleDateString("pt-BR", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
  return raw.charAt(0).toUpperCase() + raw.slice(1);
}

function formatWhatsAppDigits(phone?: string): string {
  const digits = (phone ?? "").replace(/\D/g, "");
  if (!digits) return "";
  return digits.startsWith("55") ? digits : `55${digits}`;
}

export function BookingWizard(props: BookingWizardProps) {
  const { palette, step } = props;
  const [serviceCatFilter, setServiceCatFilter] = useState<string>("Todos");
  const [editingCustomer, setEditingCustomer] = useState(false);
  const [pixCopied, setPixCopied] = useState(false);

  const selectedPro = useMemo(
    () => props.professionals.find((p) => p.id === props.selectedProId) ?? null,
    [props.professionals, props.selectedProId],
  );

  const selectedService = useMemo(
    () =>
      props.services.find((s) => s.id === props.selectedServiceId) ??
      props.services[0] ??
      null,
    [props.services, props.selectedServiceId],
  );

  const visibleServices = useMemo(() => {
    if (serviceCatFilter === "Todos") return props.services;
    return props.services.filter((s) => s.category === serviceCatFilter);
  }, [props.services, serviceCatFilter]);

  // Split slots into Manhã (<12:00), Tarde (12:00-17:59), Noite (>=18:00)
  const groupedSlots = useMemo(() => {
    const morning: Array<{ time: string; available: boolean }> = [];
    const afternoon: Array<{ time: string; available: boolean }> = [];
    const evening: Array<{ time: string; available: boolean }> = [];
    for (const slot of props.uniqueTimeSlots) {
      const hour = Number(slot.time.split(":")[0] ?? "0");
      if (hour < 12) morning.push(slot);
      else if (hour < 18) afternoon.push(slot);
      else evening.push(slot);
    }
    return { morning, afternoon, evening };
  }, [props.uniqueTimeSlots]);

  const hasSavedIdentity =
    props.customerName.trim().length >= 2 &&
    props.customerPhone.replace(/\D/g, "").length >= 8;

  const showIdentityFields = !hasSavedIdentity || editingCustomer;

  // SUCCESS SCREEN — Visual Confirmed Ticket + WhatsApp Handoff
  if (props.confirmedReceipt) {
    const { booking, payment_handoff } = props.confirmedReceipt;
    const firstName = booking.customer_name.split(/\s+/)[0] || booking.customer_name;
    const businessDigits = formatWhatsAppDigits(props.businessPhone);
    const waText = [
      `Olá, ${props.displayName}. Acabei de confirmar meu agendamento pelo app:`,
      `• Cliente: ${booking.customer_name}`,
      `• Serviço: ${booking.service_name} (${formatBrl(booking.price_cents)})`,
      `• Profissional: ${booking.professional_name}`,
      `• Data e horário: ${formatDateLongPtBr(booking.date)} às ${booking.start_time}`,
    ].join("\n");
    const waHref = businessDigits
      ? `https://wa.me/${businessDigits}?text=${encodeURIComponent(waText)}`
      : null;

    return (
      <section className="fs-wiz-panel" style={{ display: "grid", gap: "20px", maxWidth: "560px", margin: "0 auto" }}>
        <div style={{ textAlign: "center", paddingTop: "8px" }}>
          <div
            style={{
              width: "52px",
              height: "52px",
              borderRadius: "999px",
              backgroundColor: "rgba(21, 127, 86, 0.14)",
              border: "1px solid rgba(21, 127, 86, 0.3)",
              color: "#157F56",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              marginBottom: "12px",
            }}
          >
            <CheckCircle2 size={26} strokeWidth={1.85} />
          </div>
          <h2
            style={{
              margin: "0 0 6px",
              fontFamily: "var(--fs-font-display)",
              fontSize: "26px",
              fontWeight: 600,
              letterSpacing: "-0.025em",
            }}
          >
            Tudo certo, {firstName}
          </h2>
          <p style={{ margin: 0, fontSize: "14px", color: palette.inkMuted }}>
            {booking.status === "awaiting_confirmation"
              ? "Pré-reserva criada — conclua o sinal via Pix para confirmar"
              : "Seu horário está reservado"}
          </p>
        </div>

        {/* Confirmed Visual Ticket */}
        <article
          className="fs-wiz-ticket"
          style={{
            backgroundColor: palette.surface,
            border: `1px solid ${palette.border}`,
          }}
        >
          <div
            style={{
              padding: "20px 22px",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: "16px",
              flexWrap: "wrap",
            }}
          >
            <div>
              <div style={{ fontSize: "12px", color: "#157F56", fontWeight: 600, marginBottom: "4px" }}>
                Horário reservado
              </div>
              <div
                style={{
                  fontFamily: "var(--fs-font-mono)",
                  fontSize: "34px",
                  fontWeight: 500,
                  lineHeight: 1.05,
                  letterSpacing: "-0.02em",
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                {booking.start_time}
              </div>
              <div style={{ fontSize: "13px", color: palette.inkMuted, marginTop: "4px" }}>
                {formatDateLongPtBr(booking.date)}
              </div>
            </div>

            <div style={{ textAlign: "right" }}>
              <div style={{ fontSize: "12px", color: palette.inkMuted }}>Profissional</div>
              <div style={{ fontFamily: "var(--fs-font-display)", fontSize: "16px", fontWeight: 600, marginTop: "2px" }}>
                {booking.professional_name}
              </div>
              <div style={{ fontSize: "12px", color: palette.inkMuted, marginTop: "2px" }}>
                {props.displayName}
              </div>
            </div>
          </div>

          <div
            className="fs-wiz-ticket-divider"
            style={{ borderColor: palette.border }}
          />

          <dl
            style={{
              margin: 0,
              padding: "18px 22px",
              display: "grid",
              gap: "10px",
              fontSize: "14px",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", gap: "12px" }}>
              <dt style={{ color: palette.inkMuted }}>Serviço</dt>
              <dd style={{ margin: 0, fontWeight: 600, textAlign: "right" }}>{booking.service_name}</dd>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", gap: "12px" }}>
              <dt style={{ color: palette.inkMuted }}>Valor</dt>
              <dd style={{ margin: 0, fontFamily: "var(--fs-font-mono)", fontWeight: 500, fontVariantNumeric: "tabular-nums" }}>
                {formatBrl(booking.price_cents)}
              </dd>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", gap: "12px" }}>
              <dt style={{ color: palette.inkMuted }}>Em nome de</dt>
              <dd style={{ margin: 0, fontWeight: 500, textAlign: "right" }}>{booking.customer_name}</dd>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", gap: "12px" }}>
              <dt style={{ color: palette.inkMuted }}>Local</dt>
              <dd style={{ margin: 0, fontSize: "13px", color: palette.inkMuted, textAlign: "right" }}>
                {props.address}
              </dd>
            </div>
          </dl>

          {payment_handoff ? (
            <div
              style={{
                margin: "0 22px 20px",
                padding: "14px",
                borderRadius: "12px",
                backgroundColor: palette.surfaceAlt,
                border: `1px solid ${palette.border}`,
                display: "grid",
                gap: "8px",
                fontSize: "13px",
              }}
            >
              <div style={{ fontWeight: 600 }}>
                Sinal via Pix:{" "}
                <span style={{ fontFamily: "var(--fs-font-mono)", fontVariantNumeric: "tabular-nums" }}>
                  {formatBrl(payment_handoff.amount_cents)}
                </span>
              </div>
              {payment_handoff.pix_copy_paste ? (
                <>
                  <code
                    style={{
                      display: "block",
                      padding: "8px 10px",
                      borderRadius: "8px",
                      border: `1px solid ${palette.border}`,
                      backgroundColor: palette.surface,
                      fontFamily: "var(--fs-font-mono)",
                      wordBreak: "break-all",
                      fontSize: "11px",
                      color: palette.inkMuted,
                    }}
                  >
                    {payment_handoff.pix_copy_paste}
                  </code>
                  <button
                    type="button"
                    className="fs-sf-btn"
                    onClick={() => {
                      const code = payment_handoff.pix_copy_paste;
                      if (code && typeof navigator !== "undefined" && navigator.clipboard) {
                        void navigator.clipboard.writeText(code);
                        setPixCopied(true);
                        setTimeout(() => setPixCopied(false), 3000);
                      }
                    }}
                    style={{
                      alignSelf: "flex-start",
                      padding: "8px 14px",
                      border: "none",
                      backgroundColor: palette.accent,
                      color: palette.accentText,
                      fontSize: "12px",
                    }}
                  >
                    <Copy size={13} strokeWidth={1.8} />
                    {pixCopied ? "Código Pix copiado" : "Copiar código Pix"}
                  </button>
                </>
              ) : null}
            </div>
          ) : null}
        </article>

        <div style={{ display: "grid", gap: "10px" }}>
          {waHref ? (
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="fs-sf-btn"
              style={{
                padding: "13px 18px",
                backgroundColor: "#157F56",
                color: "#FFFFFF",
                textDecoration: "none",
                fontSize: "14px",
              }}
            >
              <MessageCircle size={16} strokeWidth={1.75} />
              Enviar confirmação no WhatsApp
            </a>
          ) : null}

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
            <button
              type="button"
              className="fs-sf-btn"
              onClick={props.onGoToMyBookings}
              style={{
                padding: "11px 14px",
                border: `1px solid ${palette.border}`,
                backgroundColor: palette.surface,
                color: palette.ink,
                fontSize: "13px",
              }}
            >
              Ver meus horários
            </button>
            <button
              type="button"
              className="fs-sf-btn"
              onClick={props.onResetConfirmed}
              style={{
                padding: "11px 14px",
                border: `1px solid ${palette.border}`,
                backgroundColor: palette.surfaceAlt,
                color: palette.ink,
                fontSize: "13px",
              }}
            >
              Novo agendamento
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section id="agendamento" style={{ maxWidth: "640px", margin: "0 auto", display: "grid", gap: "18px" }}>
      {/* Wizard Top Progress Bar */}
      <div style={{ display: "grid", gap: "10px" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            {step > 1 ? (
              <button
                type="button"
                aria-label="Voltar passo anterior"
                onClick={() => props.onChangeStep((step - 1) as WizardStep)}
                style={{
                  width: "32px",
                  height: "32px",
                  borderRadius: "8px",
                  border: `1px solid ${palette.border}`,
                  backgroundColor: palette.surface,
                  color: palette.ink,
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  cursor: "pointer",
                }}
              >
                <ArrowLeft size={15} strokeWidth={1.8} />
              </button>
            ) : null}
            <span
              style={{
                fontFamily: "var(--fs-font-mono)",
                fontSize: "12px",
                fontWeight: 500,
                color: palette.inkMuted,
                fontVariantNumeric: "tabular-nums",
              }}
            >
              Passo {step} de 4
            </span>
          </div>

          <div style={{ display: "flex", gap: "6px" }}>
            {([1, 2, 3, 4] as const).map((n) => (
              <button
                key={n}
                type="button"
                aria-label={`Ir para passo ${n}`}
                disabled={n > step && !(n === 2 && selectedService)}
                onClick={() => {
                  if (n <= step) props.onChangeStep(n);
                }}
                style={{
                  width: n === step ? "24px" : "8px",
                  height: "6px",
                  borderRadius: "999px",
                  border: "none",
                  padding: 0,
                  backgroundColor: n <= step ? palette.accent : palette.border,
                  cursor: n <= step ? "pointer" : "default",
                  transition: "width 200ms cubic-bezier(0.22, 1, 0.36, 1), background-color 180ms cubic-bezier(0.22, 1, 0.36, 1)",
                }}
              />
            ))}
          </div>
        </div>
      </div>

      {/* STEP 1/4: CHOOSE PROFESSIONAL (Editorial Spotlight + Numbered Selector) */}
      {step === 1 ? (
        <div key="step-1" className="fs-wiz-panel" style={{ display: "grid", gap: "18px" }}>
          <div>
            <h2
              style={{
                margin: "0 0 4px",
                fontFamily: "var(--fs-font-display)",
                fontSize: "24px",
                fontWeight: 600,
                letterSpacing: "-0.025em",
              }}
            >
              {props.isPetStore ? "Escolha quem vai atender seu pet" : "Escolha seu profissional"}
            </h2>
            <p style={{ margin: 0, fontSize: "14px", color: palette.inkMuted }}>
              Toque nos números abaixo para trocar ou avance com qualquer disponível.
            </p>
          </div>

          {/* Spotlight Card */}
          <div
            className="fs-sf-card"
            style={{
              backgroundColor: palette.surface,
              border: `1px solid ${palette.border}`,
              padding: "24px",
              display: "grid",
              gap: "20px",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "18px", flexWrap: "wrap" }}>
              <div
                style={{
                  width: "76px",
                  height: "76px",
                  borderRadius: "16px",
                  backgroundColor: selectedPro ? selectedPro.avatar_color : palette.accent,
                  color: selectedPro
                    ? getContrastText(selectedPro.avatar_color)
                    : palette.accentText,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontFamily: "var(--fs-font-display)",
                  fontSize: "26px",
                  fontWeight: 600,
                  flexShrink: 0,
                }}
              >
                {selectedPro ? initials(selectedPro.name) : <User size={30} strokeWidth={1.6} />}
              </div>

              <div style={{ flex: 1, minWidth: "180px" }}>
                <div style={{ fontSize: "12px", color: palette.accent, fontWeight: 600, marginBottom: "4px" }}>
                  {selectedPro ? "Profissional selecionado" : "Atendimento mais rápido"}
                </div>
                <div
                  style={{
                    fontFamily: "var(--fs-font-display)",
                    fontSize: "24px",
                    fontWeight: 600,
                    letterSpacing: "-0.02em",
                    lineHeight: 1.15,
                  }}
                >
                  {selectedPro ? selectedPro.name : "Primeiro disponível"}
                </div>
                <div style={{ fontSize: "13px", color: palette.inkMuted, marginTop: "4px" }}>
                  {selectedPro
                    ? selectedPro.specialty
                    : "Mostramos todos os horários livres da equipe"}
                </div>
              </div>
            </div>

            {/* Numbered Quick Switcher (1, 2, 3...) like Barber Mafia */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                flexWrap: "wrap",
                paddingTop: "16px",
                borderTop: `1px solid ${palette.border}`,
              }}
            >
              {props.professionals.map((pro, idx) => {
                const active = props.selectedProId === pro.id;
                return (
                  <button
                    key={pro.id}
                    type="button"
                    className="fs-wiz-num-btn"
                    title={pro.name}
                    onClick={() => props.onSelectProId(pro.id)}
                    style={{
                      border: `1px solid ${active ? palette.accent : palette.border}`,
                      backgroundColor: active ? palette.accent : palette.surfaceAlt,
                      color: active ? palette.accentText : palette.ink,
                    }}
                  >
                    {idx + 1}
                  </button>
                );
              })}

              {props.professionals.length > 1 ? (
                <button
                  type="button"
                  onClick={() => props.onSelectProId("")}
                  style={{
                    height: "38px",
                    padding: "0 12px",
                    borderRadius: "10px",
                    border: `1px solid ${props.selectedProId === "" ? palette.accent : palette.border}`,
                    backgroundColor: props.selectedProId === "" ? palette.accentSoft : palette.surfaceAlt,
                    color: props.selectedProId === "" ? palette.accent : palette.inkMuted,
                    fontSize: "12px",
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  Qualquer disponível
                </button>
              ) : null}
            </div>
          </div>

          <button
            type="button"
            className="fs-sf-btn"
            onClick={() => props.onChangeStep(2)}
            style={{
              width: "100%",
              padding: "14px 20px",
              border: "none",
              backgroundColor: palette.accent,
              color: palette.accentText,
              fontSize: "15px",
            }}
          >
            {selectedPro
              ? `Continuar com ${selectedPro.name.split(" ")[0]}`
              : "Continuar para serviços"}
            <ArrowRight size={16} strokeWidth={1.8} />
          </button>
        </div>
      ) : null}

      {/* STEP 2/4: CHOOSE SERVICE (Expandable Visual Cards + Dynamic Price CTA) */}
      {step === 2 ? (
        <div key="step-2" className="fs-wiz-panel" style={{ display: "grid", gap: "16px" }}>
          {/* Selected Pro Compact Bar */}
          <div
            style={{
              padding: "10px 14px",
              borderRadius: "12px",
              backgroundColor: palette.surface,
              border: `1px solid ${palette.border}`,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "10px",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              <div
                style={{
                  width: "32px",
                  height: "32px",
                  borderRadius: "8px",
                  backgroundColor: selectedPro ? selectedPro.avatar_color : palette.accent,
                  color: selectedPro
                    ? getContrastText(selectedPro.avatar_color)
                    : palette.accentText,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "12px",
                  fontWeight: 600,
                }}
              >
                {selectedPro ? initials(selectedPro.name) : <User size={14} />}
              </div>
              <div>
                <div style={{ fontSize: "11px", color: palette.inkMuted }}>Profissional</div>
                <div style={{ fontSize: "13px", fontWeight: 600 }}>
                  {selectedPro ? selectedPro.name : "Primeiro disponível"}
                </div>
              </div>
            </div>
            {props.professionals.length > 1 ? (
              <button
                type="button"
                onClick={() => props.onChangeStep(1)}
                style={{
                  background: "none",
                  border: "none",
                  color: palette.accent,
                  fontSize: "12px",
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                Trocar
              </button>
            ) : null}
          </div>

          <div>
            <h2
              style={{
                margin: "0 0 4px",
                fontFamily: "var(--fs-font-display)",
                fontSize: "24px",
                fontWeight: 600,
                letterSpacing: "-0.025em",
              }}
            >
              Escolha o serviço
            </h2>
          </div>

          {props.categories.length > 2 ? (
            <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
              {props.categories.map((cat) => {
                const active = serviceCatFilter === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setServiceCatFilter(cat)}
                    style={{
                      padding: "6px 12px",
                      borderRadius: "8px",
                      border: `1px solid ${active ? palette.accent : palette.border}`,
                      backgroundColor: active ? palette.accentSoft : palette.surface,
                      color: active ? palette.accent : palette.inkMuted,
                      fontSize: "12px",
                      fontWeight: active ? 600 : 500,
                      cursor: "pointer",
                    }}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          ) : null}

          <div style={{ display: "grid", gap: "10px" }}>
            {visibleServices.map((service, idx) => {
              const active = selectedService?.id === service.id;
              const previewPhoto = props.galleryPhotos?.[idx % (props.galleryPhotos.length || 1)];
              return (
                <button
                  key={service.id}
                  type="button"
                  className="fs-wiz-service-card"
                  onClick={() => props.onSelectServiceId(service.id)}
                  style={{
                    backgroundColor: active ? palette.surface : palette.surface,
                    border: `1.5px solid ${active ? palette.accent : palette.border}`,
                    color: palette.ink,
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "12px" }}>
                    <div style={{ display: "flex", alignItems: "flex-start", gap: "10px" }}>
                      <span
                        aria-hidden="true"
                        style={{
                          width: "18px",
                          height: "18px",
                          borderRadius: "999px",
                          border: `2px solid ${active ? palette.accent : palette.border}`,
                          backgroundColor: active ? palette.accent : "transparent",
                          display: "inline-flex",
                          alignItems: "center",
                          justifyContent: "center",
                          marginTop: "2px",
                          flexShrink: 0,
                        }}
                      >
                        {active ? <Check size={11} color={palette.accentText} strokeWidth={2.5} /> : null}
                      </span>
                      <div>
                        <div style={{ fontFamily: "var(--fs-font-display)", fontSize: "15px", fontWeight: 600 }}>
                          {service.name}
                        </div>
                        {service.description ? (
                          <div style={{ fontSize: "13px", color: palette.inkMuted, marginTop: "2px", lineHeight: 1.45 }}>
                            {service.description}
                          </div>
                        ) : null}
                      </div>
                    </div>

                    <div style={{ textAlign: "right", flexShrink: 0 }}>
                      <div
                        style={{
                          fontFamily: "var(--fs-font-mono)",
                          fontSize: "15px",
                          fontWeight: 500,
                          fontVariantNumeric: "tabular-nums",
                        }}
                      >
                        {formatBrl(service.price_cents)}
                      </div>
                      <div
                        style={{
                          fontSize: "11px",
                          color: palette.inkMuted,
                          fontFamily: "var(--fs-font-mono)",
                          marginTop: "2px",
                        }}
                      >
                        {service.duration_minutes} min
                      </div>
                    </div>
                  </div>

                  {/* Expanded Preview on Active Service (inspired by Barber Mafia) */}
                  {active && (previewPhoto || service.requires_deposit) ? (
                    <div
                      className="fs-wiz-panel"
                      style={{
                        marginTop: "4px",
                        paddingTop: "10px",
                        borderTop: `1px solid ${palette.border}`,
                        display: "grid",
                        gap: "8px",
                      }}
                    >
                      {previewPhoto ? (
                        <div
                          style={{
                            borderRadius: "10px",
                            overflow: "hidden",
                            height: "132px",
                            border: `1px solid ${palette.border}`,
                            backgroundColor: palette.surfaceAlt,
                          }}
                        >
                          <img
                            src={previewPhoto}
                            alt={service.name}
                            style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
                          />
                        </div>
                      ) : null}
                      {service.requires_deposit && service.deposit_cents ? (
                        <div style={{ fontSize: "12px", color: palette.inkMuted }}>
                          Requer sinal de{" "}
                          <strong style={{ color: palette.ink, fontFamily: "var(--fs-font-mono)" }}>
                            {formatBrl(service.deposit_cents)}
                          </strong>{" "}
                          via Pix para garantir a vaga.
                        </div>
                      ) : null}
                    </div>
                  ) : null}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            className="fs-sf-btn"
            disabled={!selectedService}
            onClick={() => props.onChangeStep(3)}
            style={{
              width: "100%",
              padding: "14px 20px",
              border: "none",
              backgroundColor: palette.accent,
              color: palette.accentText,
              fontSize: "15px",
              opacity: selectedService ? 1 : 0.55,
            }}
          >
            Continuar
            {selectedService ? (
              <span style={{ fontFamily: "var(--fs-font-mono)", fontVariantNumeric: "tabular-nums" }}>
                · {formatBrl(selectedService.price_cents)}
              </span>
            ) : null}
            <ArrowRight size={16} strokeWidth={1.8} />
          </button>
        </div>
      ) : null}

      {/* STEP 3/4: CHOOSE DATE & TIME (Grouped into Manhã / Tarde / Noite) */}
      {step === 3 ? (
        <div key="step-3" className="fs-wiz-panel" style={{ display: "grid", gap: "16px" }}>
          {/* Compact Summary Bar */}
          <div
            style={{
              padding: "10px 14px",
              borderRadius: "12px",
              backgroundColor: palette.surface,
              border: `1px solid ${palette.border}`,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "10px",
              flexWrap: "wrap",
            }}
          >
            <div>
              <div style={{ fontSize: "13px", fontWeight: 600 }}>
                {selectedService?.name ?? "Serviço"}
              </div>
              <div style={{ fontSize: "12px", color: palette.inkMuted }}>
                {selectedPro ? selectedPro.name : "Primeiro disponível"} ·{" "}
                {selectedService ? `${selectedService.duration_minutes} min` : ""}
              </div>
            </div>
            <button
              type="button"
              onClick={() => props.onChangeStep(2)}
              style={{
                background: "none",
                border: "none",
                color: palette.accent,
                fontSize: "12px",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              Trocar
            </button>
          </div>

          <div>
            <h2
              style={{
                margin: "0 0 4px",
                fontFamily: "var(--fs-font-display)",
                fontSize: "24px",
                fontWeight: 600,
                letterSpacing: "-0.025em",
              }}
            >
              Quando você prefere vir?
            </h2>
          </div>

          <div
            className="fs-sf-card"
            style={{
              backgroundColor: palette.surface,
              border: `1px solid ${palette.border}`,
              padding: "20px",
              display: "grid",
              gap: "20px",
            }}
          >
            {/* 7-day strip */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(7, minmax(56px, 1fr))",
                gap: "8px",
                overflowX: "auto",
              }}
            >
              {props.upcomingDays.map((d) => {
                const active = props.selectedDate === d.iso;
                return (
                  <button
                    key={d.iso}
                    type="button"
                    onClick={() => props.onSelectDate(d.iso)}
                    style={{
                      padding: "10px 4px",
                      borderRadius: "10px",
                      border: `1px solid ${active ? palette.accent : palette.border}`,
                      backgroundColor: active ? palette.accent : palette.surfaceAlt,
                      color: active ? palette.accentText : palette.ink,
                      cursor: "pointer",
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      gap: "2px",
                    }}
                  >
                    <span style={{ fontSize: "11px", opacity: 0.8 }}>{d.weekday}</span>
                    <strong style={{ fontFamily: "var(--fs-font-mono)", fontSize: "16px", fontWeight: 600, fontVariantNumeric: "tabular-nums" }}>
                      {d.day}
                    </strong>
                    <span style={{ fontSize: "10px", opacity: 0.75 }}>{d.month}</span>
                  </button>
                );
              })}
            </div>

            {props.loadingSlots ? (
              <p style={{ margin: 0, fontSize: "13px", color: palette.inkMuted }}>
                Consultando horários livres...
              </p>
            ) : (
              <div style={{ display: "grid", gap: "16px" }}>
                {(
                  [
                    { key: "morning", label: "Manhã", Icon: Sun, list: groupedSlots.morning },
                    { key: "afternoon", label: "Tarde", Icon: Sunset, list: groupedSlots.afternoon },
                    { key: "evening", label: "Noite", Icon: Moon, list: groupedSlots.evening },
                  ] as const
                )
                  .filter((g) => g.list.length > 0)
                  .map(({ key, label, Icon, list }) => (
                    <div key={key} style={{ display: "grid", gap: "8px" }}>
                      <div
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "6px",
                          fontSize: "12px",
                          fontWeight: 600,
                          color: palette.inkMuted,
                        }}
                      >
                        <Icon size={13} strokeWidth={1.8} />
                        {label}
                      </div>
                      <div
                        style={{
                          display: "grid",
                          gridTemplateColumns: "repeat(auto-fill, minmax(84px, 1fr))",
                          gap: "8px",
                        }}
                      >
                        {list.map((slot) => {
                          const chosen = props.selectedTime === slot.time;
                          return (
                            <button
                              key={slot.time}
                              type="button"
                              disabled={!slot.available}
                              className="fs-sf-slot"
                              onClick={() => props.onSelectTime(slot.time)}
                              style={{
                                border: `1px solid ${
                                  chosen
                                    ? palette.accent
                                    : slot.available
                                      ? palette.border
                                      : "transparent"
                                }`,
                                backgroundColor: chosen
                                  ? palette.accent
                                  : slot.available
                                    ? palette.surfaceAlt
                                    : "transparent",
                                color: chosen
                                  ? palette.accentText
                                  : slot.available
                                    ? palette.ink
                                    : palette.inkMuted,
                                opacity: slot.available ? 1 : 0.32,
                                textDecoration: slot.available ? "none" : "line-through",
                                cursor: slot.available ? "pointer" : "not-allowed",
                              }}
                            >
                              {slot.time}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </div>

          <div style={{ display: "grid", gap: "8px" }}>
            {props.selectedTime ? (
              <div
                style={{
                  textAlign: "center",
                  fontSize: "13px",
                  color: palette.inkMuted,
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                {formatDateLongPtBr(props.selectedDate)} ·{" "}
                <strong style={{ color: palette.ink, fontFamily: "var(--fs-font-mono)" }}>
                  {props.selectedTime}
                </strong>
              </div>
            ) : null}

            <button
              type="button"
              className="fs-sf-btn"
              disabled={!props.selectedTime}
              onClick={() => props.onChangeStep(4)}
              style={{
                width: "100%",
                padding: "14px 20px",
                border: "none",
                backgroundColor: palette.accent,
                color: palette.accentText,
                fontSize: "15px",
                opacity: props.selectedTime ? 1 : 0.5,
                cursor: props.selectedTime ? "pointer" : "not-allowed",
              }}
            >
              Revisar agendamento
              <ArrowRight size={16} strokeWidth={1.8} />
            </button>
          </div>
        </div>
      ) : null}

      {/* STEP 4/4: VISUAL TICKET REVIEW + ZERO-FRICTION CONFIRMATION */}
      {step === 4 ? (
        <form
          key="step-4"
          className="fs-wiz-panel"
          onSubmit={props.onSubmitBooking}
          data-agent-form="booking"
          style={{ display: "grid", gap: "18px" }}
        >
          <div>
            <h2
              style={{
                margin: "0 0 4px",
                fontFamily: "var(--fs-font-display)",
                fontSize: "24px",
                fontWeight: 600,
                letterSpacing: "-0.025em",
              }}
            >
              Revise seu agendamento
            </h2>
          </div>

          {/* Visual Ticket Card (inspired by Barber Mafia Step 4) */}
          <article
            className="fs-wiz-ticket"
            style={{
              backgroundColor: palette.surface,
              border: `1px solid ${palette.border}`,
            }}
          >
            <div
              style={{
                padding: "20px 22px",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: "16px",
                flexWrap: "wrap",
              }}
            >
              <div>
                <div style={{ fontSize: "12px", color: palette.inkMuted, marginBottom: "2px" }}>
                  {selectedPro ? selectedPro.name : "Primeiro disponível"}
                </div>
                <div
                  style={{
                    fontFamily: "var(--fs-font-mono)",
                    fontSize: "34px",
                    fontWeight: 500,
                    lineHeight: 1.05,
                    letterSpacing: "-0.02em",
                    fontVariantNumeric: "tabular-nums",
                  }}
                >
                  {props.selectedTime || "--:--"}
                </div>
                <div style={{ fontSize: "13px", color: palette.inkMuted, marginTop: "4px" }}>
                  {formatDateLongPtBr(props.selectedDate)}
                </div>
              </div>

              <div
                style={{
                  width: "56px",
                  height: "56px",
                  borderRadius: "14px",
                  backgroundColor: selectedPro ? selectedPro.avatar_color : palette.accent,
                  color: selectedPro
                    ? getContrastText(selectedPro.avatar_color)
                    : palette.accentText,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontFamily: "var(--fs-font-display)",
                  fontSize: "20px",
                  fontWeight: 600,
                  flexShrink: 0,
                }}
              >
                {selectedPro ? initials(selectedPro.name) : <Calendar size={22} />}
              </div>
            </div>

            <div className="fs-wiz-ticket-divider" style={{ borderColor: palette.border }} />

            <dl
              style={{
                margin: 0,
                padding: "18px 22px",
                display: "grid",
                gap: "10px",
                fontSize: "14px",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", gap: "12px" }}>
                <dt style={{ color: palette.inkMuted }}>Serviço</dt>
                <dd style={{ margin: 0, fontWeight: 600, textAlign: "right" }}>
                  {selectedService?.name}
                  {selectedService ? ` · ${selectedService.duration_minutes} min` : ""}
                </dd>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", gap: "12px" }}>
                <dt style={{ color: palette.inkMuted }}>Valor</dt>
                <dd style={{ margin: 0, fontFamily: "var(--fs-font-mono)", fontWeight: 500, fontVariantNumeric: "tabular-nums" }}>
                  {selectedService ? formatBrl(selectedService.price_cents) : "—"}
                </dd>
              </div>
              {hasSavedIdentity && !editingCustomer ? (
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px" }}>
                  <dt style={{ color: palette.inkMuted }}>Em nome de</dt>
                  <dd style={{ margin: 0, display: "inline-flex", alignItems: "center", gap: "8px", fontWeight: 500 }}>
                    <span>{props.customerName}</span>
                    <button
                      type="button"
                      onClick={() => setEditingCustomer(true)}
                      aria-label="Editar nome ou WhatsApp"
                      style={{
                        background: "none",
                        border: "none",
                        color: palette.accent,
                        fontSize: "12px",
                        fontWeight: 600,
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "3px",
                        cursor: "pointer",
                        padding: 0,
                      }}
                    >
                      <Edit3 size={12} strokeWidth={1.8} />
                      Editar
                    </button>
                  </dd>
                </div>
              ) : null}
            </dl>
          </article>

          {/* Attendance mode selector if business offers Online / Domicílio */}
          {props.availableModes.length > 0 ? (
            <div style={{ display: "grid", gap: "8px" }}>
              <span style={{ fontSize: "12px", fontWeight: 600, color: palette.inkMuted }}>
                Modalidade de atendimento
              </span>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: `repeat(${props.availableModes.length}, minmax(110px, 1fr))`,
                  gap: "8px",
                }}
              >
                {props.availableModes.map((mode) => {
                  const active = props.attendanceMode === mode;
                  const label =
                    mode === "online"
                      ? "Online (vídeo)"
                      : mode === "domicilio"
                        ? "Em domicílio"
                        : "Presencial";
                  return (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => props.onSelectAttendanceMode(mode)}
                      style={{
                        padding: "10px",
                        borderRadius: "10px",
                        border: `1px solid ${active ? palette.accent : palette.border}`,
                        backgroundColor: active ? palette.accentSoft : palette.surface,
                        color: active ? palette.accent : palette.ink,
                        fontSize: "13px",
                        fontWeight: 600,
                        cursor: "pointer",
                        display: "inline-flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: "6px",
                      }}
                    >
                      {mode === "online" ? <Video size={14} /> : <MapPin size={14} />}
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}

          {/* Customer fields (only shown on 1st visit, when editing, or for Pet Shop pet details) */}
          {showIdentityFields || props.isPetStore ? (
            <div
              className="fs-sf-card"
              style={{
                backgroundColor: palette.surface,
                border: `1px solid ${palette.border}`,
                padding: "18px",
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
                gap: "12px",
              }}
            >
              {showIdentityFields ? (
                <>
                  <label style={{ display: "flex", flexDirection: "column", gap: "6px", fontSize: "12px", fontWeight: 600, color: palette.inkMuted }}>
                    {props.isPetStore ? "Nome do tutor" : "Seu nome"}
                    <input
                      type="text"
                      name="customer_name"
                      required
                      value={props.customerName}
                      onChange={(e) => props.onChangeCustomerName(e.target.value)}
                      placeholder="Ex.: Carlos Eduardo"
                      style={{
                        padding: "10px 12px",
                        borderRadius: "10px",
                        border: `1px solid ${palette.border}`,
                        backgroundColor: palette.surfaceAlt,
                        color: palette.ink,
                        fontSize: "14px",
                      }}
                    />
                  </label>
                  <label style={{ display: "flex", flexDirection: "column", gap: "6px", fontSize: "12px", fontWeight: 600, color: palette.inkMuted }}>
                    Seu WhatsApp
                    <input
                      type="tel"
                      name="customer_phone"
                      required
                      value={props.customerPhone}
                      onChange={(e) => props.onChangeCustomerPhone(e.target.value)}
                      placeholder="(85) 99999-0000"
                      style={{
                        padding: "10px 12px",
                        borderRadius: "10px",
                        border: `1px solid ${palette.border}`,
                        backgroundColor: palette.surfaceAlt,
                        color: palette.ink,
                        fontSize: "14px",
                      }}
                    />
                  </label>
                </>
              ) : null}

              {props.isPetStore ? (
                <>
                  <label style={{ display: "flex", flexDirection: "column", gap: "6px", fontSize: "12px", fontWeight: 600, color: palette.inkMuted }}>
                    Nome do pet
                    <input
                      type="text"
                      name="pet_name"
                      required
                      value={props.petName}
                      onChange={(e) => props.onChangePetName(e.target.value)}
                      placeholder="Ex.: Thor, Mel"
                      style={{
                        padding: "10px 12px",
                        borderRadius: "10px",
                        border: `1px solid ${palette.border}`,
                        backgroundColor: palette.surfaceAlt,
                        color: palette.ink,
                        fontSize: "14px",
                      }}
                    />
                  </label>
                  <label style={{ display: "flex", flexDirection: "column", gap: "6px", fontSize: "12px", fontWeight: 600, color: palette.inkMuted }}>
                    Porte do pet
                    <select
                      name="pet_details"
                      value={props.petDetails}
                      onChange={(e) => props.onChangePetDetails(e.target.value)}
                      style={{
                        padding: "10px 12px",
                        borderRadius: "10px",
                        border: `1px solid ${palette.border}`,
                        backgroundColor: palette.surfaceAlt,
                        color: palette.ink,
                        fontSize: "14px",
                      }}
                    >
                      <option value="Porte Pequeno (até 10kg)">Porte Pequeno (até 10kg)</option>
                      <option value="Porte Médio (10kg a 25kg)">Porte Médio (10kg a 25kg)</option>
                      <option value="Porte Grande (acima de 25kg)">Porte Grande (acima de 25kg)</option>
                      <option value="Gato (Felino)">Gato (Felino)</option>
                    </select>
                  </label>
                  <label style={{ display: "flex", flexDirection: "column", gap: "6px", fontSize: "12px", fontWeight: 600, color: palette.inkMuted, gridColumn: "1 / -1" }}>
                    Raça, alergias ou alertas (opcional)
                    <input
                      type="text"
                      name="pet_alerts"
                      value={props.petAlerts}
                      onChange={(e) => props.onChangePetAlerts(e.target.value)}
                      placeholder="Ex.: Shih-tzu · Alergia a perfume"
                      style={{
                        padding: "10px 12px",
                        borderRadius: "10px",
                        border: `1px solid ${palette.border}`,
                        backgroundColor: palette.surfaceAlt,
                        color: palette.ink,
                        fontSize: "14px",
                      }}
                    />
                  </label>
                </>
              ) : null}
            </div>
          ) : null}

          {/* Payment Preference */}
          <div style={{ display: "grid", gap: "8px" }}>
            <span style={{ fontSize: "12px", fontWeight: 600, color: palette.inkMuted }}>
              Forma de pagamento
            </span>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: "8px" }}>
              {(
                [
                  ["pay_on_site", "Pagar no local"],
                  ["pix_psp", "Sinal via Pix"],
                  ["card_psp", "Cartão online"],
                ] as const
              ).map(([method, label]) => {
                const active = props.paymentMethod === method;
                return (
                  <button
                    key={method}
                    type="button"
                    onClick={() => props.onSelectPaymentMethod(method)}
                    style={{
                      padding: "10px 12px",
                      borderRadius: "10px",
                      border: `1px solid ${active ? palette.accent : palette.border}`,
                      backgroundColor: active ? palette.accentSoft : palette.surface,
                      color: active ? palette.accent : palette.ink,
                      fontSize: "12px",
                      fontWeight: 600,
                      cursor: "pointer",
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "6px",
                    }}
                  >
                    <CreditCard size={14} strokeWidth={1.75} />
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          {props.bookingError ? (
            <div
              role="alert"
              style={{
                padding: "12px 14px",
                borderRadius: "10px",
                backgroundColor: "rgba(185, 28, 28, 0.12)",
                border: "1px solid rgba(185, 28, 28, 0.25)",
                color: palette.isDark ? "#FCA5A5" : "#B91C1C",
                fontSize: "13px",
                fontWeight: 500,
              }}
            >
              {props.bookingError}
            </div>
          ) : null}

          <button
            type="submit"
            className="fs-sf-btn"
            disabled={props.submitting || !props.selectedTime}
            style={{
              width: "100%",
              padding: "14px 20px",
              border: "none",
              backgroundColor: palette.accent,
              color: palette.accentText,
              fontSize: "15px",
              opacity: props.submitting || !props.selectedTime ? 0.55 : 1,
              cursor: props.submitting || !props.selectedTime ? "not-allowed" : "pointer",
            }}
          >
            {props.submitting ? "Confirmando horário..." : "Confirmar agendamento"}
            {!props.submitting ? <ArrowRight size={16} strokeWidth={1.8} /> : null}
          </button>

          <div style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: "6px", fontSize: "12px", color: palette.inkSoft }}>
            <Clock size={12} strokeWidth={1.75} />
            Cancelamento ou remarcação fácil direto pelo app
          </div>
        </form>
      ) : null}
    </section>
  );
}
