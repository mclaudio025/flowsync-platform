"use client";

import { useMemo, useState } from "react";
import type {
  BookingRecord,
  CreateBookingRequest,
  FiscalInvoice,
  Professional,
  ServiceItem,
} from "@flowsync/shared-types";
import { Button, StatusBadge } from "@flowsync/design-system";
import {
  IconChevronLeft,
  IconChevronRight,
  IconFileText,
  IconPlus,
  IconSparkles,
  IconX,
} from "@/components/icons";

interface CalendarBoardProps {
  date: string;
  onChangeDate: (nextDate: string) => void;
  professionals: Professional[];
  services: ServiceItem[];
  bookings: BookingRecord[];
  invoicedByBookingId?: Record<string, FiscalInvoice>;
  accentColor: string;
  onCreateBooking: (input: CreateBookingRequest) => Promise<void>;
  onCancelBooking: (bookingId: string) => Promise<void>;
  onIssueInvoice?: (bookingId: string) => Promise<void>;
}

const HOURS = [
  "08:00",
  "09:00",
  "10:00",
  "11:00",
  "12:00",
  "13:00",
  "14:00",
  "15:00",
  "16:00",
  "17:00",
  "18:00",
];

function shiftIsoDate(iso: string, deltaDays: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  const dt = new Date(y ?? 2026, (m ?? 1) - 1, d ?? 1);
  dt.setDate(dt.getDate() + deltaDays);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`;
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/);
  return `${parts[0]?.[0] ?? ""}${parts[1]?.[0] ?? ""}`.toUpperCase() || "PR";
}

function formatBrl(cents: number): string {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(cents / 100);
}

function cardStyleBySource(source: BookingRecord["source"]) {
  if (source === "agent") {
    return { bg: "#FEF6E7", border: "#F2C97D", label: "Meta Muse / IA" };
  }
  if (source === "pwa") {
    return { bg: "#EEF3FF", border: "#B7C9F9", label: "App PWA" };
  }
  if (source === "whatsapp") {
    return { bg: "#E9F8F1", border: "#9DE2C2", label: "WhatsApp" };
  }
  return { bg: "#F4F1FF", border: "#CFC3FB", label: "Admin" };
}

export function CalendarBoard({
  date,
  onChangeDate,
  professionals,
  services,
  bookings,
  invoicedByBookingId = {},
  accentColor,
  onCreateBooking,
  onCancelBooking,
  onIssueInvoice,
}: CalendarBoardProps) {
  const [selectedProFilter, setSelectedProFilter] = useState<string>("all");
  const [quickBookSlot, setQuickBookSlot] = useState<{
    professionalId: string;
    startTime: string;
  } | null>(null);
  const [serviceId, setServiceId] = useState<string>(services[0]?.id ?? "");
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const visiblePros = useMemo(
    () =>
      selectedProFilter === "all"
        ? professionals
        : professionals.filter((p) => p.id === selectedProFilter),
    [professionals, selectedProFilter],
  );

  const activeBookings = useMemo(
    () => bookings.filter((b) => b.status !== "cancelled"),
    [bookings],
  );

  async function handleQuickSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!quickBookSlot) return;
    const chosenService = serviceId || services[0]?.id;
    if (!chosenService) return;

    setSubmitting(true);
    try {
      await onCreateBooking({
        service_id: chosenService,
        professional_id: quickBookSlot.professionalId,
        date,
        start_time: quickBookSlot.startTime,
        customer_name: customerName,
        customer_phone: customerPhone,
        payment_method: "pay_on_site",
      });
      setQuickBookSlot(null);
      setCustomerName("");
      setCustomerPhone("");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
      {/* Calendar Header Controls (Reference #2) */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "12px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
          <h2 style={{ margin: "0 8px 0 0", fontSize: "22px", fontWeight: 700 }}>
            Agenda
          </h2>
          <button
            type="button"
            aria-label="Dia anterior"
            onClick={() => onChangeDate(shiftIsoDate(date, -1))}
            style={{
              padding: "8px",
              borderRadius: "8px",
              border: "1px solid #E4E8F0",
              backgroundColor: "#FFFFFF",
              cursor: "pointer",
              display: "inline-flex",
            }}
          >
            <IconChevronLeft size={16} />
          </button>
          <input
            type="date"
            value={date}
            onChange={(e) => onChangeDate(e.target.value)}
            style={{
              padding: "7px 12px",
              borderRadius: "8px",
              border: "1px solid #E4E8F0",
              backgroundColor: "#FFFFFF",
              fontSize: "13px",
              fontWeight: 600,
              fontVariantNumeric: "tabular-nums",
            }}
          />
          <button
            type="button"
            aria-label="Próximo dia"
            onClick={() => onChangeDate(shiftIsoDate(date, 1))}
            style={{
              padding: "8px",
              borderRadius: "8px",
              border: "1px solid #E4E8F0",
              backgroundColor: "#FFFFFF",
              cursor: "pointer",
              display: "inline-flex",
            }}
          >
            <IconChevronRight size={16} />
          </button>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
          <select
            aria-label="Filtrar profissional"
            value={selectedProFilter}
            onChange={(e) => setSelectedProFilter(e.target.value)}
            style={{
              padding: "8px 12px",
              borderRadius: "8px",
              border: "1px solid #E4E8F0",
              backgroundColor: "#FFFFFF",
              fontSize: "13px",
              fontWeight: 500,
            }}
          >
            <option value="all">Todos os profissionais ({professionals.length})</option>
            {professionals.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>

          {professionals[0] && services[0] ? (
            <Button
              type="button"
              variant="primary"
              style={{ backgroundColor: accentColor }}
              onClick={() =>
                setQuickBookSlot({
                  professionalId: professionals[0]!.id,
                  startTime: "10:00",
                })
              }
            >
              <IconPlus size={16} color="#FFFFFF" />
              Novo Agendamento
            </Button>
          ) : null}
        </div>
      </div>

      {/* Quick Booking Inline Panel */}
      {quickBookSlot ? (
        <form
          onSubmit={handleQuickSubmit}
          style={{
            backgroundColor: "#FFFFFF",
            border: `1px solid ${accentColor}`,
            borderRadius: "12px",
            padding: "18px",
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))",
            gap: "12px",
            alignItems: "end",
          }}
        >
          <div style={{ gridColumn: "1 / -1", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <strong style={{ fontSize: "15px" }}>
              Agendamento rápido — {date} às {quickBookSlot.startTime}
            </strong>
            <button
              type="button"
              onClick={() => setQuickBookSlot(null)}
              style={{ background: "none", border: "none", cursor: "pointer", color: "#667085" }}
            >
              <IconX size={18} />
            </button>
          </div>

          <label style={{ display: "flex", flexDirection: "column", gap: "5px", fontSize: "12px", fontWeight: 600 }}>
            Profissional
            <select
              value={quickBookSlot.professionalId}
              onChange={(e) =>
                setQuickBookSlot({ ...quickBookSlot, professionalId: e.target.value })
              }
              style={{ padding: "9px 10px", borderRadius: "8px", border: "1px solid #E4E8F0", fontSize: "13px" }}
            >
              {professionals.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>

          <label style={{ display: "flex", flexDirection: "column", gap: "5px", fontSize: "12px", fontWeight: 600 }}>
            Horário
            <select
              value={quickBookSlot.startTime}
              onChange={(e) =>
                setQuickBookSlot({ ...quickBookSlot, startTime: e.target.value })
              }
              style={{ padding: "9px 10px", borderRadius: "8px", border: "1px solid #E4E8F0", fontSize: "13px" }}
            >
              {HOURS.map((h) => (
                <option key={h} value={h}>
                  {h}
                </option>
              ))}
            </select>
          </label>

          <label style={{ display: "flex", flexDirection: "column", gap: "5px", fontSize: "12px", fontWeight: 600 }}>
            Serviço
            <select
              value={serviceId || services[0]?.id || ""}
              onChange={(e) => setServiceId(e.target.value)}
              style={{ padding: "9px 10px", borderRadius: "8px", border: "1px solid #E4E8F0", fontSize: "13px" }}
            >
              {services.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({formatBrl(s.price_cents)})
                </option>
              ))}
            </select>
          </label>

          <label style={{ display: "flex", flexDirection: "column", gap: "5px", fontSize: "12px", fontWeight: 600 }}>
            Cliente
            <input
              type="text"
              required
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="Nome do cliente"
              style={{ padding: "9px 10px", borderRadius: "8px", border: "1px solid #E4E8F0", fontSize: "13px" }}
            />
          </label>

          <label style={{ display: "flex", flexDirection: "column", gap: "5px", fontSize: "12px", fontWeight: 600 }}>
            WhatsApp
            <input
              type="tel"
              required
              value={customerPhone}
              onChange={(e) => setCustomerPhone(e.target.value)}
              placeholder="(85) 99999-0000"
              style={{ padding: "9px 10px", borderRadius: "8px", border: "1px solid #E4E8F0", fontSize: "13px" }}
            />
          </label>

          <Button
            type="submit"
            variant="primary"
            disabled={submitting}
            style={{ backgroundColor: accentColor }}
          >
            {submitting ? "Salvando..." : "Confirmar"}
          </Button>
        </form>
      ) : null}

      {/* Multi-Professional Resource Grid (Image #2) */}
      {visiblePros.length === 0 ? (
        <div
          style={{
            backgroundColor: "#FFFFFF",
            border: "1px dashed #E4E8F0",
            borderRadius: "14px",
            padding: "36px 20px",
            textAlign: "center",
            color: "#667085",
            fontSize: "14px",
          }}
        >
          Cadastre pelo menos um profissional na aba <strong>Profissionais</strong> para ativar a grade de agenda.
        </div>
      ) : (
        <div className="fs-calendar-grid">
          <div
            style={{
              minWidth: `${Math.max(520, 82 + visiblePros.length * 220)}px`,
            }}
          >
            {/* Professional Column Headers */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: `82px repeat(${visiblePros.length}, minmax(200px, 1fr))`,
                borderBottom: "1px solid #E4E8F0",
                backgroundColor: "#FAFBFD",
              }}
            >
              <div
                style={{
                  padding: "14px 10px",
                  fontSize: "11px",
                  fontWeight: 700,
                  color: "#667085",
                  textTransform: "uppercase",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                Hora
              </div>
              {visiblePros.map((pro) => (
                <div
                  key={pro.id}
                  style={{
                    padding: "12px 14px",
                    borderLeft: "1px solid #E4E8F0",
                    display: "flex",
                    alignItems: "center",
                    gap: "10px",
                  }}
                >
                  <div
                    style={{
                      width: "34px",
                      height: "34px",
                      borderRadius: "999px",
                      backgroundColor: pro.avatar_color,
                      color: "#FFFFFF",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: "12px",
                      fontWeight: 700,
                      flexShrink: 0,
                    }}
                  >
                    {initials(pro.name)}
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <div
                      style={{
                        fontWeight: 700,
                        fontSize: "14px",
                        whiteSpace: "nowrap",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                      }}
                    >
                      {pro.name}
                    </div>
                    <div
                      style={{
                        fontSize: "11px",
                        color: "#667085",
                        whiteSpace: "nowrap",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                      }}
                    >
                      {pro.specialty}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Hourly Rows */}
            {HOURS.map((hour) => {
              const hourPrefix = hour.slice(0, 2);
              return (
                <div
                  key={hour}
                  style={{
                    display: "grid",
                    gridTemplateColumns: `82px repeat(${visiblePros.length}, minmax(200px, 1fr))`,
                    borderBottom: "1px solid #EEF2F6",
                  }}
                >
                  <div
                    style={{
                      padding: "14px 10px",
                      fontSize: "12px",
                      fontWeight: 600,
                      color: "#667085",
                      fontVariantNumeric: "tabular-nums",
                      textAlign: "center",
                    }}
                  >
                    {hour}
                  </div>

                  {visiblePros.map((pro) => {
                    const slotBookings = activeBookings.filter(
                      (b) =>
                        b.professional_id === pro.id &&
                        b.start_time.startsWith(hourPrefix),
                    );

                    return (
                      <div
                        key={pro.id}
                        style={{
                          padding: "8px 10px",
                          borderLeft: "1px solid #EEF2F6",
                          display: "flex",
                          flexDirection: "column",
                          gap: "6px",
                        }}
                      >
                        {slotBookings.length > 0 ? (
                          slotBookings.map((b) => {
                            const tone = cardStyleBySource(b.source);
                            return (
                              <div
                                key={b.id}
                                style={{
                                  backgroundColor: tone.bg,
                                  border: `1px solid ${tone.border}`,
                                  borderRadius: "10px",
                                  padding: "10px 12px",
                                  display: "flex",
                                  flexDirection: "column",
                                  gap: "4px",
                                }}
                              >
                                <div
                                  style={{
                                    display: "flex",
                                    justifyContent: "space-between",
                                    alignItems: "flex-start",
                                    gap: "6px",
                                  }}
                                >
                                  <strong style={{ fontSize: "13px", color: "#172033" }}>
                                    {b.service_name}
                                  </strong>
                                  <button
                                    type="button"
                                    title="Cancelar agendamento"
                                    onClick={() => void onCancelBooking(b.id)}
                                    style={{
                                      background: "none",
                                      border: "none",
                                      color: "#667085",
                                      cursor: "pointer",
                                      padding: "2px",
                                    }}
                                  >
                                    <IconX size={14} />
                                  </button>
                                </div>
                                <div
                                  style={{
                                    fontSize: "12px",
                                    color: "#475467",
                                    fontVariantNumeric: "tabular-nums",
                                  }}
                                >
                                  {b.start_time}–{b.end_time} • {b.customer_name}
                                </div>
                                <div
                                  style={{
                                    display: "flex",
                                    justifyContent: "space-between",
                                    alignItems: "center",
                                    marginTop: "2px",
                                  }}
                                >
                                  <span
                                    style={{
                                      display: "inline-flex",
                                      alignItems: "center",
                                      gap: "4px",
                                      fontSize: "11px",
                                      fontWeight: 600,
                                      color: "#475467",
                                    }}
                                  >
                                    {b.source === "agent" ? (
                                      <IconSparkles size={12} color="#B45309" />
                                    ) : null}
                                    {tone.label}
                                  </span>
                                  <StatusBadge
                                    tone={
                                      b.status === "confirmed" ? "success" : "warning"
                                    }
                                  >
                                    {formatBrl(b.price_cents)}
                                  </StatusBadge>
                                </div>
                                {onIssueInvoice ? (
                                  <div
                                    style={{
                                      marginTop: "6px",
                                      paddingTop: "6px",
                                      borderTop: "1px solid rgba(17,24,39,0.08)",
                                      display: "flex",
                                      justifyContent: "space-between",
                                      alignItems: "center",
                                    }}
                                  >
                                    {invoicedByBookingId[b.id] ? (
                                      <span
                                        style={{
                                          display: "inline-flex",
                                          alignItems: "center",
                                          gap: "4px",
                                          fontSize: "11px",
                                          fontWeight: 700,
                                          color: "#16865B",
                                          fontVariantNumeric: "tabular-nums",
                                        }}
                                      >
                                        <IconFileText size={12} color="#16865B" />
                                        NFS-e #{invoicedByBookingId[b.id]!.nfse_number}
                                      </span>
                                    ) : (
                                      <button
                                        type="button"
                                        onClick={() => void onIssueInvoice(b.id)}
                                        style={{
                                          display: "inline-flex",
                                          alignItems: "center",
                                          gap: "5px",
                                          padding: "4px 8px",
                                          borderRadius: "6px",
                                          border: "1px solid rgba(17,24,39,0.16)",
                                          backgroundColor: "#FFFFFF",
                                          color: "#172033",
                                          fontSize: "11px",
                                          fontWeight: 600,
                                          cursor: "pointer",
                                        }}
                                      >
                                        <IconFileText size={12} color="#3157D5" />
                                        Emitir NFS-e
                                      </button>
                                    )}
                                  </div>
                                ) : null}
                              </div>
                            );
                          })
                        ) : (
                          <button
                            type="button"
                            className="fs-slot-add-btn"
                            aria-label={`Agendar com ${pro.name} às ${hour}`}
                            onClick={() =>
                              setQuickBookSlot({
                                professionalId: pro.id,
                                startTime: hour,
                              })
                            }
                          >
                            <IconPlus size={16} />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
