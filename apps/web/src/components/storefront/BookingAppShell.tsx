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
  Check,
  Lock,
  Map as MapIcon,
  MessageCircle,
  Star,
  ThumbsUp,
  X,
} from "lucide-react";
import {
  IconBriefcase,
  IconCalendar,
  IconCheck,
  IconClock,
  IconCreditCard,
  IconHome,
  IconMapPin,
  IconPaw,
  IconScissors,
  IconShield,
  IconSparkles,
  IconUser,
  IconVideo,
} from "@/components/icons";
import { PwaInstallPrompt } from "@/components/PwaInstallPrompt";
import { ApiClientError, platformApi } from "@/lib/api-client";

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

function getThemePalette(preset: StorefrontThemePreset, brandPrimary: string) {
  if (preset === "classic_light") {
    return {
      canvas: "#F7F6F2",
      surface: "#FFFFFF",
      surfaceAlt: "#F0EFEA",
      border: "#E4E1D8",
      ink: "#161614",
      inkMuted: "#5B584F",
      accent: brandPrimary || "#157F56",
      accentText: "#FFFFFF",
      navBg: "#FFFFFF",
    };
  }
  if (preset === "modern_blue") {
    return {
      canvas: "#F7F6F2",
      surface: "#FFFFFF",
      surfaceAlt: "#F0EFEA",
      border: "#E4E1D8",
      ink: "#161614",
      inkMuted: "#5B584F",
      accent: brandPrimary || "#157F56",
      accentText: "#FFFFFF",
      navBg: "#FFFFFF",
    };
  }
  return {
    canvas: "#111110",
    surface: "#191917",
    surfaceAlt: "#22221F",
    border: "#2E2E2A",
    ink: "#F4F3EE",
    inkMuted: "#A19E94",
    accent: brandPrimary || "#C99746",
    accentText: "#161614",
    navBg: "#151513",
  };
}

export function BookingAppShell(props: BookingAppShellProps) {
  const isPetStore = props.businessCategory === "PetStore";
  const isLiberalPro =
    props.businessCategory === "LegalService" ||
    props.businessCategory === "MedicalClinic" ||
    props.businessCategory === "Dentist" ||
    props.businessCategory === "ProfessionalService";

  const BrandIcon = isPetStore
    ? IconPaw
    : props.businessCategory === "LegalService" ||
        props.businessCategory === "ProfessionalService"
      ? IconBriefcase
      : props.businessCategory === "MedicalClinic" ||
          props.businessCategory === "Dentist"
        ? IconShield
        : IconScissors;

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
      style={{
        minHeight: "100vh",
        backgroundColor: palette.canvas,
        color: palette.ink,
        paddingBottom: "88px",
      }}
    >
      {/* Top App Header */}
      <header
        style={{
          borderBottom: `1px solid ${palette.border}`,
          backgroundColor: palette.navBg,
          position: "sticky",
          top: 0,
          zIndex: 20,
        }}
      >
        <div
          style={{
            maxWidth: "960px",
            margin: "0 auto",
            padding: "14px 20px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "12px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "12px", minWidth: 0, flex: 1 }}>
            <div
              style={{
                width: "44px",
                height: "44px",
                borderRadius: "12px",
                overflow: "hidden",
                backgroundColor: palette.accent,
                color: palette.accentText,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontWeight: 700,
                fontSize: "15px",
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
                <BrandIcon size={20} color={palette.accentText} />
              )}
            </div>
            <div style={{ minWidth: 0, flex: 1 }}>
              <div style={{ display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap" }}>
                <h1
                  style={{
                    margin: 0,
                    fontSize: "16px",
                    fontWeight: 700,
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
                      borderRadius: "999px",
                      border: `1px solid ${palette.border}`,
                      backgroundColor: palette.surfaceAlt,
                      color: palette.inkMuted,
                      fontSize: "11px",
                      fontWeight: 600,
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
                  marginTop: "3px",
                  lineHeight: 1.35,
                }}
              >
                <span style={{ flexShrink: 0, display: "inline-flex" }}>
                  <IconMapPin size={13} color={palette.inkMuted} />
                </span>
                <span style={{ overflow: "hidden", textOverflow: "ellipsis" }}>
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
                  padding: "8px 10px",
                  borderRadius: "8px",
                  border: `1px solid ${palette.border}`,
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
          maxWidth: "960px",
          margin: "0 auto",
          padding: "24px 20px 32px",
        }}
      >
        {/* HOME / HERO + FEATURED */}
        {activeTab === "home" ? (
          <div style={{ display: "flex", flexDirection: "column", gap: "28px" }}>
            <section
              style={{
                backgroundColor: palette.surface,
                border: `1px solid ${palette.border}`,
                borderRadius: "16px",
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
                    <IconCalendar size={16} color={palette.accentText} />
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
                <h2 style={{ margin: "0 0 12px", fontSize: "17px", fontWeight: 700 }}>
                  Fotos de Trabalhos &amp; Espaço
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
                  backgroundColor: "rgba(0,0,0,0.88)",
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
                    borderRadius: "14px",
                    objectFit: "contain",
                  }}
                />
              </div>
            ) : null}

            {/* Specialists Strip (Image #1 inspiration) */}
            <section>
              <h2 style={{ margin: "0 0 14px", fontSize: "18px", fontWeight: 700 }}>
                {isPetStore
                  ? "Nossa Equipe Pet"
                  : isLiberalPro
                    ? "Profissional Responsável"
                    : "Nossos Especialistas"}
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
                      borderRadius: "14px",
                      padding: "16px",
                      display: "flex",
                      alignItems: "center",
                      gap: "14px",
                      cursor: "pointer",
                      color: palette.ink,
                    }}
                  >
                    <div
                      style={{
                        width: "48px",
                        height: "48px",
                        borderRadius: "14px",
                        backgroundColor: pro.avatar_color,
                        color: "#FFFFFF",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontWeight: 700,
                        fontSize: "16px",
                        flexShrink: 0,
                      }}
                    >
                      {initials(pro.name)}
                    </div>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: "15px" }}>
                        {pro.name}
                      </div>
                      <div
                        style={{
                          fontSize: "12px",
                          color: palette.inkMuted,
                          marginTop: "3px",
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
                  marginBottom: "14px",
                }}
              >
                <h2 style={{ margin: 0, fontSize: "18px", fontWeight: 700 }}>
                  Serviços em Destaque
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
                    style={{
                      backgroundColor: palette.surface,
                      border: `1px solid ${palette.border}`,
                      borderRadius: "14px",
                      padding: "18px",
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
                          gap: "10px",
                        }}
                      >
                        <h3 style={{ margin: 0, fontSize: "15px", fontWeight: 700 }}>
                          {service.name}
                        </h3>
                        <strong
                          style={{
                            fontSize: "15px",
                            color: palette.accent,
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
                        paddingTop: "10px",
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
                          fontVariantNumeric: "tabular-nums",
                        }}
                      >
                        <IconClock size={14} color={palette.inkMuted} />
                        {service.duration_minutes} min
                      </span>
                      <button
                        type="button"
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
                          fontWeight: 700,
                          cursor: "pointer",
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
                  Ainda sem avaliações registradas. Já foi atendido por {props.displayName}? Seja o primeiro vizinho a avaliar!
                </p>
              )}
            </section>
          </div>
        ) : null}

        {/* SERVICES CATALOG TAB */}
        {activeTab === "services" ? (
          <section>
            <h2 style={{ margin: "0 0 14px", fontSize: "22px", fontWeight: 700 }}>
              Catálogo de Serviços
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
                      padding: "8px 16px",
                      borderRadius: "999px",
                      border: `1px solid ${active ? palette.accent : palette.border}`,
                      backgroundColor: active ? palette.accent : palette.surface,
                      color: active ? palette.accentText : palette.ink,
                      fontSize: "13px",
                      fontWeight: 600,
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
                  style={{
                    backgroundColor: palette.surface,
                    border: `1px solid ${palette.border}`,
                    borderRadius: "14px",
                    padding: "18px",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: "12px",
                  }}
                >
                  <div style={{ maxWidth: "560px" }}>
                    <div style={{ fontWeight: 700, fontSize: "16px" }}>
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
                      {service.category} • {service.duration_minutes} min
                      {service.requires_deposit && service.deposit_cents
                        ? ` • Sinal de ${formatBrl(service.deposit_cents)}`
                        : ""}
                    </div>
                  </div>

                  <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
                    <strong
                      style={{
                        fontSize: "17px",
                        color: palette.accent,
                        fontVariantNumeric: "tabular-nums",
                      }}
                    >
                      {formatBrl(service.price_cents)}
                    </strong>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedServiceId(service.id);
                        setActiveTab("book");
                      }}
                      style={{
                        padding: "10px 16px",
                        borderRadius: "10px",
                        border: "none",
                        backgroundColor: palette.accent,
                        color: palette.accentText,
                        fontSize: "13px",
                        fontWeight: 700,
                        cursor: "pointer",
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

        {/* BOOKING FLOW TAB (Image #1 + Image #3 Step-by-Step) */}
        {activeTab === "book" ? (
          <section id="agendamento">
            <h2 style={{ margin: "0 0 18px", fontSize: "22px", fontWeight: 700 }}>
              Agendar Horário
            </h2>

            <form
              onSubmit={handleConfirmBooking}
              data-agent-form="booking"
              style={{ display: "flex", flexDirection: "column", gap: "22px" }}
            >
              {/* Step 1: Service & Specialist */}
              <div
                style={{
                  backgroundColor: palette.surface,
                  border: `1px solid ${palette.border}`,
                  borderRadius: "14px",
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
                      padding: "11px 12px",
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
                  Especialista
                  <select
                    name="professional_id"
                    value={selectedProId}
                    onChange={(e) => setSelectedProId(e.target.value)}
                    style={{
                      padding: "11px 12px",
                      borderRadius: "10px",
                      border: `1px solid ${palette.border}`,
                      backgroundColor: palette.surfaceAlt,
                      color: palette.ink,
                      fontSize: "14px",
                    }}
                  >
                    <option value="">Qualquer especialista disponível</option>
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
                style={{
                  backgroundColor: palette.surface,
                  border: `1px solid ${palette.border}`,
                  borderRadius: "14px",
                  padding: "20px",
                }}
              >
                <div style={{ fontSize: "14px", fontWeight: 700, marginBottom: "12px" }}>
                  Escolha o Dia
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
                          borderRadius: "12px",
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
                        <span style={{ fontSize: "11px", textTransform: "uppercase", opacity: 0.8 }}>
                          {d.weekday}
                        </span>
                        <strong style={{ fontSize: "17px", fontVariantNumeric: "tabular-nums" }}>
                          {d.day}
                        </strong>
                        <span style={{ fontSize: "11px", opacity: 0.8 }}>{d.month}</span>
                      </button>
                    );
                  })}
                </div>

                <div style={{ fontSize: "14px", fontWeight: 700, marginBottom: "12px" }}>
                  Horários Disponíveis
                </div>

                {loadingSlots ? (
                  <p style={{ margin: 0, fontSize: "13px", color: palette.inkMuted }}>
                    Consultando agenda em tempo real...
                  </p>
                ) : (
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(auto-fill, minmax(92px, 1fr))",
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
                          onClick={() => setSelectedTime(slot.time)}
                          style={{
                            padding: "10px 8px",
                            borderRadius: "10px",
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
                            fontSize: "14px",
                            fontWeight: 600,
                            fontVariantNumeric: "tabular-nums",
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
                style={{
                  backgroundColor: palette.surface,
                  border: `1px solid ${palette.border}`,
                  borderRadius: "14px",
                  padding: "20px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "16px",
                }}
              >
                <div style={{ fontSize: "14px", fontWeight: 700 }}>
                  {isLiberalPro
                    ? "Modalidade, Seus Dados & Confirmação"
                    : "Seus Dados & Forma de Pagamento"}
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
                          ? "Online (Vídeo)"
                          : mode === "domicilio"
                            ? "Em Domicílio"
                            : "Presencial";
                      return (
                        <button
                          key={mode}
                          type="button"
                          onClick={() => setAttendanceMode(mode)}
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
                          {mode === "online" ? (
                            <IconVideo
                              size={15}
                              color={active ? palette.accentText : palette.inkMuted}
                            />
                          ) : (
                            <IconMapPin
                              size={15}
                              color={active ? palette.accentText : palette.inkMuted}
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
                        <IconCreditCard
                          size={15}
                          color={active ? palette.accentText : palette.inkMuted}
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
                      <strong style={{ color: palette.ink }}>{selectedService.name}</strong>
                      <div>
                        {selectedPro ? selectedPro.name : "Primeiro disponível"} •{" "}
                        {selectedDate} {selectedTime ? `às ${selectedTime}` : "(selecione o horário)"}
                      </div>
                    </div>
                    <strong
                      style={{
                        fontSize: "20px",
                        color: palette.accent,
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
                      backgroundColor: "rgba(214, 69, 69, 0.14)",
                      color: "#F87171",
                      fontSize: "13px",
                      fontWeight: 600,
                    }}
                  >
                    {bookingError}
                  </div>
                ) : null}

                <button
                  type="submit"
                  disabled={submitting || !selectedTime}
                  style={{
                    padding: "14px 20px",
                    borderRadius: "12px",
                    border: "none",
                    backgroundColor: palette.accent,
                    color: palette.accentText,
                    fontSize: "15px",
                    fontWeight: 700,
                    cursor: submitting || !selectedTime ? "not-allowed" : "pointer",
                    opacity: submitting || !selectedTime ? 0.55 : 1,
                  }}
                >
                  {submitting
                    ? "Confirmando horário..."
                    : "Confirmar Agendamento"}
                </button>
              </div>
            </form>
          </section>
        ) : null}

        {/* MY BOOKINGS TAB */}
        {activeTab === "my_bookings" ? (
          <section style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            <h2 style={{ margin: 0, fontSize: "22px", fontWeight: 700 }}>
              Meus Agendamentos
            </h2>

            {latestReceipt ? (
              <div
                style={{
                  backgroundColor: palette.surface,
                  border: `1px solid ${palette.accent}`,
                  borderRadius: "14px",
                  padding: "20px",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "8px", color: palette.accent, fontWeight: 700 }}>
                  <IconCheck size={18} color={palette.accent} />
                  {latestReceipt.booking.status === "awaiting_confirmation"
                    ? "Pré-reserva criada — finalize o sinal para confirmar"
                    : "Agendamento confirmado!"}
                </div>
                <p style={{ margin: "0 0 8px", fontSize: "14px" }}>
                  <strong>{latestReceipt.booking.service_name}</strong> com{" "}
                  <strong>{latestReceipt.booking.professional_name}</strong> em{" "}
                  <strong>{latestReceipt.booking.date}</strong> às{" "}
                  <strong>{latestReceipt.booking.start_time}</strong>.
                </p>
                {latestReceipt.payment_handoff ? (
                  <div
                    style={{
                      marginTop: "12px",
                      padding: "14px",
                      borderRadius: "10px",
                      backgroundColor: palette.surfaceAlt,
                      fontSize: "13px",
                      display: "flex",
                      flexDirection: "column",
                      gap: "10px",
                    }}
                  >
                    <div style={{ fontWeight: 700 }}>
                      Sinal via Pix: {formatBrl(latestReceipt.payment_handoff.amount_cents)}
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
                            wordBreak: "break-all",
                            fontSize: "11px",
                            color: palette.inkMuted,
                          }}
                        >
                          {latestReceipt.payment_handoff.pix_copy_paste}
                        </code>
                        <button
                          type="button"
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
                            fontWeight: 700,
                            cursor: "pointer",
                          }}
                        >
                          {pixCopied ? "Código Pix copiado!" : "Copiar código Pix"}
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
                  fontWeight: 600,
                }}
              >
                {manageFeedback}
              </div>
            ) : null}

            {savedBookings.length === 0 ? (
              <div
                style={{
                  backgroundColor: palette.surface,
                  border: `1px solid ${palette.border}`,
                  borderRadius: "14px",
                  padding: "32px 20px",
                  textAlign: "center",
                }}
              >
                <p style={{ margin: "0 0 14px", color: palette.inkMuted, fontSize: "14px" }}>
                  Você ainda não possui horários agendados neste dispositivo.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab("book")}
                  style={{
                    padding: "10px 18px",
                    borderRadius: "10px",
                    border: "none",
                    backgroundColor: palette.accent,
                    color: palette.accentText,
                    fontSize: "13px",
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  Fazer Primeiro Agendamento
                </button>
              </div>
            ) : (
              savedBookings.map(({ booking }) => {
                const isCancelled = booking.status === "cancelled";
                const isBusy = managingBookingId === booking.id;
                return (
                  <div
                    key={booking.id}
                    style={{
                      backgroundColor: palette.surface,
                      border: `1px solid ${palette.border}`,
                      borderRadius: "14px",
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
                        <div style={{ fontWeight: 700, fontSize: "15px" }}>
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
                          {booking.professional_name} • {booking.date} • {booking.start_time}–{booking.end_time}
                        </div>
                      </div>
                      <div style={{ textAlign: "right" }}>
                        <strong style={{ color: palette.accent, fontVariantNumeric: "tabular-nums" }}>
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
                      <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", paddingTop: "8px", borderTop: `1px solid ${palette.border}` }}>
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
                            border: "1px solid rgba(214, 69, 69, 0.35)",
                            backgroundColor: "transparent",
                            color: "#EF4444",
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

        {/* Clean Customer Footer (technical endpoints stay live in HTTP/<head> for crawlers & Meta Muse) */}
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
            color: palette.inkMuted,
          }}
        >
          <span>{props.displayName} • Agendamento online seguro</span>
          <span style={{ opacity: 0.75 }}>Tecnologia FlowSyncApps</span>
        </footer>
      </main>

      {/* Fixed Bottom App Navigation Bar (Images #1 & #3) */}
      <nav
        aria-label="Navegação do aplicativo"
        style={{
          position: "fixed",
          bottom: 0,
          left: 0,
          right: 0,
          backgroundColor: palette.navBg,
          borderTop: `1px solid ${palette.border}`,
          zIndex: 30,
        }}
      >
        <div
          style={{
            maxWidth: "560px",
            margin: "0 auto",
            display: "grid",
            gridTemplateColumns: "repeat(4, 1fr)",
            padding: "8px 10px",
            gap: "6px",
          }}
        >
          {(
            [
              ["home", "Início", IconHome],
              ["services", "Serviços", BrandIcon],
              ["book", "Agendar", IconCalendar],
              ["my_bookings", "Horários", IconUser],
            ] as const
          ).map(([tabKey, label, Icon]) => {
            const active = activeTab === tabKey;
            return (
              <button
                key={tabKey}
                type="button"
                onClick={() => setActiveTab(tabKey)}
                style={{
                  border: "none",
                  borderRadius: "12px",
                  padding: "8px 4px",
                  backgroundColor: active ? palette.accent : "transparent",
                  color: active ? palette.accentText : palette.inkMuted,
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  gap: "4px",
                  fontSize: "11px",
                  fontWeight: active ? 700 : 500,
                  cursor: "pointer",
                }}
              >
                <Icon
                  size={18}
                  color={active ? palette.accentText : palette.inkMuted}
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
