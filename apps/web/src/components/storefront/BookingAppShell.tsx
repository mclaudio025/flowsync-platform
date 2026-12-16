"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  REVIEW_PRAISE_TAGS,
  type BookingRecord,
  type BusinessIndication,
  type FeaturedTier,
  type IndicationsSummary,
  type PaymentHandoff,
  type PaymentMethodPreference,
  type Professional,
  type ServiceItem,
  type ServiceMode,
  type StorefrontThemePreset,
  type TimeSlot,
} from "@flowsync/shared-types";
import {
  BadgeCheck,
  Briefcase,
  Calendar,
  Check,
  Clock,
  Copy,
  CreditCard,
  Home,
  Lock,
  Map as MapIcon,
  MapPin,
  MessageCircle,
  PawPrint,
  Scissors,
  Shield,
  Star,
  ThumbsUp,
  User,
  Video,
  X,
} from "lucide-react";
import { CategoryIcon } from "@/components/CategoryIcon";
import { PwaInstallPrompt } from "@/components/PwaInstallPrompt";
import { ApiClientError, platformApi } from "@/lib/api-client";
import { inferCategorySlugForBusiness } from "@/lib/directory";
import "./storefront.css";

export type ServiceAttendanceMode = "presencial" | "online" | "domicilio";

interface BookingAppShellProps {
  slug: string;
  displayName: string;
  shortName: string;
  description: string;
  address: string;
  phone?: string;
  neighborhood?: string | null;
  serviceNeighborhoods?: string[];
  hideExactAddress?: boolean;
  visitFeeLabel?: string | null;
  availableThisWeek?: boolean;
  isolateStorefront?: boolean;
  serviceMode?: ServiceMode;
  featuredTier?: FeaturedTier;
  indicationsCount?: number;
  ratingAvg?: number;
  highlightQuote?: string | null;
  logoUrl?: string | null;
  galleryPhotos?: string[];
  openingHours: string[];
  brandPrimary: string;
  themePreset: StorefrontThemePreset;
  businessCategory?: string;
  professionalCredential?: string;
  serviceModes?: ServiceAttendanceMode[];
  pwaEnabled: boolean;
  showAdminButton?: boolean;
  initialServices: ServiceItem[];
  initialProfessionals: Professional[];
}

type AppTab = "home" | "services" | "book" | "my_bookings";

interface SavedBookingReceipt {
  booking: BookingRecord;
  payment_handoff?: PaymentHandoff;
}

const MY_BOOKINGS_STORAGE_KEY = "flowsync_customer_bookings_v1";

function formatBrl(cents: number): string {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(cents / 100);
}

function formatOpeningHoursPtBr(hours: string[]): string {
  const dayMap: Record<string, string> = {
    Mo: "Seg",
    Tu: "Ter",
    We: "Qua",
    Th: "Qui",
    Fr: "Sex",
    Sa: "Sáb",
    Su: "Dom",
  };
  return hours
    .map((entry) =>
      entry
        .replace(/\b(Mo|Tu|We|Th|Fr|Sa|Su)-(Mo|Tu|We|Th|Fr|Sa|Su)\b/g, (_, a: string, b: string) => `${dayMap[a] ?? a} a ${dayMap[b] ?? b}`)
        .replace(/\b(Mo|Tu|We|Th|Fr|Sa|Su)\b/g, (d) => dayMap[d] ?? d)
        .replace(/(\d{2}:\d{2})-(\d{2}:\d{2})/g, "$1 às $2"),
    )
    .join(" • ");
}

function getNextDays(count = 7): Array<{ iso: string; weekday: string; day: string; month: string }> {
  const days: Array<{ iso: string; weekday: string; day: string; month: string }> = [];
  const base = new Date();
  for (let i = 0; i < count; i += 1) {
    const d = new Date(base);
    d.setDate(base.getDate() + i);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const dayNum = String(d.getDate()).padStart(2, "0");
    days.push({
      iso: `${y}-${m}-${dayNum}`,
      weekday: d
        .toLocaleDateString("pt-BR", { weekday: "short" })
        .replace(".", "")
        .slice(0, 3),
      day: dayNum,
      month: d
        .toLocaleDateString("pt-BR", { month: "short" })
        .replace(".", ""),
    });
  }
  return days;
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
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.62 ? "#161614" : "#FFFFFF";
}

function hexToSoftTint(hex: string, alpha = 0.12): string {
  const clean = hex.replace("#", "").trim();
  if (clean.length !== 6) return `rgba(21, 127, 86, ${alpha})`;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  if ([r, g, b].some((n) => Number.isNaN(n))) return `rgba(21, 127, 86, ${alpha})`;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function getThemePalette(preset: StorefrontThemePreset, brandPrimary: string) {
  if (preset === "classic_light" || preset === "modern_blue") {
    const accent = brandPrimary || "#157F56";
    return {
      isDark: false,
      canvas: "#F7F6F2",
      surface: "#FFFFFF",
      surfaceAlt: "#F0EFEA",
      border: "#E4E1D8",
      ink: "#161614",
      inkMuted: "#5B584F",
      inkSoft: "#858075",
      accent,
      accentText: getContrastText(accent),
      accentSoft: hexToSoftTint(accent, 0.11),
      accentBorder: hexToSoftTint(accent, 0.28),
      headerBg: "rgba(247, 246, 242, 0.94)",
      navBg: "rgba(255, 255, 255, 0.96)",
    };
  }
  const accent = brandPrimary || "#C99746";
  return {
    isDark: true,
    canvas: "#121210",
    surface: "#1A1A18",
    surfaceAlt: "#232320",
    border: "#2E2E2A",
    ink: "#F4F3EE",
    inkMuted: "#A19E94",
    inkSoft: "#78756C",
    accent,
    accentText: getContrastText(accent),
    accentSoft: hexToSoftTint(accent, 0.18),
    accentBorder: hexToSoftTint(accent, 0.36),
    headerBg: "rgba(18, 18, 16, 0.94)",
    navBg: "rgba(22, 22, 20, 0.96)",
  };
}

export function BookingAppShell(props: BookingAppShellProps) {
  const isPetStore = props.businessCategory === "PetStore";
  const isLiberalPro =
    props.businessCategory === "LegalService" ||
    props.businessCategory === "MedicalClinic" ||
    props.businessCategory === "Dentist";
  const isServicePro = props.businessCategory === "ProfessionalService";
  const categorySlug = inferCategorySlugForBusiness({
    business_category: props.businessCategory ?? "LocalBusiness",
    display_name: props.displayName,
    description: props.description,
  });

  const BrandIcon = isPetStore
    ? PawPrint
    : props.businessCategory === "LegalService" || isServicePro
      ? Briefcase
      : props.businessCategory === "MedicalClinic" ||
          props.businessCategory === "Dentist"
        ? Shield
        : Scissors;

  const availableModes = props.serviceModes ?? [];
  const palette = getThemePalette(props.themePreset, props.brandPrimary);
  const upcomingDays = useMemo(() => getNextDays(7), []);

  const [activeTab, setActiveTab] = useState<AppTab>("home");
  const [selectedCategory, setSelectedCategory] = useState<string>("Todos");
  const [selectedServiceId, setSelectedServiceId] = useState<string>(
    props.initialServices[0]?.id ?? "",
  );
  const [selectedProId, setSelectedProId] = useState<string>(
    props.initialProfessionals[0]?.id ?? "",
  );
  const [selectedDate, setSelectedDate] = useState<string>(
    upcomingDays[0]?.iso ?? "",
  );
  const [slots, setSlots] = useState<TimeSlot[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [selectedTime, setSelectedTime] = useState<string>("");

  // Customer checkout form
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [petName, setPetName] = useState("");
  const [petDetails, setPetDetails] = useState("Porte Pequeno (até 10kg)");
  const [petAlerts, setPetAlerts] = useState("");
  const [pixCopied, setPixCopied] = useState(false);
  const [managingBookingId, setManagingBookingId] = useState<string | null>(null);
  const [manageFeedback, setManageFeedback] = useState<string | null>(null);
  const [attendanceMode, setAttendanceMode] = useState<ServiceAttendanceMode>(
    availableModes[0] ?? "presencial",
  );
  const [paymentMethod, setPaymentMethod] =
    useState<PaymentMethodPreference>("pay_on_site");
  const [submitting, setSubmitting] = useState(false);
  const [bookingError, setBookingError] = useState<string | null>(null);
  const [latestReceipt, setLatestReceipt] =
    useState<SavedBookingReceipt | null>(null);
  const [savedBookings, setSavedBookings] = useState<SavedBookingReceipt[]>([]);

  // Indica+ Neighbor Indication & Quick WhatsApp Quote state
  const [indCount, setIndCount] = useState(props.indicationsCount ?? 0);
  const [indRatingAvg, setIndRatingAvg] = useState(props.ratingAvg ?? 0);
  const [indHighlightQuote, setIndHighlightQuote] = useState(
    props.highlightQuote ?? null,
  );
  const [showIndicateModal, setShowIndicateModal] = useState(false);
  const [indName, setIndName] = useState("");
  const [indPhone, setIndPhone] = useState("");
  const [indNeighborhood, setIndNeighborhood] = useState("");
  const [indStars, setIndStars] = useState(5);
  const [indTags, setIndTags] = useState<string[]>(["Pontual"]);
  const [indComment, setIndComment] = useState("");
  const [indSending, setIndSending] = useState(false);
  const [indMsg, setIndMsg] = useState<string | null>(null);
  const [publicIndications, setPublicIndications] = useState<BusinessIndication[]>([]);
  const [indSummary, setIndSummary] = useState<IndicationsSummary | null>(null);

  const [showQuoteModal, setShowQuoteModal] = useState(false);
  const [quoteNeighborhood, setQuoteNeighborhood] = useState("");
  const [quoteDetails, setQuoteDetails] = useState("");
  const [quoteNeedsVisit, setQuoteNeedsVisit] = useState<"sim" | "nao">("sim");
  const [lightboxPhoto, setLightboxPhoto] = useState<string | null>(null);

  const whatsappDigits = useMemo(() => {
    const digits = (props.phone ?? "").replace(/\D/g, "");
    if (!digits) return "";
    return digits.startsWith("55") ? digits : `55${digits}`;
  }, [props.phone]);

  const canQuickQuote =
    Boolean(whatsappDigits) &&
    (props.serviceMode === "quote" || props.serviceMode === "both");

  useEffect(() => {
    let cancelled = false;
    platformApi
      .listBusinessIndications(props.slug, 15)
      .then((res) => {
        if (!cancelled) {
          setPublicIndications(res.indications);
          setIndSummary(res.summary);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [props.slug]);

  async function handleSubmitStorefrontIndication(e: React.FormEvent) {
    e.preventDefault();
    if (!indName.trim() || !indPhone.trim()) return;
    setIndSending(true);
    setIndMsg(null);
    try {
      const res = await platformApi.addBusinessIndication(props.slug, {
        author_name: indName.trim(),
        author_phone: indPhone.trim(),
        author_neighborhood: indNeighborhood.trim() || null,
        rating: indStars,
        tags: indTags,
        comment: indComment.trim() || null,
      });
      setIndCount(res.indications_count);
      setIndRatingAvg(res.rating_avg);
      setIndHighlightQuote(res.highlight_quote);
      platformApi
        .listBusinessIndications(props.slug, 15)
        .then((fresh) => {
          setPublicIndications(fresh.indications);
          setIndSummary(fresh.summary);
        })
        .catch(() => {});
      setIndMsg("Indicação verificada! Obrigado por recomendar.");
      setTimeout(() => {
        setShowIndicateModal(false);
        setIndName("");
        setIndPhone("");
        setIndNeighborhood("");
        setIndStars(5);
        setIndTags(["Pontual"]);
        setIndComment("");
        setIndMsg(null);
      }, 1100);
    } catch (err) {
      setIndMsg(
        err instanceof Error ? err.message : "Não foi possível enviar agora.",
      );
    } finally {
      setIndSending(false);
    }
  }

  function handleSendStorefrontQuote(e: React.FormEvent) {
    e.preventDefault();
    if (!whatsappDigits) return;
    void platformApi.recordWhatsappContactClick(props.slug).catch(() => {});
    const lines = [
      `Olá, ${props.displayName}! Encontrei seu perfil no FlowSyncApps e gostaria de pedir um orçamento.`,
      quoteNeighborhood.trim() ? `• Bairro: ${quoteNeighborhood.trim()}` : null,
      quoteDetails.trim() ? `• Serviço / Defeito: ${quoteDetails.trim()}` : null,
      `• Precisa de visita ou retirada em domicílio? ${quoteNeedsVisit === "sim" ? "Sim" : "Não"}`,
    ].filter(Boolean);
    window.open(
      `https://wa.me/${whatsappDigits}?text=${encodeURIComponent(lines.join("\n"))}`,
      "_blank",
      "noopener,noreferrer",
    );
    setShowQuoteModal(false);
    setQuoteNeighborhood("");
    setQuoteDetails("");
  }

  const categories = useMemo(() => {
    const set = new Set<string>(["Todos"]);
    for (const s of props.initialServices) {
      set.add(s.category);
    }
    return Array.from(set);
  }, [props.initialServices]);

  const filteredServices = useMemo(
    () =>
      selectedCategory === "Todos"
        ? props.initialServices
        : props.initialServices.filter((s) => s.category === selectedCategory),
    [props.initialServices, selectedCategory],
  );

  const selectedService = props.initialServices.find(
    (s) => s.id === selectedServiceId,
  );
  const selectedPro = props.initialProfessionals.find(
    (p) => p.id === selectedProId,
  );

  useEffect(() => {
    try {
      const raw = localStorage.getItem(MY_BOOKINGS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as SavedBookingReceipt[];
        if (Array.isArray(parsed)) setSavedBookings(parsed);
      }
    } catch {
      // Ignore invalid local storage
    }
  }, []);

  useEffect(() => {
    if (!selectedServiceId || !selectedDate) return;
    let cancelled = false;
    setLoadingSlots(true);
    setSelectedTime("");
    setBookingError(null);

    platformApi
      .getPublicAvailability(props.slug, {
        date: selectedDate,
        serviceId: selectedServiceId,
        professionalId: selectedProId || undefined,
      })
      .then((res) => {
        if (!cancelled) setSlots(res.slots);
      })
      .catch(() => {
        // Offline / API stopped fallback so preview stays testable
        if (!cancelled) {
          const fallbackTimes = [
            "09:00",
            "10:00",
            "11:00",
            "14:00",
            "15:00",
            "16:30",
            "17:30",
          ];
          setSlots(
            fallbackTimes.map((t) => ({
              time: t,
              starts_at: `${selectedDate}T${t}:00.000Z`,
              ends_at: `${selectedDate}T${t}:00.000Z`,
              professional_id:
                selectedProId || props.initialProfessionals[0]?.id || "",
              professional_name:
                selectedPro?.name ||
                props.initialProfessionals[0]?.name ||
                "Especialista",
              available: true,
            })),
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingSlots(false);
      });

    return () => {
      cancelled = true;
    };
  }, [
    props.slug,
    props.initialProfessionals,
    selectedDate,
    selectedProId,
    selectedPro?.name,
    selectedServiceId,
  ]);

  const uniqueTimeSlots = useMemo(() => {
    const map = new Map<string, TimeSlot>();
    for (const slot of slots) {
      const existing = map.get(slot.time);
      if (!existing || (!existing.available && slot.available)) {
        map.set(slot.time, slot);
      }
    }
    return Array.from(map.values()).sort((a, b) => a.time.localeCompare(b.time));
  }, [slots]);

  async function handleConfirmBooking(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedServiceId || !selectedDate || !selectedTime) {
      setBookingError("Escolha um serviço, data e horário disponível.");
      return;
    }

    setSubmitting(true);
    setBookingError(null);
    try {
      const noteParts: string[] = [];
      if (isPetStore && petName.trim()) {
        const alertSuffix = petAlerts.trim() ? ` • Alertas: ${petAlerts.trim()}` : "";
        noteParts.push(`Pet: ${petName.trim()} • ${petDetails}${alertSuffix}`);
      }
      if (availableModes.length > 0) {
        const modeLabel =
          attendanceMode === "online"
            ? "Atendimento Online (Vídeo)"
            : attendanceMode === "domicilio"
              ? "Atendimento em Domicílio"
              : "Atendimento Presencial";
        noteParts.push(modeLabel);
      }

      const result = await platformApi.createPublicBooking(props.slug, {
        service_id: selectedServiceId,
        professional_id: selectedProId || undefined,
        date: selectedDate,
        start_time: selectedTime,
        customer_name:
          isPetStore && petName.trim()
            ? `${customerName.trim()} (Pet: ${petName.trim()})`
            : customerName,
        customer_phone: customerPhone,
        payment_method: paymentMethod,
        notes: noteParts.length > 0 ? noteParts.join(" | ") : undefined,
      });

      const receipt: SavedBookingReceipt = {
        booking: result.booking,
        payment_handoff: result.payment_handoff,
      };
      setLatestReceipt(receipt);
      setSavedBookings((prev) => {
        const next = [receipt, ...prev].slice(0, 15);
        try {
          localStorage.setItem(MY_BOOKINGS_STORAGE_KEY, JSON.stringify(next));
        } catch {
          // Ignore quota errors
        }
        return next;
      });
      setCustomerName("");
      setCustomerPhone("");
      setPetName("");
      setPetAlerts("");
      setSelectedTime("");
      setActiveTab("my_bookings");
    } catch (err) {
      if (err instanceof ApiClientError) {
        setBookingError(err.message);
      } else {
        setBookingError(
          "Não foi possível conectar ao servidor agora. Tente novamente em instantes.",
        );
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handleManageBooking(
    booking: BookingRecord,
    mode: "cancel" | "reschedule",
  ) {
    setManagingBookingId(booking.id);
    setManageFeedback(null);
    try {
      await platformApi.cancelPublicBooking(
        props.slug,
        booking.id,
        booking.customer_phone,
      );
    } catch {
      // Even in offline demo preview, update local list gracefully
    } finally {
      setSavedBookings((prev) => {
        const next = prev.map((item) =>
          item.booking.id === booking.id
            ? { ...item, booking: { ...item.booking, status: "cancelled" as const } }
            : item,
        );
        try {
          localStorage.setItem(MY_BOOKINGS_STORAGE_KEY, JSON.stringify(next));
        } catch {
          // Ignore quota errors
        }
        return next;
      });
      if (latestReceipt?.booking.id === booking.id) {
        setLatestReceipt(null);
      }
      setManagingBookingId(null);

      if (mode === "reschedule") {
        setSelectedServiceId(booking.service_id);
        setSelectedProId(booking.professional_id);
        setCustomerName(booking.customer_name.replace(/\s*\(Pet:[^)]+\)\s*$/, ""));
        setCustomerPhone(booking.customer_phone);
        setActiveTab("book");
      } else {
        setManageFeedback(
          `Horário de ${booking.date} às ${booking.start_time} cancelado com sucesso.`,
        );
      }
    }
  }

  return (
    <div
      className="fs-sf-root"
      style={{
        backgroundColor: palette.canvas,
        color: palette.ink,
      }}
    >
      {/* Top App Header */}
      <header
        className="fs-sf-header"
        style={{
          borderBottom: `1px solid ${palette.border}`,
          backgroundColor: palette.headerBg,
        }}
      >
        <div
          style={{
            maxWidth: "920px",
            margin: "0 auto",
            padding: "12px 20px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "12px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "12px", minWidth: 0, flex: 1 }}>
            <div
              style={{
                width: "40px",
                height: "40px",
                borderRadius: "10px",
                overflow: "hidden",
                backgroundColor: props.logoUrl ? palette.surfaceAlt : palette.accent,
                border: props.logoUrl ? `1px solid ${palette.border}` : "none",
                color: palette.accentText,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
              }}
            >
              {props.logoUrl ? (
                <img
                  src={props.logoUrl}
                  alt={props.displayName}
                  style={{ width: "100%", height: "100%", objectFit: "cover" }}
                />
              ) : (
                <CategoryIcon slug={categorySlug} size={18} color={palette.accentText} strokeWidth={1.8} />
              )}
            </div>
            <div style={{ minWidth: 0, flex: 1 }}>
              <div style={{ display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap" }}>
                <h1
                  style={{
                    margin: 0,
                    fontFamily: "var(--fs-font-display)",
                    fontSize: "16px",
                    fontWeight: 600,
                    letterSpacing: "-0.02em",
                    lineHeight: 1.25,
                  }}
                >
                  {props.displayName}
                </h1>
                {props.professionalCredential ? (
                  <span
                    style={{
                      padding: "2px 8px",
                      borderRadius: "6px",
                      border: `1px solid ${palette.border}`,
                      backgroundColor: palette.surfaceAlt,
                      color: palette.inkMuted,
                      fontSize: "11px",
                      fontWeight: 500,
                      whiteSpace: "nowrap",
                    }}
                  >
                    {props.professionalCredential}
                  </span>
                ) : null}
              </div>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "5px",
                  fontSize: "12px",
                  color: palette.inkMuted,
                  marginTop: "2px",
                  lineHeight: 1.35,
                }}
              >
                <MapPin size={12} color={palette.inkMuted} strokeWidth={1.75} style={{ flexShrink: 0 }} />
                <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {props.address}
                </span>
              </div>
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "8px", flexShrink: 0 }}>
            <PwaInstallPrompt
              appName={props.shortName}
              enabled={props.pwaEnabled}
              accentColor={palette.accent}
              accentText={palette.accentText}
            />
            {props.showAdminButton ? (
              <Link
                href="/admin"
                style={{
                  padding: "8px 12px",
                  borderRadius: "8px",
                  border: `1px solid ${palette.border}`,
                  backgroundColor: palette.surface,
                  color: palette.ink,
                  textDecoration: "none",
                  fontSize: "12px",
                  fontWeight: 600,
                  whiteSpace: "nowrap",
                }}
              >
                Admin
              </Link>
            ) : null}
          </div>
        </div>
      </header>

      <main
        style={{
          maxWidth: "920px",
          margin: "0 auto",
          padding: "24px 20px 36px",
        }}
      >
        {/* HOME / HERO + FEATURED */}
        {activeTab === "home" ? (
          <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
            <section
              className="fs-sf-card fs-sf-hero-card"
              style={{
                backgroundColor: palette.surface,
                border: `1px solid ${palette.border}`,
                padding: "28px 24px",
                display: "flex",
                flexDirection: "column",
                gap: "16px",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                {indCount > 0 ? (
                  <span
                    className="fs-tabular"
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "5px",
                      fontSize: "12px",
                      fontWeight: 600,
                      padding: "4px 10px",
                      borderRadius: "6px",
                      backgroundColor: "rgba(21, 127, 86, 0.12)",
                      border: "1px solid rgba(21, 127, 86, 0.25)",
                      color: "#157F56",
                    }}
                  >
                    <Star size={12} fill="#B45309" color="#B45309" strokeWidth={1.5} />
                    Indicado por vizinhos · {(indRatingAvg || 5).toFixed(1)} ({indCount})
                  </span>
                ) : null}

                {props.visitFeeLabel ? (
                  <span
                    style={{
                      fontSize: "12px",
                      fontWeight: 500,
                      padding: "4px 10px",
                      borderRadius: "6px",
                      backgroundColor: palette.surfaceAlt,
                      border: `1px solid ${palette.border}`,
                      color: palette.inkMuted,
                    }}
                  >
                    {props.visitFeeLabel}
                  </span>
                ) : null}

                {props.availableThisWeek !== false ? (
                  <span
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "4px",
                      fontSize: "12px",
                      fontWeight: 500,
                      color: "#157F56",
                    }}
                  >
                    <Check size={13} strokeWidth={2} />
                    Disponível esta semana
                  </span>
                ) : null}

                {/* One-way shielding: Pro/isolated storefronts NEVER leak customers back to the competitors map */}
                {!props.isolateStorefront && props.featuredTier !== "featured" ? (
                  <Link
                    href="/profissionais"
                    style={{
                      marginLeft: "auto",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "5px",
                      fontSize: "12px",
                      fontWeight: 500,
                      color: palette.inkMuted,
                      textDecoration: "none",
                    }}
                  >
                    <MapIcon size={14} strokeWidth={1.7} />
                    Ver no mapa
                  </Link>
                ) : null}
              </div>

              <h2
                style={{
                  margin: 0,
                  fontFamily: "var(--fs-font-display)",
                  fontSize: "clamp(24px, 3.8vw, 34px)",
                  fontWeight: 600,
                  letterSpacing: "-0.03em",
                  lineHeight: 1.12,
                  maxWidth: "24ch",
                }}
              >
                {props.serviceMode === "quote"
                  ? "Peça seu orçamento rápido direto pelo WhatsApp"
                  : isPetStore
                    ? "Reserve o banho e tosa do seu pet em menos de 1 minuto"
                    : props.serviceModes?.includes("domicilio") &&
                        !props.serviceModes?.includes("online")
                      ? "Agende seu atendimento em domicílio em menos de 1 minuto"
                      : props.businessCategory === "ProfessionalService"
                        ? "Agende seu atendimento em menos de 1 minuto"
                        : isLiberalPro
                          ? "Agende sua consulta presencial ou online em menos de 1 minuto"
                          : "Reserve seu próximo horário em menos de 1 minuto"}
              </h2>
              <p
                style={{
                  margin: 0,
                  fontSize: "15px",
                  color: palette.inkMuted,
                  lineHeight: 1.6,
                  maxWidth: "56ch",
                }}
              >
                {props.description} Atendimento: {formatOpeningHoursPtBr(props.openingHours)}.
              </p>

              {indHighlightQuote ? (
                <div
                  style={{
                    padding: "10px 14px",
                    borderRadius: "8px",
                    borderLeft: `2px solid ${palette.accent}`,
                    backgroundColor: palette.surfaceAlt,
                    fontSize: "13px",
                    color: palette.ink,
                    lineHeight: 1.5,
                  }}
                >
                  &ldquo;{indHighlightQuote}&rdquo;
                </div>
              ) : null}

              {(props.serviceNeighborhoods?.length ?? 0) > 0 ? (
                <div style={{ display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap", fontSize: "12px", color: palette.inkMuted }}>
                  <strong style={{ color: palette.ink, fontWeight: 600 }}>Bairros atendidos:</strong>
                  {props.serviceNeighborhoods!.map((nb) => (
                    <span
                      key={nb}
                      style={{
                        padding: "3px 8px",
                        borderRadius: "6px",
                        border: `1px solid ${palette.border}`,
                        backgroundColor: palette.surfaceAlt,
                      }}
                    >
                      {nb}
                    </span>
                  ))}
                </div>
              ) : null}

              <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", paddingTop: "4px" }}>
                {canQuickQuote ? (
                  <button
                    type="button"
                    onClick={() => setShowQuoteModal(true)}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "8px",
                      flex: "1 1 180px",
                      padding: "12px 18px",
                      borderRadius: "10px",
                      border: "none",
                      backgroundColor: "#157F56",
                      color: "#FFFFFF",
                      fontSize: "14px",
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
                  >
                    <MessageCircle size={16} strokeWidth={1.75} />
                    Pedir orçamento no WhatsApp
                  </button>
                ) : null}
                {props.serviceMode !== "quote" ? (
                  <button
                    type="button"
                    data-agent-action="start-booking"
                    onClick={() => setActiveTab("book")}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "8px",
                      flex: "1 1 170px",
                      padding: "12px 18px",
                      borderRadius: "10px",
                      border: "none",
                      backgroundColor: palette.accent,
                      color: palette.accentText,
                      fontSize: "14px",
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
                  >
                    <Calendar size={16} color={palette.accentText} strokeWidth={1.75} />
                    Agendar agora
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={() => {
                    setShowIndicateModal(true);
                    setIndMsg(null);
                  }}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "6px",
                    flex: "0 1 auto",
                    padding: "12px 16px",
                    borderRadius: "10px",
                    border: `1px solid ${palette.border}`,
                    backgroundColor: "transparent",
                    color: palette.ink,
                    fontSize: "14px",
                    fontWeight: 500,
                    cursor: "pointer",
                  }}
                >
                  <ThumbsUp size={15} strokeWidth={1.75} />
                  Indicar
                </button>
              </div>

              {/* Modals for Indicar & Quick WhatsApp Quote */}
              {showIndicateModal ? (
                <div
                  role="dialog"
                  aria-modal="true"
                  style={{
                    position: "fixed",
                    inset: 0,
                    zIndex: 1000,
                    backgroundColor: "rgba(22, 22, 20, 0.56)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    padding: "16px",
                  }}
                  onClick={() => setShowIndicateModal(false)}
                >
                  <div
                    onClick={(e) => e.stopPropagation()}
                    style={{
                      width: "100%",
                      maxWidth: "420px",
                      borderRadius: "16px",
                      backgroundColor: palette.surface,
                      border: `1px solid ${palette.border}`,
                      padding: "24px",
                      color: palette.ink,
                      display: "grid",
                      gap: "14px",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <strong style={{ fontFamily: "var(--fs-font-display)", fontSize: "17px", fontWeight: 600 }}>
                        Indicar {props.displayName}
                      </strong>
                      <button
                        type="button"
                        onClick={() => setShowIndicateModal(false)}
                        aria-label="Fechar"
                        style={{ background: "transparent", border: "none", color: palette.inkMuted, cursor: "pointer", padding: "4px" }}
                      >
                        <X size={18} strokeWidth={1.75} />
                      </button>
                    </div>
                    <form onSubmit={handleSubmitStorefrontIndication} style={{ display: "grid", gap: "10px" }}>
                      <div style={{ display: "flex", gap: "4px" }}>
                        {[1, 2, 3, 4, 5].map((s) => (
                          <button
                            key={s}
                            type="button"
                            onClick={() => setIndStars(s)}
                            aria-label={`${s} estrelas`}
                            style={{
                              background: "transparent",
                              border: "none",
                              cursor: "pointer",
                              padding: "4px",
                            }}
                          >
                            <Star
                              size={22}
                              fill={s <= indStars ? "#B45309" : "transparent"}
                              color={s <= indStars ? "#B45309" : palette.border}
                              strokeWidth={1.65}
                            />
                          </button>
                        ))}
                      </div>
                      <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                        {REVIEW_PRAISE_TAGS.map((tag) => {
                          const active = indTags.includes(tag);
                          return (
                            <button
                              key={tag}
                              type="button"
                              onClick={() =>
                                setIndTags((prev) =>
                                  prev.includes(tag)
                                    ? prev.filter((t) => t !== tag)
                                    : [...prev, tag].slice(0, 5),
                                )
                              }
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "4px",
                                padding: "5px 10px",
                                borderRadius: "999px",
                                border: active
                                  ? "1px solid #157F56"
                                  : `1px solid ${palette.border}`,
                                backgroundColor: active
                                  ? "rgba(21, 127, 86, 0.12)"
                                  : palette.surfaceAlt,
                                color: active ? "#157F56" : palette.inkMuted,
                                fontSize: "12px",
                                fontWeight: active ? 600 : 500,
                                cursor: "pointer",
                              }}
                            >
                              {active && <Check size={12} strokeWidth={2} />}
                              {tag}
                            </button>
                          );
                        })}
                      </div>
                      <input
                        type="text"
                        required
                        minLength={2}
                        value={indName}
                        onChange={(e) => setIndName(e.target.value)}
                        placeholder="Seu nome"
                        style={{
                          padding: "10px 12px",
                          borderRadius: "10px",
                          border: `1px solid ${palette.border}`,
                          backgroundColor: palette.surfaceAlt,
                          color: palette.ink,
                          fontSize: "14px",
                        }}
                      />
                      <div>
                        <input
                          type="tel"
                          required
                          value={indPhone}
                          onChange={(e) => setIndPhone(e.target.value)}
                          placeholder="Seu WhatsApp com DDD"
                          style={{
                            width: "100%",
                            boxSizing: "border-box",
                            padding: "10px 12px",
                            borderRadius: "10px",
                            border: `1px solid ${palette.border}`,
                            backgroundColor: palette.surfaceAlt,
                            color: palette.ink,
                            fontSize: "14px",
                          }}
                        />
                        <span
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "5px",
                            fontSize: "11px",
                            color: palette.inkMuted,
                            marginTop: "5px",
                          }}
                        >
                          <Lock size={11} strokeWidth={1.75} />
                          Usado apenas como antifraude (1 indicação por número). Nunca fica público.
                        </span>
                      </div>
                      <input
                        type="text"
                        value={indNeighborhood}
                        onChange={(e) => setIndNeighborhood(e.target.value)}
                        placeholder="Seu bairro (opcional)"
                        style={{
                          padding: "10px 12px",
                          borderRadius: "10px",
                          border: `1px solid ${palette.border}`,
                          backgroundColor: palette.surfaceAlt,
                          color: palette.ink,
                          fontSize: "14px",
                        }}
                      />
                      <textarea
                        rows={2}
                        value={indComment}
                        onChange={(e) => setIndComment(e.target.value)}
                        placeholder="Conte em uma frase como foi o atendimento"
                        style={{
                          padding: "10px 12px",
                          borderRadius: "10px",
                          border: `1px solid ${palette.border}`,
                          backgroundColor: palette.surfaceAlt,
                          color: palette.ink,
                          fontSize: "14px",
                          resize: "none",
                        }}
                      />
                      {indMsg ? (
                        <div style={{ fontSize: "13px", color: "#157F56", fontWeight: 500 }}>{indMsg}</div>
                      ) : null}
                      <button
                        type="submit"
                        disabled={indSending}
                        style={{
                          padding: "11px 16px",
                          borderRadius: "10px",
                          border: "none",
                          backgroundColor: "#157F56",
                          color: "#FFFFFF",
                          fontWeight: 600,
                          fontSize: "14px",
                          cursor: indSending ? "wait" : "pointer",
                        }}
                      >
                        {indSending ? "Enviando..." : "Confirmar indicação"}
                      </button>
                    </form>
                  </div>
                </div>
              ) : null}

              {showQuoteModal ? (
                <div
                  role="dialog"
                  aria-modal="true"
                  style={{
                    position: "fixed",
                    inset: 0,
                    zIndex: 1000,
                    backgroundColor: "rgba(22, 22, 20, 0.56)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    padding: "16px",
                  }}
                  onClick={() => setShowQuoteModal(false)}
                >
                  <div
                    onClick={(e) => e.stopPropagation()}
                    style={{
                      width: "100%",
                      maxWidth: "420px",
                      borderRadius: "16px",
                      backgroundColor: palette.surface,
                      border: `1px solid ${palette.border}`,
                      padding: "24px",
                      color: palette.ink,
                      display: "grid",
                      gap: "14px",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <strong style={{ fontFamily: "var(--fs-font-display)", fontSize: "17px", fontWeight: 600 }}>
                        Orçamento no WhatsApp
                      </strong>
                      <button
                        type="button"
                        onClick={() => setShowQuoteModal(false)}
                        aria-label="Fechar"
                        style={{ background: "transparent", border: "none", color: palette.inkMuted, cursor: "pointer", padding: "4px" }}
                      >
                        <X size={18} strokeWidth={1.75} />
                      </button>
                    </div>
                    <form onSubmit={handleSendStorefrontQuote} style={{ display: "grid", gap: "10px" }}>
                      <input
                        type="text"
                        required
                        value={quoteNeighborhood}
                        onChange={(e) => setQuoteNeighborhood(e.target.value)}
                        placeholder="Seu bairro"
                        style={{
                          padding: "10px 12px",
                          borderRadius: "10px",
                          border: `1px solid ${palette.border}`,
                          backgroundColor: palette.surfaceAlt,
                          color: palette.ink,
                          fontSize: "14px",
                        }}
                      />
                      <textarea
                        rows={3}
                        required
                        value={quoteDetails}
                        onChange={(e) => setQuoteDetails(e.target.value)}
                        placeholder="Descreva o serviço ou defeito"
                        style={{
                          padding: "10px 12px",
                          borderRadius: "10px",
                          border: `1px solid ${palette.border}`,
                          backgroundColor: palette.surfaceAlt,
                          color: palette.ink,
                          fontSize: "14px",
                          resize: "none",
                        }}
                      />
                      <div style={{ display: "grid", gap: "6px", fontSize: "12px", color: palette.inkMuted }}>
                        <span>Precisa de visita ou retirada em domicílio?</span>
                        <div style={{ display: "flex", gap: "8px" }}>
                          {(["sim", "nao"] as const).map((opt) => (
                            <button
                              key={opt}
                              type="button"
                              onClick={() => setQuoteNeedsVisit(opt)}
                              style={{
                                flex: 1,
                                padding: "9px",
                                borderRadius: "8px",
                                border:
                                  quoteNeedsVisit === opt
                                    ? "1px solid #157F56"
                                    : `1px solid ${palette.border}`,
                                backgroundColor:
                                  quoteNeedsVisit === opt
                                    ? "rgba(21, 127, 86, 0.12)"
                                    : palette.surfaceAlt,
                                color: palette.ink,
                                fontWeight: 600,
                                fontSize: "12px",
                                cursor: "pointer",
                              }}
                            >
                              {opt === "sim" ? "Sim, no meu endereço" : "Não, levo até o local"}
                            </button>
                          ))}
                        </div>
                      </div>
                      <button
                        type="submit"
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          justifyContent: "center",
                          gap: "8px",
                          padding: "11px 16px",
                          borderRadius: "10px",
                          border: "none",
                          backgroundColor: "#157F56",
                          color: "#FFFFFF",
                          fontWeight: 600,
                          fontSize: "14px",
                          cursor: "pointer",
                        }}
                      >
                        <MessageCircle size={15} strokeWidth={1.75} />
                        Enviar orçamento no WhatsApp
                      </button>
                    </form>
                  </div>
                </div>
              ) : null}
            </section>

            {/* Real Portfolio / Storefront Photos (up to 3) */}
            {(props.galleryPhotos?.length ?? 0) > 0 ? (
              <section>
                <h2
                  style={{
                    margin: "0 0 12px",
                    fontFamily: "var(--fs-font-display)",
                    fontSize: "18px",
                    fontWeight: 600,
                  }}
                >
                  Fotos de trabalhos e espaço
                </h2>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(110px, 1fr))",
                    gap: "10px",
                  }}
                >
                  {props.galleryPhotos!.slice(0, 3).map((src, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setLightboxPhoto(src)}
                      style={{
                        padding: 0,
                        border: `1px solid ${palette.border}`,
                        borderRadius: "12px",
                        overflow: "hidden",
                        aspectRatio: "4 / 3",
                        backgroundColor: palette.surfaceAlt,
                        cursor: "pointer",
                      }}
                    >
                      <img
                        src={src}
                        alt={`Trabalho de ${props.displayName} ${idx + 1}`}
                        style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
                      />
                    </button>
                  ))}
                </div>
              </section>
            ) : null}

            {lightboxPhoto ? (
              <div
                role="dialog"
                aria-modal="true"
                onClick={() => setLightboxPhoto(null)}
                style={{
                  position: "fixed",
                  inset: 0,
                  zIndex: 1100,
                  backgroundColor: "rgba(22, 22, 20, 0.86)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  padding: "16px",
                }}
              >
                <img
                  src={lightboxPhoto}
                  alt="Foto ampliada"
                  style={{
                    maxWidth: "100%",
                    maxHeight: "88vh",
                    borderRadius: "12px",
                    objectFit: "contain",
                  }}
                />
              </div>
            ) : null}

            {/* Specialists Strip */}
            <section>
              <h2
                style={{
                  margin: "0 0 12px",
                  fontFamily: "var(--fs-font-display)",
                  fontSize: "18px",
                  fontWeight: 600,
                }}
              >
                {isPetStore
                  ? "Equipe de atendimento pet"
                  : isLiberalPro || isServicePro
                    ? "Profissional responsável"
                    : "Especialistas"}
              </h2>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                  gap: "12px",
                }}
              >
                {props.initialProfessionals.map((pro) => (
                  <button
                    key={pro.id}
                    type="button"
                    className="fs-sf-card fs-sf-interactive"
                    onClick={() => {
                      setSelectedProId(pro.id);
                      setActiveTab("book");
                    }}
                    style={{
                      textAlign: "left",
                      backgroundColor: palette.surface,
                      border: `1px solid ${
                        selectedProId === pro.id ? palette.accent : palette.border
                      }`,
                      padding: "16px",
                      display: "flex",
                      alignItems: "center",
                      gap: "12px",
                      cursor: "pointer",
                      color: palette.ink,
                    }}
                  >
                    <div
                      style={{
                        width: "44px",
                        height: "44px",
                        borderRadius: "10px",
                        backgroundColor: pro.avatar_color,
                        color: getContrastText(pro.avatar_color),
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontFamily: "var(--fs-font-display)",
                        fontWeight: 600,
                        fontSize: "15px",
                        flexShrink: 0,
                      }}
                    >
                      {initials(pro.name)}
                    </div>
                    <div>
                      <div style={{ fontFamily: "var(--fs-font-display)", fontWeight: 600, fontSize: "15px" }}>
                        {pro.name}
                      </div>
                      <div
                        style={{
                          fontSize: "12px",
                          color: palette.inkMuted,
                          marginTop: "2px",
                        }}
                      >
                        {pro.specialty}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </section>

            {/* Quick Services List */}
            <section>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "baseline",
                  marginBottom: "12px",
                }}
              >
                <h2
                  style={{
                    margin: 0,
                    fontFamily: "var(--fs-font-display)",
                    fontSize: "18px",
                    fontWeight: 600,
                  }}
                >
                  Serviços em destaque
                </h2>
                <button
                  type="button"
                  onClick={() => setActiveTab("services")}
                  style={{
                    background: "none",
                    border: "none",
                    color: palette.accent,
                    fontSize: "13px",
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  Ver catálogo completo
                </button>
              </div>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
                  gap: "12px",
                }}
              >
                {props.initialServices.slice(0, 4).map((service) => (
                  <article
                    key={service.id}
                    data-service-id={service.id}
                    className="fs-sf-card"
                    style={{
                      backgroundColor: palette.surface,
                      border: `1px solid ${palette.border}`,
                      padding: "20px",
                      display: "flex",
                      flexDirection: "column",
                      justifyContent: "space-between",
                      gap: "14px",
                    }}
                  >
                    <div>
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "flex-start",
                          gap: "12px",
                        }}
                      >
                        <h3
                          style={{
                            margin: 0,
                            fontFamily: "var(--fs-font-display)",
                            fontSize: "15px",
                            fontWeight: 600,
                          }}
                        >
                          {service.name}
                        </h3>
                        <strong
                          style={{
                            fontFamily: "var(--fs-font-mono)",
                            fontSize: "14px",
                            fontWeight: 500,
                            color: palette.ink,
                            fontVariantNumeric: "tabular-nums",
                            whiteSpace: "nowrap",
                          }}
                        >
                          {formatBrl(service.price_cents)}
                        </strong>
                      </div>
                      {service.description ? (
                        <p
                          style={{
                            margin: "6px 0 0",
                            fontSize: "13px",
                            color: palette.inkMuted,
                            lineHeight: 1.5,
                          }}
                        >
                          {service.description}
                        </p>
                      ) : null}
                    </div>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        paddingTop: "12px",
                        borderTop: `1px solid ${palette.border}`,
                      }}
                    >
                      <span
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "5px",
                          fontSize: "12px",
                          color: palette.inkMuted,
                          fontFamily: "var(--fs-font-mono)",
                          fontVariantNumeric: "tabular-nums",
                        }}
                      >
                        <Clock size={13} color={palette.inkMuted} strokeWidth={1.75} />
                        {service.duration_minutes} min
                      </span>
                      <button
                        type="button"
                        className="fs-sf-btn"
                        onClick={() => {
                          setSelectedServiceId(service.id);
                          setActiveTab("book");
                        }}
                        style={{
                          padding: "7px 14px",
                          borderRadius: "8px",
                          border: "none",
                          backgroundColor: palette.accent,
                          color: palette.accentText,
                          fontSize: "12px",
                        }}
                      >
                        Agendar
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </section>

            {/* Ratings, Star Breakdown & Verified Neighbor Reviews */}
            <section
              style={{
                backgroundColor: palette.surface,
                border: `1px solid ${palette.border}`,
                borderRadius: "16px",
                padding: "22px 20px",
                display: "grid",
                gap: "18px",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: "12px",
                  flexWrap: "wrap",
                }}
              >
                <div>
                  <h2
                    style={{
                      margin: "0 0 4px",
                      fontFamily: "var(--fs-font-display)",
                      fontSize: "18px",
                      fontWeight: 600,
                    }}
                  >
                    Avaliações e indicações de vizinhos
                  </h2>
                  <p style={{ margin: 0, fontSize: "13px", color: palette.inkMuted }}>
                    Notas reais de clientes — selo <strong style={{ color: palette.ink }}>Serviço verificado</strong> para quem avaliou pelo recibo.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setShowIndicateModal(true);
                    setIndMsg(null);
                  }}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                    padding: "9px 14px",
                    borderRadius: "8px",
                    border: "none",
                    backgroundColor: "#157F56",
                    color: "#FFFFFF",
                    fontSize: "13px",
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  <Star size={14} strokeWidth={1.75} />
                  Avaliar e indicar
                </button>
              </div>

              {indSummary && indSummary.total > 0 ? (
                <>
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "minmax(120px, auto) minmax(0, 1fr)",
                      gap: "20px",
                      alignItems: "center",
                    }}
                  >
                    <div style={{ textAlign: "center" }}>
                      <div
                        style={{
                          fontFamily: "var(--fs-font-mono)",
                          fontVariantNumeric: "tabular-nums",
                          fontSize: "34px",
                          fontWeight: 500,
                          lineHeight: 1,
                          color: palette.ink,
                        }}
                      >
                        {indSummary.rating_avg.toFixed(1)}
                      </div>
                      <div
                        style={{
                          display: "inline-flex",
                          gap: "2px",
                          marginTop: "6px",
                        }}
                      >
                        {[1, 2, 3, 4, 5].map((s) => (
                          <Star
                            key={s}
                            size={14}
                            fill={s <= Math.round(indSummary.rating_avg) ? "#B45309" : "transparent"}
                            color={s <= Math.round(indSummary.rating_avg) ? "#B45309" : palette.border}
                            strokeWidth={1.5}
                          />
                        ))}
                      </div>
                      <div className="fs-tabular" style={{ fontSize: "12px", color: palette.inkMuted, marginTop: "4px" }}>
                        {indSummary.total} {indSummary.total === 1 ? "avaliação" : "avaliações"}
                        {indSummary.verified_count > 0
                          ? ` · ${indSummary.verified_count} verificada${indSummary.verified_count === 1 ? "" : "s"}`
                          : ""}
                      </div>
                    </div>

                    <div style={{ display: "grid", gap: "6px" }}>
                      {(["5", "4", "3", "2", "1"] as const).map((starKey) => {
                        const count = indSummary.breakdown[starKey];
                        const pct = indSummary.total > 0 ? Math.round((count / indSummary.total) * 100) : 0;
                        return (
                          <div key={starKey} className="fs-tabular" style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "12px" }}>
                            <span style={{ width: "22px", color: palette.inkMuted, fontWeight: 500, fontFamily: "var(--fs-font-mono)" }}>
                              {starKey}
                            </span>
                            <div
                              style={{
                                flex: 1,
                                height: "6px",
                                borderRadius: "999px",
                                backgroundColor: palette.surfaceAlt,
                                overflow: "hidden",
                              }}
                            >
                              <div
                                style={{
                                  width: `${pct}%`,
                                  height: "100%",
                                  backgroundColor: "#B45309",
                                  borderRadius: "999px",
                                }}
                              />
                            </div>
                            <span style={{ width: "24px", textAlign: "right", color: palette.inkMuted, fontFamily: "var(--fs-font-mono)" }}>
                              {count}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {indSummary.top_tags.length > 0 ? (
                    <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                      {indSummary.top_tags.map((item) => (
                        <span
                          key={item.tag}
                          className="fs-tabular"
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "4px",
                            fontSize: "12px",
                            fontWeight: 500,
                            padding: "4px 10px",
                            borderRadius: "6px",
                            backgroundColor: "rgba(21, 127, 86, 0.1)",
                            border: "1px solid rgba(21, 127, 86, 0.22)",
                            color: "#157F56",
                          }}
                        >
                          <Check size={12} strokeWidth={2} />
                          {item.tag} ({item.count})
                        </span>
                      ))}
                    </div>
                  ) : null}

                  <div style={{ display: "grid", gap: "10px" }}>
                    {publicIndications.map((rev) => (
                      <article
                        key={rev.id}
                        style={{
                          padding: "16px",
                          borderRadius: "12px",
                          backgroundColor: palette.surfaceAlt,
                          border: `1px solid ${palette.border}`,
                          display: "grid",
                          gap: "8px",
                        }}
                      >
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                          <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                            <strong style={{ fontSize: "14px", fontWeight: 600 }}>{rev.author_name}</strong>
                            {rev.author_neighborhood ? (
                              <span style={{ fontSize: "12px", color: palette.inkMuted }}>
                                · {rev.author_neighborhood}
                              </span>
                            ) : null}
                            {rev.verified_service ? (
                              <span
                                style={{
                                  display: "inline-flex",
                                  alignItems: "center",
                                  gap: "4px",
                                  fontSize: "11px",
                                  fontWeight: 600,
                                  padding: "2px 8px",
                                  borderRadius: "6px",
                                  backgroundColor: "rgba(21, 127, 86, 0.12)",
                                  border: "1px solid rgba(21, 127, 86, 0.25)",
                                  color: "#157F56",
                                }}
                              >
                                <BadgeCheck size={12} strokeWidth={1.85} />
                                Serviço verificado
                              </span>
                            ) : null}
                          </div>
                          <span style={{ display: "inline-flex", gap: "2px" }} aria-label={`${rev.rating} de 5 estrelas`}>
                            {[1, 2, 3, 4, 5].map((s) => (
                              <Star
                                key={s}
                                size={13}
                                fill={s <= rev.rating ? "#B45309" : "transparent"}
                                color={s <= rev.rating ? "#B45309" : palette.border}
                                strokeWidth={1.5}
                              />
                            ))}
                          </span>
                        </div>

                        {(rev.tags?.length ?? 0) > 0 ? (
                          <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                            {rev.tags.map((t) => (
                              <span
                                key={t}
                                style={{
                                  fontSize: "11px",
                                  padding: "2px 8px",
                                  borderRadius: "6px",
                                  border: `1px solid ${palette.border}`,
                                  color: palette.inkMuted,
                                }}
                              >
                                {t}
                              </span>
                            ))}
                          </div>
                        ) : null}

                        {rev.comment ? (
                          <p style={{ margin: 0, fontSize: "13px", lineHeight: 1.55, color: palette.ink }}>
                            &ldquo;{rev.comment}&rdquo;
                          </p>
                        ) : null}

                        {rev.owner_reply ? (
                          <div
                            style={{
                              padding: "10px 12px",
                              borderRadius: "8px",
                              borderLeft: `2px solid ${palette.accent}`,
                              backgroundColor: palette.surface,
                              fontSize: "12px",
                              color: palette.inkMuted,
                              lineHeight: 1.5,
                            }}
                          >
                            <strong style={{ color: palette.ink, fontWeight: 600 }}>
                              Resposta de {props.displayName}:
                            </strong>{" "}
                            {rev.owner_reply}
                          </div>
                        ) : null}
                      </article>
                    ))}
                  </div>
                </>
              ) : (
                <p style={{ margin: 0, fontSize: "13px", color: palette.inkMuted }}>
                  Ainda sem avaliações registradas. Já foi atendido por {props.displayName}? Deixe sua avaliação.
                </p>
              )}
            </section>
          </div>
        ) : null}

        {/* SERVICES CATALOG TAB */}
        {activeTab === "services" ? (
          <section>
            <h2
              style={{
                margin: "0 0 14px",
                fontFamily: "var(--fs-font-display)",
                fontSize: "22px",
                fontWeight: 600,
              }}
            >
              Catálogo de serviços
            </h2>

            {/* Category Filter Pills */}
            <div
              style={{
                display: "flex",
                gap: "8px",
                flexWrap: "wrap",
                marginBottom: "20px",
              }}
            >
              {categories.map((cat) => {
                const active = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    style={{
                      padding: "7px 14px",
                      borderRadius: "8px",
                      border: `1px solid ${active ? palette.accent : palette.border}`,
                      backgroundColor: active ? palette.accent : palette.surface,
                      color: active ? palette.accentText : palette.ink,
                      fontSize: "13px",
                      fontWeight: active ? 600 : 500,
                      cursor: "pointer",
                    }}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              {filteredServices.map((service) => (
                <div
                  key={service.id}
                  className="fs-sf-card"
                  style={{
                    backgroundColor: palette.surface,
                    border: `1px solid ${palette.border}`,
                    padding: "20px",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: "12px",
                  }}
                >
                  <div style={{ maxWidth: "560px" }}>
                    <div
                      style={{
                        fontFamily: "var(--fs-font-display)",
                        fontWeight: 600,
                        fontSize: "16px",
                      }}
                    >
                      {service.name}
                    </div>
                    {service.description ? (
                      <p
                        style={{
                          margin: "4px 0 6px",
                          fontSize: "13px",
                          color: palette.inkMuted,
                        }}
                      >
                        {service.description}
                      </p>
                    ) : null}
                    <div
                      style={{
                        fontSize: "12px",
                        color: palette.inkMuted,
                        fontVariantNumeric: "tabular-nums",
                      }}
                    >
                      {service.category} · {service.duration_minutes} min
                      {service.requires_deposit && service.deposit_cents
                        ? ` · Sinal de ${formatBrl(service.deposit_cents)}`
                        : ""}
                    </div>
                  </div>

                  <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
                    <strong
                      style={{
                        fontFamily: "var(--fs-font-mono)",
                        fontSize: "16px",
                        fontWeight: 500,
                        color: palette.ink,
                        fontVariantNumeric: "tabular-nums",
                      }}
                    >
                      {formatBrl(service.price_cents)}
                    </strong>
                    <button
                      type="button"
                      className="fs-sf-btn"
                      onClick={() => {
                        setSelectedServiceId(service.id);
                        setActiveTab("book");
                      }}
                      style={{
                        padding: "9px 16px",
                        borderRadius: "8px",
                        border: "none",
                        backgroundColor: palette.accent,
                        color: palette.accentText,
                        fontSize: "13px",
                      }}
                    >
                      Escolher
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        ) : null}

        {/* BOOKING FLOW TAB */}
        {activeTab === "book" ? (
          <section id="agendamento">
            <h2
              style={{
                margin: "0 0 18px",
                fontFamily: "var(--fs-font-display)",
                fontSize: "22px",
                fontWeight: 600,
              }}
            >
              Agendar horário
            </h2>

            <form
              onSubmit={handleConfirmBooking}
              data-agent-form="booking"
              style={{ display: "flex", flexDirection: "column", gap: "20px" }}
            >
              {/* Step 1: Service & Specialist */}
              <div
                className="fs-sf-card"
                style={{
                  backgroundColor: palette.surface,
                  border: `1px solid ${palette.border}`,
                  padding: "20px",
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
                  gap: "16px",
                }}
              >
                <label style={{ display: "flex", flexDirection: "column", gap: "6px", fontSize: "13px", fontWeight: 600 }}>
                  Serviço
                  <select
                    name="service_id"
                    value={selectedServiceId}
                    onChange={(e) => setSelectedServiceId(e.target.value)}
                    style={{
                      padding: "10px 12px",
                      borderRadius: "10px",
                      border: `1px solid ${palette.border}`,
                      backgroundColor: palette.surfaceAlt,
                      color: palette.ink,
                      fontSize: "14px",
                    }}
                  >
                    {props.initialServices.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({s.duration_minutes} min) — {formatBrl(s.price_cents)}
                      </option>
                    ))}
                  </select>
                </label>

                <label style={{ display: "flex", flexDirection: "column", gap: "6px", fontSize: "13px", fontWeight: 600 }}>
                  Profissional
                  <select
                    name="professional_id"
                    value={selectedProId}
                    onChange={(e) => setSelectedProId(e.target.value)}
                    style={{
                      padding: "10px 12px",
                      borderRadius: "10px",
                      border: `1px solid ${palette.border}`,
                      backgroundColor: palette.surfaceAlt,
                      color: palette.ink,
                      fontSize: "14px",
                    }}
                  >
                    <option value="">Qualquer profissional disponível</option>
                    {props.initialProfessionals.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} — {p.specialty}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              {/* Step 2: Day Strip & Available Slots */}
              <div
                className="fs-sf-card"
                style={{
                  backgroundColor: palette.surface,
                  border: `1px solid ${palette.border}`,
                  padding: "20px",
                }}
              >
                <div style={{ fontFamily: "var(--fs-font-display)", fontSize: "15px", fontWeight: 600, marginBottom: "12px" }}>
                  Escolha o dia
                </div>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(7, minmax(64px, 1fr))",
                    gap: "8px",
                    overflowX: "auto",
                    marginBottom: "20px",
                  }}
                >
                  {upcomingDays.map((d) => {
                    const active = selectedDate === d.iso;
                    return (
                      <button
                        key={d.iso}
                        type="button"
                        onClick={() => setSelectedDate(d.iso)}
                        style={{
                          padding: "10px 6px",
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
                        <span style={{ fontSize: "11px", opacity: 0.8 }}>
                          {d.weekday}
                        </span>
                        <strong style={{ fontFamily: "var(--fs-font-mono)", fontSize: "16px", fontWeight: 600, fontVariantNumeric: "tabular-nums" }}>
                          {d.day}
                        </strong>
                        <span style={{ fontSize: "11px", opacity: 0.75 }}>{d.month}</span>
                      </button>
                    );
                  })}
                </div>

                <div style={{ fontFamily: "var(--fs-font-display)", fontSize: "15px", fontWeight: 600, marginBottom: "12px" }}>
                  Horários disponíveis
                </div>

                {loadingSlots ? (
                  <p style={{ margin: 0, fontSize: "13px", color: palette.inkMuted }}>
                    Consultando agenda em tempo real...
                  </p>
                ) : (
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(auto-fill, minmax(88px, 1fr))",
                      gap: "8px",
                    }}
                  >
                    {uniqueTimeSlots.map((slot) => {
                      const chosen = selectedTime === slot.time;
                      return (
                        <button
                          key={slot.time}
                          type="button"
                          disabled={!slot.available}
                          className="fs-sf-slot"
                          onClick={() => setSelectedTime(slot.time)}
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
                            opacity: slot.available ? 1 : 0.35,
                            textDecoration: slot.available ? "none" : "line-through",
                            cursor: slot.available ? "pointer" : "not-allowed",
                          }}
                        >
                          {slot.time}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Step 3: Customer Info, Payment Preference & Summary */}
              <div
                className="fs-sf-card"
                style={{
                  backgroundColor: palette.surface,
                  border: `1px solid ${palette.border}`,
                  padding: "20px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "16px",
                }}
              >
                <div style={{ fontFamily: "var(--fs-font-display)", fontSize: "15px", fontWeight: 600 }}>
                  {isLiberalPro
                    ? "Modalidade, seus dados e confirmação"
                    : "Seus dados e forma de pagamento"}
                </div>

                {availableModes.length > 0 ? (
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: `repeat(${availableModes.length}, minmax(130px, 1fr))`,
                      gap: "10px",
                    }}
                  >
                    {availableModes.map((mode) => {
                      const active = attendanceMode === mode;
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
                          onClick={() => setAttendanceMode(mode)}
                          style={{
                            padding: "10px 12px",
                            borderRadius: "10px",
                            border: `1px solid ${active ? palette.accent : palette.border}`,
                            backgroundColor: active ? palette.accent : palette.surfaceAlt,
                            color: active ? palette.accentText : palette.ink,
                            fontSize: "13px",
                            fontWeight: 600,
                            cursor: "pointer",
                            display: "inline-flex",
                            alignItems: "center",
                            justifyContent: "center",
                            gap: "8px",
                          }}
                        >
                          {mode === "online" ? (
                            <Video
                              size={15}
                              color={active ? palette.accentText : palette.inkMuted}
                              strokeWidth={1.75}
                            />
                          ) : (
                            <MapPin
                              size={15}
                              color={active ? palette.accentText : palette.inkMuted}
                              strokeWidth={1.75}
                            />
                          )}
                          {label}
                        </button>
                      );
                    })}
                  </div>
                ) : null}

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                    gap: "14px",
                  }}
                >
                  <label style={{ display: "flex", flexDirection: "column", gap: "6px", fontSize: "13px", fontWeight: 600 }}>
                    {isPetStore ? "Nome do Tutor" : "Nome completo"}
                    <input
                      type="text"
                      name="customer_name"
                      required
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder={isPetStore ? "Ex.: Fernanda Castro" : "Ex.: Pedro Henrique"}
                      style={{
                        padding: "11px 12px",
                        borderRadius: "10px",
                        border: `1px solid ${palette.border}`,
                        backgroundColor: palette.surfaceAlt,
                        color: palette.ink,
                        fontSize: "14px",
                      }}
                    />
                  </label>

                  <label style={{ display: "flex", flexDirection: "column", gap: "6px", fontSize: "13px", fontWeight: 600 }}>
                    WhatsApp
                    <input
                      type="tel"
                      name="customer_phone"
                      required
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="(85) 99999-0000"
                      style={{
                        padding: "11px 12px",
                        borderRadius: "10px",
                        border: `1px solid ${palette.border}`,
                        backgroundColor: palette.surfaceAlt,
                        color: palette.ink,
                        fontSize: "14px",
                      }}
                    />
                  </label>

                  {isPetStore ? (
                    <>
                      <label style={{ display: "flex", flexDirection: "column", gap: "6px", fontSize: "13px", fontWeight: 600 }}>
                        Nome do Pet
                        <input
                          type="text"
                          name="pet_name"
                          required
                          value={petName}
                          onChange={(e) => setPetName(e.target.value)}
                          placeholder="Ex.: Thor, Mel, Luna"
                          style={{
                            padding: "11px 12px",
                            borderRadius: "10px",
                            border: `1px solid ${palette.border}`,
                            backgroundColor: palette.surfaceAlt,
                            color: palette.ink,
                            fontSize: "14px",
                          }}
                        />
                      </label>

                      <label style={{ display: "flex", flexDirection: "column", gap: "6px", fontSize: "13px", fontWeight: 600 }}>
                        Porte do Pet
                        <select
                          name="pet_details"
                          value={petDetails}
                          onChange={(e) => setPetDetails(e.target.value)}
                          style={{
                            padding: "11px 12px",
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

                      <label style={{ display: "flex", flexDirection: "column", gap: "6px", fontSize: "13px", fontWeight: 600, gridColumn: "1 / -1" }}>
                        Raça, alergias ou alertas (opcional)
                        <input
                          type="text"
                          name="pet_alerts"
                          value={petAlerts}
                          onChange={(e) => setPetAlerts(e.target.value)}
                          placeholder="Ex.: Shih-tzu • Alergia a perfume • Medo de secador"
                          style={{
                            padding: "11px 12px",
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

                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: "10px" }}>
                  {(
                    [
                      ["pay_on_site", "Pagar no Local"],
                      ["pix_psp", "Sinal via Pix"],
                      ["card_psp", "Cartão Online"],
                    ] as const
                  ).map(([method, label]) => {
                    const active = paymentMethod === method;
                    return (
                      <button
                        key={method}
                        type="button"
                        onClick={() => setPaymentMethod(method)}
                        style={{
                          padding: "11px 12px",
                          borderRadius: "10px",
                          border: `1px solid ${active ? palette.accent : palette.border}`,
                          backgroundColor: active ? palette.accent : palette.surfaceAlt,
                          color: active ? palette.accentText : palette.ink,
                          fontSize: "13px",
                          fontWeight: 600,
                          cursor: "pointer",
                          display: "inline-flex",
                          alignItems: "center",
                          justifyContent: "center",
                          gap: "8px",
                        }}
                      >
                        <CreditCard
                          size={15}
                          color={active ? palette.accentText : palette.inkMuted}
                          strokeWidth={1.75}
                        />
                        {label}
                      </button>
                    );
                  })}
                </div>

                {/* Receipt Summary */}
                {selectedService ? (
                  <div
                    style={{
                      backgroundColor: palette.surfaceAlt,
                      border: `1px solid ${palette.border}`,
                      borderRadius: "12px",
                      padding: "14px 16px",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      flexWrap: "wrap",
                      gap: "12px",
                    }}
                  >
                    <div style={{ fontSize: "13px", color: palette.inkMuted }}>
                      <strong style={{ color: palette.ink, fontWeight: 600 }}>{selectedService.name}</strong>
                      <div style={{ marginTop: "2px" }}>
                        {selectedPro ? selectedPro.name : "Primeiro disponível"} ·{" "}
                        {selectedDate} {selectedTime ? `às ${selectedTime}` : "(selecione o horário)"}
                      </div>
                    </div>
                    <strong
                      style={{
                        fontFamily: "var(--fs-font-mono)",
                        fontSize: "19px",
                        fontWeight: 500,
                        color: palette.ink,
                        fontVariantNumeric: "tabular-nums",
                      }}
                    >
                      {formatBrl(selectedService.price_cents)}
                    </strong>
                  </div>
                ) : null}

                {bookingError ? (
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
                    {bookingError}
                  </div>
                ) : null}

                <button
                  type="submit"
                  className="fs-sf-btn"
                  disabled={submitting || !selectedTime}
                  style={{
                    padding: "13px 20px",
                    borderRadius: "10px",
                    border: "none",
                    backgroundColor: palette.accent,
                    color: palette.accentText,
                    fontSize: "14px",
                    cursor: submitting || !selectedTime ? "not-allowed" : "pointer",
                    opacity: submitting || !selectedTime ? 0.55 : 1,
                  }}
                >
                  {submitting
                    ? "Confirmando horário..."
                    : "Confirmar agendamento"}
                </button>
              </div>
            </form>
          </section>
        ) : null}

        {/* MY BOOKINGS TAB */}
        {activeTab === "my_bookings" ? (
          <section style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            <h2
              style={{
                margin: 0,
                fontFamily: "var(--fs-font-display)",
                fontSize: "22px",
                fontWeight: 600,
              }}
            >
              Meus horários
            </h2>

            {latestReceipt ? (
              <div
                className="fs-sf-card"
                style={{
                  backgroundColor: palette.surface,
                  border: `1px solid ${palette.accent}`,
                  padding: "20px",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "8px", color: palette.accent, fontWeight: 600 }}>
                  <Check size={17} color={palette.accent} strokeWidth={2} />
                  {latestReceipt.booking.status === "awaiting_confirmation"
                    ? "Pré-reserva criada — finalize o sinal para confirmar"
                    : "Agendamento confirmado"}
                </div>
                <p style={{ margin: "0 0 8px", fontSize: "14px", lineHeight: 1.55 }}>
                  <strong>{latestReceipt.booking.service_name}</strong> com{" "}
                  <strong>{latestReceipt.booking.professional_name}</strong> em{" "}
                  <strong className="fs-tabular">{latestReceipt.booking.date}</strong> às{" "}
                  <strong className="fs-tabular">{latestReceipt.booking.start_time}</strong>.
                </p>
                {latestReceipt.payment_handoff ? (
                  <div
                    style={{
                      marginTop: "12px",
                      padding: "14px",
                      borderRadius: "10px",
                      backgroundColor: palette.surfaceAlt,
                      border: `1px solid ${palette.border}`,
                      fontSize: "13px",
                      display: "flex",
                      flexDirection: "column",
                      gap: "10px",
                    }}
                  >
                    <div style={{ fontWeight: 600 }}>
                      Sinal via Pix:{" "}
                      <span style={{ fontFamily: "var(--fs-font-mono)", fontVariantNumeric: "tabular-nums" }}>
                        {formatBrl(latestReceipt.payment_handoff.amount_cents)}
                      </span>
                    </div>
                    <div style={{ fontSize: "12px", color: palette.inkMuted, lineHeight: 1.5 }}>
                      Copie o código abaixo e pague no app do seu banco.
                      Cancelamento ou remarcação gratuita até 2h antes direto
                      neste app.
                    </div>
                    {latestReceipt.payment_handoff.pix_copy_paste ? (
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
                          {latestReceipt.payment_handoff.pix_copy_paste}
                        </code>
                        <button
                          type="button"
                          className="fs-sf-btn"
                          onClick={() => {
                            const code = latestReceipt.payment_handoff?.pix_copy_paste;
                            if (code && typeof navigator !== "undefined" && navigator.clipboard) {
                              void navigator.clipboard.writeText(code);
                              setPixCopied(true);
                              setTimeout(() => setPixCopied(false), 3000);
                            }
                          }}
                          style={{
                            alignSelf: "flex-start",
                            padding: "9px 14px",
                            borderRadius: "8px",
                            border: "none",
                            backgroundColor: palette.accent,
                            color: palette.accentText,
                            fontSize: "13px",
                          }}
                        >
                          <Copy size={14} strokeWidth={1.75} />
                          {pixCopied ? "Código Pix copiado" : "Copiar código Pix"}
                        </button>
                      </>
                    ) : null}
                  </div>
                ) : null}
              </div>
            ) : null}

            {manageFeedback ? (
              <div
                role="status"
                style={{
                  padding: "12px 14px",
                  borderRadius: "10px",
                  backgroundColor: palette.surfaceAlt,
                  border: `1px solid ${palette.border}`,
                  fontSize: "13px",
                  fontWeight: 500,
                }}
              >
                {manageFeedback}
              </div>
            ) : null}

            {savedBookings.length === 0 ? (
              <div
                className="fs-sf-card"
                style={{
                  backgroundColor: palette.surface,
                  border: `1px solid ${palette.border}`,
                  padding: "32px 20px",
                  textAlign: "center",
                }}
              >
                <p style={{ margin: "0 0 16px", color: palette.inkMuted, fontSize: "14px" }}>
                  Você ainda não possui horários agendados neste dispositivo.
                </p>
                <button
                  type="button"
                  className="fs-sf-btn"
                  onClick={() => setActiveTab("book")}
                  style={{
                    padding: "10px 18px",
                    borderRadius: "10px",
                    border: "none",
                    backgroundColor: palette.accent,
                    color: palette.accentText,
                    fontSize: "13px",
                  }}
                >
                  Fazer primeiro agendamento
                </button>
              </div>
            ) : (
              savedBookings.map(({ booking }) => {
                const isCancelled = booking.status === "cancelled";
                const isBusy = managingBookingId === booking.id;
                return (
                  <div
                    key={booking.id}
                    className="fs-sf-card"
                    style={{
                      backgroundColor: palette.surface,
                      border: `1px solid ${palette.border}`,
                      padding: "16px 18px",
                      display: "flex",
                      flexDirection: "column",
                      gap: "12px",
                      opacity: isCancelled ? 0.65 : 1,
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        flexWrap: "wrap",
                        gap: "12px",
                      }}
                    >
                      <div>
                        <div style={{ fontFamily: "var(--fs-font-display)", fontWeight: 600, fontSize: "15px" }}>
                          {booking.service_name}
                        </div>
                        <div
                          style={{
                            fontSize: "13px",
                            color: palette.inkMuted,
                            marginTop: "3px",
                            fontVariantNumeric: "tabular-nums",
                          }}
                        >
                          {booking.professional_name} · {booking.date} · {booking.start_time}–{booking.end_time}
                        </div>
                      </div>
                      <div style={{ textAlign: "right" }}>
                        <strong style={{ fontFamily: "var(--fs-font-mono)", fontWeight: 500, color: palette.ink, fontVariantNumeric: "tabular-nums" }}>
                          {formatBrl(booking.price_cents)}
                        </strong>
                        <div style={{ fontSize: "12px", color: palette.inkMuted }}>
                          {isCancelled
                            ? "Cancelado"
                            : booking.status === "confirmed"
                              ? "Confirmado"
                              : "Aguardando sinal"}
                        </div>
                      </div>
                    </div>

                    {!isCancelled ? (
                      <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", paddingTop: "10px", borderTop: `1px solid ${palette.border}` }}>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleManageBooking(booking, "reschedule")}
                          style={{
                            padding: "8px 14px",
                            borderRadius: "8px",
                            border: `1px solid ${palette.border}`,
                            backgroundColor: palette.surfaceAlt,
                            color: palette.ink,
                            fontSize: "12px",
                            fontWeight: 600,
                            cursor: isBusy ? "not-allowed" : "pointer",
                          }}
                        >
                          {isBusy ? "Atualizando..." : "Remarcar horário"}
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleManageBooking(booking, "cancel")}
                          style={{
                            padding: "8px 14px",
                            borderRadius: "8px",
                            border: "1px solid rgba(185, 28, 28, 0.3)",
                            backgroundColor: "transparent",
                            color: palette.isDark ? "#FCA5A5" : "#B91C1C",
                            fontSize: "12px",
                            fontWeight: 600,
                            cursor: isBusy ? "not-allowed" : "pointer",
                          }}
                        >
                          Cancelar
                        </button>
                      </div>
                    ) : null}
                  </div>
                );
              })
            )}
          </section>
        ) : null}

        {/* Clean Customer Footer */}
        <footer
          style={{
            marginTop: "36px",
            paddingTop: "16px",
            borderTop: `1px solid ${palette.border}`,
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "10px",
            fontSize: "12px",
            color: palette.inkSoft,
          }}
        >
          <span>{props.displayName} · Agendamento e atendimento direto</span>
          <span>FlowSyncApps</span>
        </footer>
      </main>

      {/* Quiet Fixed Bottom Navigation Bar */}
      <nav
        aria-label="Navegação do aplicativo"
        style={{
          position: "fixed",
          bottom: 0,
          left: 0,
          right: 0,
          backgroundColor: palette.navBg,
          backdropFilter: "blur(12px)",
          borderTop: `1px solid ${palette.border}`,
          padding: "6px 12px max(8px, env(safe-area-inset-bottom))",
          zIndex: 30,
        }}
      >
        <div
          style={{
            maxWidth: "560px",
            margin: "0 auto",
            display: "grid",
            gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
            gap: "6px",
          }}
        >
          {(
            [
              ["home", "Início", Home],
              ["services", "Serviços", BrandIcon],
              ["book", "Agendar", Calendar],
              ["my_bookings", "Horários", User],
            ] as const
          ).map(([tabKey, label, Icon]) => {
            const active = activeTab === tabKey;
            return (
              <button
                key={tabKey}
                type="button"
                className="fs-sf-tab-btn"
                onClick={() => setActiveTab(tabKey)}
                style={{
                  backgroundColor: active ? palette.accentSoft : "transparent",
                  color: active ? palette.accent : palette.inkMuted,
                  fontWeight: active ? 600 : 500,
                }}
              >
                <Icon
                  size={18}
                  color={active ? palette.accent : palette.inkMuted}
                  strokeWidth={active ? 2 : 1.7}
                />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
