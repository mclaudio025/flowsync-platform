"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  REVIEW_PRAISE_TAGS,
  type PublicStorefrontPayload,
  type ReportReason,
} from "@flowsync/shared-types";
import {
  Briefcase,
  Check,
  ChevronDown,
  Flag,
  Lock,
  Map,
  MapPin,
  MessageCircle,
  Search,
  Shield,
  Star,
  ThumbsUp,
  X,
} from "lucide-react";
import { CategoryIcon } from "@/components/CategoryIcon";
import { platformApi } from "@/lib/api-client";
import {
  DIRECTORY_CATEGORIES,
  findCategoryMetaBySlug,
  inferCategorySlugForBusiness,
  slugifyPath,
} from "@/lib/directory";
import { ProfessionalsMap } from "./ProfessionalsMap";
import "./directory.css";

interface DirectoryExplorerProps {
  initialBusinesses: PublicStorefrontPayload[];
  initialCity?: string;
  initialCategory?: string;
  initialQuery?: string;
}

function haversineKm(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number },
): number {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const lat1 = (a.lat * Math.PI) / 180;
  const lat2 = (b.lat * Math.PI) / 180;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

function formatDistance(km: number): string {
  if (km < 1) return `${Math.round(km * 1000)} m`;
  return `${km.toFixed(1).replace(".", ",")} km`;
}

function formatWhatsAppDigits(phone: string | null | undefined): string {
  const digits = (phone ?? "").replace(/\D/g, "");
  if (!digits) return "";
  if (digits.startsWith("55")) return digits;
  return `55${digits}`;
}

export function DirectoryExplorer({
  initialBusinesses,
  initialCity = "",
  initialCategory = "",
  initialQuery = "",
}: DirectoryExplorerProps) {
  const [businesses, setBusinesses] =
    useState<PublicStorefrontPayload[]>(initialBusinesses);
  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [selectedArea, setSelectedArea] = useState(initialCity);
  const [selectedSlug, setSelectedSlug] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<"split" | "map" | "list">("split");
  const [onlyIndicated, setOnlyIndicated] = useState(false);
  const [lightboxPhoto, setLightboxPhoto] = useState<string | null>(null);
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(
    null,
  );
  const [locating, setLocating] = useState(false);
  const [locationNotice, setLocationNotice] = useState<string | null>(null);

  // Neighbor Indication Modal state
  const [indicateTarget, setIndicateTarget] =
    useState<PublicStorefrontPayload | null>(null);
  const [indName, setIndName] = useState("");
  const [indPhone, setIndPhone] = useState("");
  const [indNeighborhood, setIndNeighborhood] = useState("");
  const [indRating, setIndRating] = useState(5);
  const [indTags, setIndTags] = useState<string[]>(["Pontual"]);
  const [indComment, setIndComment] = useState("");
  const [indSubmitting, setIndSubmitting] = useState(false);
  const [indFeedback, setIndFeedback] = useState<string | null>(null);

  // Quick WhatsApp Quote Modal state (pre-qualified 3-tap lead)
  const [quoteTarget, setQuoteTarget] =
    useState<PublicStorefrontPayload | null>(null);
  const [quoteNeighborhood, setQuoteNeighborhood] = useState("");
  const [quoteText, setQuoteText] = useState("");
  const [quoteNeedsVisit, setQuoteNeedsVisit] = useState<"sim" | "nao">("sim");

  // Report Modal state (CDC / Trust & Safety)
  const [reportTarget, setReportTarget] =
    useState<PublicStorefrontPayload | null>(null);
  const [reportReason, setReportReason] = useState<ReportReason>("wrong_info");
  const [reportDetails, setReportDetails] = useState("");
  const [reportSubmitting, setReportSubmitting] = useState(false);
  const [reportFeedback, setReportFeedback] = useState<string | null>(null);

  // Unique neighborhood/city areas available in current businesses
  const areaOptions = useMemo(() => {
    const set = new Set<string>();
    for (const b of businesses) {
      if (b.neighborhood?.trim()) set.add(b.neighborhood.trim());
      for (const nb of b.service_neighborhoods ?? []) {
        if (nb.trim()) set.add(nb.trim());
      }
      if (b.city?.trim()) set.add(b.city.trim());
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, "pt-BR"));
  }, [businesses]);

  // Client-side filtered + ranked businesses (Paid Featured > Indicated > Nearest > Most Indicated)
  const filteredBusinesses = useMemo(() => {
    const qNorm = slugifyPath(searchQuery);
    const areaNorm = slugifyPath(selectedArea);

    const list = businesses.filter((b) => {
      if (onlyIndicated && (b.indications_count ?? 0) === 0) return false;

      if (selectedCategory) {
        const inferred = inferCategorySlugForBusiness(b);
        const catMeta = findCategoryMetaBySlug(selectedCategory);
        const matchesSlug = inferred === selectedCategory;
        const matchesKeywords = catMeta
          ? catMeta.keywords.some((kw) =>
              slugifyPath(`${b.display_name} ${b.description ?? ""}`).includes(
                slugifyPath(kw),
              ),
            )
          : false;
        const matchesSchema =
          catMeta &&
          b.business_category.toLowerCase() ===
            catMeta.schemaCategory.toLowerCase() &&
          inferred === selectedCategory;
        if (!matchesSlug && !matchesKeywords && !matchesSchema) return false;
      }

      if (areaNorm) {
        const areaHay = slugifyPath(
          `${b.neighborhood ?? ""} ${(b.service_neighborhoods ?? []).join(" ")} ${b.city ?? ""} ${b.state ?? ""} ${b.address_line ?? ""}`,
        );
        if (!areaHay.includes(areaNorm)) return false;
      }

      if (qNorm) {
        const catMeta = findCategoryMetaBySlug(inferCategorySlugForBusiness(b));
        const hay = slugifyPath(
          `${b.display_name} ${b.description ?? ""} ${catMeta?.label ?? ""} ${b.business_category} ${b.neighborhood ?? ""} ${(b.service_neighborhoods ?? []).join(" ")} ${b.city ?? ""}`,
        );
        if (!hay.includes(qNorm)) return false;
      }

      return true;
    });

    const tierRank = (tier?: string) =>
      tier === "featured" ? 0 : tier === "indicated" ? 1 : 2;

    return [...list].sort((a, b) => {
      const tDiff = tierRank(a.featured_tier) - tierRank(b.featured_tier);
      if (tDiff !== 0) return tDiff;

      if (userCoords) {
        const distA =
          typeof a.latitude === "number" && typeof a.longitude === "number"
            ? haversineKm(userCoords, { lat: a.latitude, lng: a.longitude })
            : 9999;
        const distB =
          typeof b.latitude === "number" && typeof b.longitude === "number"
            ? haversineKm(userCoords, { lat: b.latitude, lng: b.longitude })
            : 9999;
        if (Math.abs(distA - distB) > 0.3) return distA - distB;
      }

      const iDiff = (b.indications_count ?? 0) - (a.indications_count ?? 0);
      if (iDiff !== 0) return iDiff;
      return (b.rating_avg ?? 0) - (a.rating_avg ?? 0);
    });
  }, [businesses, searchQuery, selectedArea, selectedCategory, userCoords, onlyIndicated]);

  function handleRequestLocation() {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setLocationNotice("Seu navegador não suporta localização automática.");
      return;
    }
    setLocating(true);
    setLocationNotice(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserCoords({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        });
        setLocationNotice("Ordenado pelos profissionais mais próximos de você.");
        setLocating(false);
      },
      () => {
        setLocationNotice("Permissão de GPS negada. Escolha o bairro no seletor acima.");
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  async function handleSubmitIndication(e: React.FormEvent) {
    e.preventDefault();
    if (!indicateTarget || !indName.trim() || !indPhone.trim()) return;

    setIndSubmitting(true);
    setIndFeedback(null);
    try {
      const res = await platformApi.addBusinessIndication(indicateTarget.slug, {
        author_name: indName.trim(),
        author_phone: indPhone.trim(),
        author_neighborhood: indNeighborhood.trim() || null,
        rating: indRating,
        tags: indTags,
        comment: indComment.trim() || null,
      });

      setBusinesses((prev) =>
        prev.map((b) =>
          b.slug === indicateTarget.slug
            ? {
                ...b,
                indications_count: res.indications_count,
                rating_avg: res.rating_avg,
                reviews_count: res.reviews_count,
                highlight_quote: res.highlight_quote,
              }
            : b,
        ),
      );
      setIndFeedback("Indicação registrada. Obrigado por ajudar seus vizinhos.");
      setTimeout(() => {
        setIndicateTarget(null);
        setIndName("");
        setIndPhone("");
        setIndNeighborhood("");
        setIndRating(5);
        setIndComment("");
        setIndFeedback(null);
      }, 1200);
    } catch (err) {
      setIndFeedback(
        err instanceof Error
          ? err.message
          : "Não foi possível enviar sua indicação agora.",
      );
    } finally {
      setIndSubmitting(false);
    }
  }

  async function handleSubmitReport(e: React.FormEvent) {
    e.preventDefault();
    if (!reportTarget) return;
    setReportSubmitting(true);
    setReportFeedback(null);
    try {
      await platformApi.createBusinessReport(reportTarget.slug, {
        reason: reportReason,
        details: reportDetails.trim() || null,
      });
      setReportFeedback("Denúncia registrada para análise da moderação.");
      setTimeout(() => {
        setReportTarget(null);
        setReportReason("wrong_info");
        setReportDetails("");
        setReportFeedback(null);
      }, 1300);
    } catch (err) {
      setReportFeedback(
        err instanceof Error ? err.message : "Erro ao enviar denúncia.",
      );
    } finally {
      setReportSubmitting(false);
    }
  }

  function handleSendWhatsAppQuote(e: React.FormEvent) {
    e.preventDefault();
    if (!quoteTarget) return;
    const digits = formatWhatsAppDigits(quoteTarget.phone);
    if (!digits) return;

    void platformApi.recordWhatsappContactClick(quoteTarget.slug).catch(() => {});

    const lines = [
      `Olá, ${quoteTarget.display_name}. Encontrei seu perfil no mapa do FlowSyncApps e gostaria de pedir um orçamento.`,
      quoteNeighborhood.trim() ? `• Bairro: ${quoteNeighborhood.trim()}` : null,
      quoteText.trim() ? `• Serviço / Defeito: ${quoteText.trim()}` : null,
      `• Precisa de visita ou retirada em domicílio? ${quoteNeedsVisit === "sim" ? "Sim" : "Não"}`,
    ].filter(Boolean);
    const url = `https://wa.me/${digits}?text=${encodeURIComponent(lines.join("\n"))}`;
    window.open(url, "_blank", "noopener,noreferrer");
    setQuoteTarget(null);
    setQuoteNeighborhood("");
    setQuoteText("");
  }

  const primaryCategories = DIRECTORY_CATEGORIES.slice(0, 11);

  return (
    <div style={{ display: "grid", gap: "20px" }}>
      {/* Top Location, Search & Category Filter Card */}
      <section
        style={{
          padding: "20px",
          borderRadius: "16px",
          backgroundColor: "#FFFFFF",
          border: "1px solid #E4E1D8",
          display: "grid",
          gap: "16px",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "12px",
            flexWrap: "wrap",
          }}
        >
          <div style={{ display: "grid", gap: "2px" }}>
            <span
              style={{
                fontSize: "12px",
                fontWeight: 500,
                color: "#858075",
              }}
            >
              Bairro ou cidade
            </span>
            <div style={{ position: "relative", display: "inline-flex", alignItems: "center" }}>
              <select
                value={selectedArea}
                onChange={(e) => setSelectedArea(e.target.value)}
                aria-label="Selecionar bairro ou cidade"
                style={{
                  appearance: "none",
                  backgroundColor: "transparent",
                  border: "none",
                  color: "#161614",
                  fontFamily: "var(--fs-font-display)",
                  fontSize: "19px",
                  fontWeight: 600,
                  padding: "2px 24px 2px 0",
                  cursor: "pointer",
                  outline: "none",
                }}
              >
                <option value="">Todos os bairros e cidades</option>
                {areaOptions.map((area) => (
                  <option key={area} value={area}>
                    {area}
                  </option>
                ))}
              </select>
              <ChevronDown
                size={16}
                color="#5B584F"
                strokeWidth={1.75}
                style={{ position: "absolute", right: 0, pointerEvents: "none" }}
                aria-hidden="true"
              />
            </div>
          </div>

          {/* View Mode Switcher */}
          <div
            style={{
              display: "inline-flex",
              padding: "4px",
              borderRadius: "10px",
              backgroundColor: "#F0EFEA",
              border: "1px solid #E4E1D8",
              gap: "4px",
            }}
          >
            {(
              [
                { id: "split", label: "Mapa e lista" },
                { id: "map", label: "Mapa" },
                { id: "list", label: "Lista" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setViewMode(opt.id)}
                style={{
                  padding: "6px 12px",
                  borderRadius: "7px",
                  border: viewMode === opt.id ? "1px solid #E4E1D8" : "1px solid transparent",
                  backgroundColor: viewMode === opt.id ? "#FFFFFF" : "transparent",
                  color: viewMode === opt.id ? "#161614" : "#5B584F",
                  fontWeight: viewMode === opt.id ? 600 : 500,
                  fontSize: "12px",
                  cursor: "pointer",
                  transition:
                    "background-color 160ms cubic-bezier(0.22, 1, 0.36, 1), color 160ms cubic-bezier(0.22, 1, 0.36, 1)",
                }}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Search Input */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "10px",
            padding: "10px 14px",
            borderRadius: "12px",
            backgroundColor: "#F7F6F2",
            border: "1px solid #D3CEC2",
          }}
        >
          <Search size={16} color="#5B584F" strokeWidth={1.75} aria-hidden="true" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar eletrônica, pedreiro, diarista, barbearia ou bairro"
            aria-label="Buscar profissional ou serviço"
            style={{
              flex: 1,
              backgroundColor: "transparent",
              border: "none",
              color: "#161614",
              fontSize: "14px",
              outline: "none",
            }}
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              style={{
                background: "transparent",
                border: "none",
                color: "#5B584F",
                cursor: "pointer",
                fontSize: "12px",
                fontWeight: 500,
              }}
            >
              Limpar
            </button>
          )}
        </div>

        {locationNotice && (
          <div style={{ fontSize: "13px", color: "#0F5E40", fontWeight: 500 }}>
            {locationNotice}
          </div>
        )}

        {/* Categories Row — Crisp lucide line icons + subtle color dots */}
        <div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              marginBottom: "10px",
            }}
          >
            <span style={{ fontSize: "13px", fontWeight: 600, color: "#161614" }}>
              Categorias
            </span>
            {selectedCategory && (
              <button
                type="button"
                onClick={() => setSelectedCategory("")}
                style={{
                  background: "transparent",
                  border: "none",
                  color: "#157F56",
                  fontSize: "12px",
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                Ver todas
              </button>
            )}
          </div>

          <div
            style={{
              display: "flex",
              gap: "8px",
              overflowX: "auto",
              paddingBottom: "4px",
            }}
          >
            <button
              type="button"
              onClick={() => setSelectedCategory("")}
              className="fs-cat-chip"
              data-active={selectedCategory === ""}
            >
              <Map size={15} strokeWidth={1.7} aria-hidden="true" />
              <span>Todos</span>
            </button>

            {primaryCategories.map((cat) => {
              const active = selectedCategory === cat.slug;
              return (
                <button
                  key={cat.slug}
                  type="button"
                  onClick={() => setSelectedCategory(active ? "" : cat.slug)}
                  className="fs-cat-chip"
                  data-active={active}
                >
                  <span
                    aria-hidden="true"
                    style={{
                      width: "8px",
                      height: "8px",
                      borderRadius: "999px",
                      backgroundColor: cat.pinColor,
                      flexShrink: 0,
                    }}
                  />
                  <CategoryIcon slug={cat.slug} size={15} strokeWidth={1.65} />
                  <span>{cat.shortLabel}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Interactive 3D MapLibre Map */}
      {viewMode !== "list" && (
        <section>
          <ProfessionalsMap
            businesses={filteredBusinesses}
            selectedSlug={selectedSlug}
            onSelectBusiness={(slug) => setSelectedSlug(slug)}
            userCoords={userCoords}
            onRequestLocation={handleRequestLocation}
            locating={locating}
            height={viewMode === "map" ? "540px" : "380px"}
          />
        </section>
      )}

      {/* Neighborhood Professionals List */}
      {viewMode !== "map" && (
        <section style={{ display: "grid", gap: "16px" }}>
          <div
            style={{
              display: "flex",
              alignItems: "baseline",
              justifyContent: "space-between",
              gap: "12px",
              flexWrap: "wrap",
            }}
          >
            <div>
              <h2
                style={{
                  margin: 0,
                  fontFamily: "var(--fs-font-display)",
                  fontSize: "22px",
                  fontWeight: 600,
                  color: "#161614",
                }}
              >
                Profissionais {selectedArea ? `em ${selectedArea}` : "no seu bairro"}
              </h2>
              <p
                className="fs-tabular"
                style={{
                  margin: "4px 0 0",
                  fontSize: "13px",
                  color: "#5B584F",
                }}
              >
                {filteredBusinesses.length}{" "}
                {filteredBusinesses.length === 1
                  ? "profissional encontrado"
                  : "profissionais encontrados"}{" "}
                · Ordenado por destaque, proximidade e indicações
              </p>
            </div>
          </div>

          {filteredBusinesses.length === 0 ? (
            <div
              style={{
                padding: "36px 24px",
                borderRadius: "16px",
                border: "1px solid #E4E1D8",
                backgroundColor: "#FFFFFF",
                textAlign: "center",
              }}
            >
              <h3
                style={{
                  margin: "0 0 8px",
                  fontFamily: "var(--fs-font-display)",
                  fontSize: "18px",
                  fontWeight: 600,
                  color: "#161614",
                }}
              >
                Nenhum profissional encontrado com esse filtro
              </h3>
              <p style={{ margin: "0 0 20px", fontSize: "14px", color: "#5B584F" }}>
                Trabalha nessa área ou região? Cadastre seu perfil grátis e
                apareça no mapa do seu bairro.
              </p>
              <Link
                href="/admin"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "8px",
                  padding: "10px 18px",
                  borderRadius: "10px",
                  backgroundColor: "#157F56",
                  color: "#FFFFFF",
                  fontWeight: 600,
                  fontSize: "14px",
                  textDecoration: "none",
                }}
              >
                Cadastrar meu negócio grátis
              </Link>
            </div>
          ) : (
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 310px), 1fr))",
                gap: "16px",
              }}
            >
              {filteredBusinesses.map((biz) => {
                const catSlug = inferCategorySlugForBusiness(biz);
                const catMeta = findCategoryMetaBySlug(catSlug);
                const isFeatured = biz.featured_tier === "featured";
                const isIndicated = biz.featured_tier === "indicated";
                const isSelected = selectedSlug === biz.slug;
                const distanceKm =
                  userCoords &&
                  typeof biz.latitude === "number" &&
                  typeof biz.longitude === "number"
                    ? haversineKm(userCoords, {
                        lat: biz.latitude,
                        lng: biz.longitude,
                      })
                    : null;
                const whatsappDigits = formatWhatsAppDigits(biz.phone);
                const locationLabel = [biz.neighborhood, biz.city]
                  .filter(Boolean)
                  .join(" · ");
                const canQuote =
                  Boolean(whatsappDigits) &&
                  (biz.service_mode === "quote" || biz.service_mode === "both");

                return (
                  <article
                    key={biz.slug}
                    onClick={() => setSelectedSlug(biz.slug)}
                    className="fs-dir-card"
                    data-selected={isSelected}
                  >
                    <div style={{ display: "grid", gap: "12px" }}>
                      {/* Badges + Distance row */}
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          gap: "8px",
                          flexWrap: "wrap",
                        }}
                      >
                        <div style={{ display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap" }}>
                          {isFeatured || isIndicated ? (
                            <span
                              style={{
                                fontSize: "11px",
                                fontWeight: 600,
                                padding: "3px 8px",
                                borderRadius: "6px",
                                backgroundColor: "#FEF6E7",
                                border: "1px solid #F3DFB5",
                                color: "#B45309",
                              }}
                              title="Espaço impulsionado pelo estabelecimento"
                            >
                              Patrocinado
                            </span>
                          ) : null}

                          {(biz.indications_count ?? 0) > 0 ? (
                            <span
                              className="fs-tabular"
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "4px",
                                fontSize: "11px",
                                fontWeight: 600,
                                padding: "3px 8px",
                                borderRadius: "6px",
                                backgroundColor: "#EAF5F0",
                                border: "1px solid #C7E5D8",
                                color: "#0F5E40",
                              }}
                            >
                              <Star size={11} fill="#B45309" color="#B45309" strokeWidth={1.5} />
                              {(biz.rating_avg || 5).toFixed(1)} · {biz.indications_count}{" "}
                              {biz.indications_count === 1 ? "vizinho" : "vizinhos"}
                            </span>
                          ) : !isFeatured && !isIndicated ? (
                            <span
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "5px",
                                fontSize: "11px",
                                fontWeight: 500,
                                padding: "3px 8px",
                                borderRadius: "6px",
                                backgroundColor: "#F0EFEA",
                                color: "#5B584F",
                              }}
                            >
                              <CategoryIcon slug={catSlug} size={12} strokeWidth={1.7} />
                              {catMeta?.label ?? biz.business_category}
                            </span>
                          ) : null}
                        </div>

                        {distanceKm !== null && (
                          <span
                            className="fs-tabular"
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "4px",
                              fontSize: "12px",
                              fontWeight: 500,
                              color: "#5B584F",
                              fontFamily: "var(--fs-font-mono)",
                            }}
                          >
                            <MapPin size={12} color="#157F56" strokeWidth={1.8} />
                            {formatDistance(distanceKm)}
                          </span>
                        )}
                      </div>

                      {/* Name + Specialty + Avatar */}
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "flex-start",
                          gap: "12px",
                        }}
                      >
                        <div>
                          <h3
                            style={{
                              margin: "0 0 4px",
                              fontFamily: "var(--fs-font-display)",
                              fontSize: "18px",
                              fontWeight: 600,
                              color: "#161614",
                              lineHeight: 1.25,
                            }}
                          >
                            {biz.display_name}
                          </h3>
                          <p
                            style={{
                              margin: 0,
                              fontSize: "13px",
                              color: "#5B584F",
                              fontWeight: 400,
                            }}
                          >
                            {catMeta?.label ?? biz.business_category}
                            {locationLabel ? ` · ${locationLabel}` : ""}
                          </p>
                        </div>

                        <div
                          style={{
                            width: "48px",
                            height: "48px",
                            borderRadius: "10px",
                            overflow: "hidden",
                            backgroundColor: "#F0EFEA",
                            border: "1px solid #E4E1D8",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            color: catMeta?.pinColor ?? "#157F56",
                            flexShrink: 0,
                          }}
                        >
                          {biz.logo_url ? (
                            <img
                              src={biz.logo_url}
                              alt={biz.display_name}
                              style={{ width: "100%", height: "100%", objectFit: "cover" }}
                            />
                          ) : (
                            <CategoryIcon slug={catSlug} size={20} strokeWidth={1.65} />
                          )}
                        </div>
                      </div>

                      {/* Real work/storefront photos (up to 3) */}
                      {(biz.gallery_photos?.length ?? 0) > 0 && (
                        <div
                          style={{
                            display: "grid",
                            gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
                            gap: "8px",
                          }}
                        >
                          {biz.gallery_photos!.slice(0, 3).map((src, idx) => (
                            <button
                              key={idx}
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setLightboxPhoto(src);
                              }}
                              style={{
                                padding: 0,
                                border: "1px solid #E4E1D8",
                                borderRadius: "8px",
                                overflow: "hidden",
                                aspectRatio: "4 / 3",
                                backgroundColor: "#F0EFEA",
                                cursor: "pointer",
                              }}
                            >
                              <img
                                src={src}
                                alt={`Trabalho de ${biz.display_name} ${idx + 1}`}
                                style={{
                                  width: "100%",
                                  height: "100%",
                                  objectFit: "cover",
                                  display: "block",
                                }}
                              />
                            </button>
                          ))}
                        </div>
                      )}

                      {/* Highlight quote (no italic slop) or description */}
                      {biz.highlight_quote ? (
                        <p
                          style={{
                            margin: 0,
                            paddingLeft: "10px",
                            borderLeft: "2px solid #C7E5D8",
                            fontSize: "13px",
                            color: "#3E3C36",
                            lineHeight: 1.5,
                          }}
                        >
                          &ldquo;{biz.highlight_quote}&rdquo;
                        </p>
                      ) : (
                        <p
                          style={{
                            margin: 0,
                            fontSize: "13px",
                            color: "#5B584F",
                            lineHeight: 1.5,
                          }}
                        >
                          {biz.description ??
                            "Profissional disponível no seu bairro com atendimento direto."}
                        </p>
                      )}

                      {/* Practical local hiring signals */}
                      <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                        {biz.available_this_week !== false && (
                          <span
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "4px",
                              fontSize: "11px",
                              fontWeight: 500,
                              color: "#0F5E40",
                              backgroundColor: "#EAF5F0",
                              border: "1px solid #C7E5D8",
                              padding: "3px 8px",
                              borderRadius: "6px",
                            }}
                          >
                            <Check size={11} strokeWidth={2} />
                            Disponível esta semana
                          </span>
                        )}
                        {biz.visit_fee_label && (
                          <span
                            style={{
                              fontSize: "11px",
                              fontWeight: 500,
                              color: "#3E3C36",
                              backgroundColor: "#F0EFEA",
                              border: "1px solid #E4E1D8",
                              padding: "3px 8px",
                              borderRadius: "6px",
                            }}
                          >
                            {biz.visit_fee_label}
                          </span>
                        )}
                        {biz.hide_exact_address && (
                          <span
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "4px",
                              fontSize: "11px",
                              color: "#5B584F",
                              backgroundColor: "#F7F6F2",
                              border: "1px solid #E4E1D8",
                              padding: "3px 8px",
                              borderRadius: "6px",
                            }}
                          >
                            <Shield size={11} strokeWidth={1.75} />
                            Atende em domicílio
                          </span>
                        )}
                        {(biz.service_neighborhoods ?? []).slice(0, 3).map((nb) => (
                          <span
                            key={nb}
                            style={{
                              fontSize: "11px",
                              color: "#5B584F",
                              backgroundColor: "#F7F6F2",
                              border: "1px solid #E4E1D8",
                              padding: "3px 8px",
                              borderRadius: "6px",
                            }}
                          >
                            {nb}
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* Action buttons */}
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "8px",
                        flexWrap: "wrap",
                        paddingTop: "12px",
                        borderTop: "1px solid #F0EFEA",
                      }}
                    >
                      <Link
                        href={`/p/${biz.slug}`}
                        onClick={(e) => e.stopPropagation()}
                        style={{
                          flex: "1 1 120px",
                          textAlign: "center",
                          padding: "9px 14px",
                          borderRadius: "8px",
                          backgroundColor: "#157F56",
                          color: "#FFFFFF",
                          fontWeight: 600,
                          fontSize: "13px",
                          textDecoration: "none",
                        }}
                      >
                        {biz.service_mode === "quote"
                          ? "Ver perfil"
                          : "Ver perfil e agenda"}
                      </Link>

                      {canQuote && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setQuoteTarget(biz);
                          }}
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "5px",
                            padding: "9px 12px",
                            borderRadius: "8px",
                            border: "1px solid #C7E5D8",
                            backgroundColor: "#EAF5F0",
                            color: "#0F5E40",
                            fontWeight: 600,
                            fontSize: "12px",
                            cursor: "pointer",
                          }}
                        >
                          <MessageCircle size={14} strokeWidth={1.75} />
                          Orçamento
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setIndicateTarget(biz);
                          setIndFeedback(null);
                        }}
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "5px",
                          padding: "9px 11px",
                          borderRadius: "8px",
                          border: "1px solid #E4E1D8",
                          backgroundColor: "#FFFFFF",
                          color: "#3E3C36",
                          fontWeight: 500,
                          fontSize: "12px",
                          cursor: "pointer",
                        }}
                        title="Indicar este profissional para vizinhos"
                      >
                        <ThumbsUp size={13} strokeWidth={1.75} />
                        Indicar
                      </button>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setReportTarget(biz);
                          setReportFeedback(null);
                        }}
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          justifyContent: "center",
                          padding: "9px",
                          borderRadius: "8px",
                          border: "1px solid transparent",
                          backgroundColor: "transparent",
                          color: "#858075",
                          cursor: "pointer",
                        }}
                        title="Denunciar perfil ou avaliação irregular"
                        aria-label={`Denunciar ${biz.display_name}`}
                      >
                        <Flag size={14} strokeWidth={1.65} />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Modal: Indicar Profissional */}
      {indicateTarget && (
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
          onClick={() => setIndicateTarget(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: "100%",
              maxWidth: "440px",
              borderRadius: "16px",
              backgroundColor: "#FFFFFF",
              border: "1px solid #E4E1D8",
              padding: "24px",
              color: "#161614",
              boxShadow: "0 20px 48px rgba(22, 22, 20, 0.18)",
              display: "grid",
              gap: "16px",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px" }}>
              <h3
                style={{
                  margin: 0,
                  fontFamily: "var(--fs-font-display)",
                  fontSize: "18px",
                  fontWeight: 600,
                }}
              >
                Indicar {indicateTarget.display_name}
              </h3>
              <button
                type="button"
                onClick={() => setIndicateTarget(null)}
                aria-label="Fechar"
                style={{
                  background: "transparent",
                  border: "none",
                  color: "#5B584F",
                  cursor: "pointer",
                  padding: "4px",
                }}
              >
                <X size={18} strokeWidth={1.75} />
              </button>
            </div>
            <p style={{ margin: 0, fontSize: "13px", color: "#5B584F", lineHeight: 1.5 }}>
              Sua indicação ajuda vizinhos do bairro a encontrarem profissionais de confiança.
            </p>

            <form onSubmit={handleSubmitIndication} style={{ display: "grid", gap: "12px" }}>
              <div>
                <label style={{ display: "block", fontSize: "12px", fontWeight: 500, color: "#5B584F", marginBottom: "6px" }}>
                  Sua nota
                </label>
                <div style={{ display: "flex", gap: "4px" }}>
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setIndRating(star)}
                      aria-label={`${star} estrelas`}
                      style={{
                        background: "transparent",
                        border: "none",
                        cursor: "pointer",
                        padding: "4px",
                      }}
                    >
                      <Star
                        size={22}
                        fill={star <= indRating ? "#B45309" : "transparent"}
                        color={star <= indRating ? "#B45309" : "#D3CEC2"}
                        strokeWidth={1.65}
                      />
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label style={{ display: "block", fontSize: "12px", fontWeight: 500, color: "#5B584F", marginBottom: "6px" }}>
                  O que você mais elogia (opcional)
                </label>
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
                          border: active ? "1px solid #157F56" : "1px solid #E4E1D8",
                          backgroundColor: active ? "#EAF5F0" : "#F7F6F2",
                          color: active ? "#0F5E40" : "#5B584F",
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
              </div>

              <input
                type="text"
                required
                minLength={2}
                value={indName}
                onChange={(e) => setIndName(e.target.value)}
                placeholder="Seu nome"
                className="fs-dir-input"
              />

              <div>
                <input
                  type="tel"
                  required
                  value={indPhone}
                  onChange={(e) => setIndPhone(e.target.value)}
                  placeholder="Seu WhatsApp com DDD"
                  className="fs-dir-input"
                />
                <span
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "5px",
                    fontSize: "11px",
                    color: "#858075",
                    marginTop: "6px",
                    lineHeight: 1.4,
                  }}
                >
                  <Lock size={11} strokeWidth={1.75} style={{ flexShrink: 0 }} />
                  Usado apenas como antifraude (1 indicação por número). Nunca fica público.
                </span>
              </div>

              <input
                type="text"
                value={indNeighborhood}
                onChange={(e) => setIndNeighborhood(e.target.value)}
                placeholder="Seu bairro (opcional)"
                className="fs-dir-input"
              />

              <textarea
                rows={2}
                value={indComment}
                onChange={(e) => setIndComment(e.target.value)}
                placeholder="Comentário curto sobre o atendimento"
                className="fs-dir-input"
                style={{ resize: "none" }}
              />

              {indFeedback && (
                <div style={{ fontSize: "13px", color: "#0F5E40", fontWeight: 500 }}>
                  {indFeedback}
                </div>
              )}

              <button
                type="submit"
                disabled={indSubmitting}
                style={{
                  padding: "11px 16px",
                  borderRadius: "10px",
                  border: "none",
                  backgroundColor: "#157F56",
                  color: "#FFFFFF",
                  fontWeight: 600,
                  fontSize: "14px",
                  cursor: indSubmitting ? "wait" : "pointer",
                }}
              >
                {indSubmitting ? "Enviando..." : "Confirmar indicação"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Pedir Orçamento Rápido no WhatsApp */}
      {quoteTarget && (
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
          onClick={() => setQuoteTarget(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: "100%",
              maxWidth: "440px",
              borderRadius: "16px",
              backgroundColor: "#FFFFFF",
              border: "1px solid #E4E1D8",
              padding: "24px",
              color: "#161614",
              boxShadow: "0 20px 48px rgba(22, 22, 20, 0.18)",
              display: "grid",
              gap: "16px",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px" }}>
              <h3
                style={{
                  margin: 0,
                  fontFamily: "var(--fs-font-display)",
                  fontSize: "18px",
                  fontWeight: 600,
                }}
              >
                Orçamento — {quoteTarget.display_name}
              </h3>
              <button
                type="button"
                onClick={() => setQuoteTarget(null)}
                aria-label="Fechar"
                style={{
                  background: "transparent",
                  border: "none",
                  color: "#5B584F",
                  cursor: "pointer",
                  padding: "4px",
                }}
              >
                <X size={18} strokeWidth={1.75} />
              </button>
            </div>
            <p style={{ margin: 0, fontSize: "13px", color: "#5B584F", lineHeight: 1.5 }}>
              Informe 3 detalhes para abrir a conversa já organizada no WhatsApp.
            </p>
            <form onSubmit={handleSendWhatsAppQuote} style={{ display: "grid", gap: "12px" }}>
              <input
                type="text"
                required
                value={quoteNeighborhood}
                onChange={(e) => setQuoteNeighborhood(e.target.value)}
                placeholder="Seu bairro"
                className="fs-dir-input"
              />
              <textarea
                rows={3}
                required
                value={quoteText}
                onChange={(e) => setQuoteText(e.target.value)}
                placeholder="Descreva o serviço ou defeito"
                className="fs-dir-input"
                style={{ resize: "none" }}
              />
              <div style={{ fontSize: "13px", color: "#5B584F", display: "grid", gap: "8px" }}>
                <span>Precisa de visita ou retirada em domicílio?</span>
                <div style={{ display: "flex", gap: "8px" }}>
                  {(["sim", "nao"] as const).map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setQuoteNeedsVisit(opt)}
                      style={{
                        flex: 1,
                        padding: "9px 10px",
                        borderRadius: "8px",
                        border:
                          quoteNeedsVisit === opt
                            ? "1px solid #157F56"
                            : "1px solid #E4E1D8",
                        backgroundColor:
                          quoteNeedsVisit === opt ? "#EAF5F0" : "#F7F6F2",
                        color: quoteNeedsVisit === opt ? "#0F5E40" : "#3E3C36",
                        fontWeight: 600,
                        fontSize: "13px",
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
                <MessageCircle size={16} strokeWidth={1.75} />
                Enviar orçamento no WhatsApp
              </button>
              <p style={{ margin: 0, fontSize: "11px", color: "#858075", lineHeight: 1.45 }}>
                O FlowSyncApps apenas conecta você ao profissional. Negociação,
                execução e pagamento são combinados diretamente com o prestador.
              </p>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Denunciar Perfil / Avaliação */}
      {reportTarget && (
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
          onClick={() => setReportTarget(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: "100%",
              maxWidth: "430px",
              borderRadius: "16px",
              backgroundColor: "#FFFFFF",
              border: "1px solid #E4E1D8",
              padding: "24px",
              color: "#161614",
              boxShadow: "0 20px 48px rgba(22, 22, 20, 0.18)",
              display: "grid",
              gap: "14px",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px" }}>
              <h3
                style={{
                  margin: 0,
                  fontFamily: "var(--fs-font-display)",
                  fontSize: "17px",
                  fontWeight: 600,
                }}
              >
                Denunciar — {reportTarget.display_name}
              </h3>
              <button
                type="button"
                onClick={() => setReportTarget(null)}
                aria-label="Fechar"
                style={{ background: "transparent", border: "none", color: "#5B584F", cursor: "pointer", padding: "4px" }}
              >
                <X size={18} strokeWidth={1.75} />
              </button>
            </div>
            <form onSubmit={handleSubmitReport} style={{ display: "grid", gap: "12px" }}>
              <select
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value as ReportReason)}
                className="fs-dir-input"
              >
                <option value="wrong_info">Telefone ou dados incorretos</option>
                <option value="fake_review">Suspeita de indicação falsa</option>
                <option value="scam">Suspeita de golpe ou cobrança indevida</option>
                <option value="offensive">Conteúdo ofensivo</option>
                <option value="other">Outro motivo</option>
              </select>
              <textarea
                rows={3}
                value={reportDetails}
                onChange={(e) => setReportDetails(e.target.value)}
                placeholder="Descreva o ocorrido (opcional)"
                className="fs-dir-input"
                style={{ resize: "none" }}
              />
              {reportFeedback && (
                <div style={{ fontSize: "13px", color: "#0F5E40", fontWeight: 500 }}>
                  {reportFeedback}
                </div>
              )}
              <button
                type="submit"
                disabled={reportSubmitting}
                style={{
                  padding: "11px 16px",
                  borderRadius: "10px",
                  border: "none",
                  backgroundColor: "#B91C1C",
                  color: "#FFFFFF",
                  fontWeight: 600,
                  fontSize: "14px",
                  cursor: reportSubmitting ? "wait" : "pointer",
                }}
              >
                {reportSubmitting ? "Enviando..." : "Enviar denúncia"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Photo Lightbox */}
      {lightboxPhoto && (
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
            alt="Foto ampliada do profissional"
            style={{
              maxWidth: "100%",
              maxHeight: "88vh",
              borderRadius: "12px",
              objectFit: "contain",
            }}
          />
        </div>
      )}

      {/* Platform transparency & legal disclaimer */}
      <div
        style={{
          margin: "8px 0 0",
          fontSize: "12px",
          color: "#858075",
          lineHeight: 1.55,
          textAlign: "center",
          display: "grid",
          gap: "8px",
        }}
      >
        <p style={{ margin: 0 }}>
          Perfis com etiqueta <strong style={{ color: "#5B584F" }}>Patrocinado</strong>{" "}
          são espaços de destaque contratados. Avaliações vêm de clientes
          verificados por telefone ou recibo digital. Negociação e pagamento
          ocorrem diretamente com o profissional.
        </p>
        <div style={{ display: "flex", justifyContent: "center", gap: "16px", flexWrap: "wrap" }}>
          <Link href="/termos" style={{ color: "#5B584F", textDecoration: "underline" }}>
            Termos de uso
          </Link>
          <Link href="/privacidade" style={{ color: "#5B584F", textDecoration: "underline" }}>
            Política de privacidade (LGPD)
          </Link>
        </div>
      </div>

      {/* Consumer-First Native PWA Bottom Bar — Light frosted cartographic bar */}
      <nav
        aria-label="Menu inferior do aplicativo"
        style={{
          position: "fixed",
          bottom: 0,
          left: 0,
          right: 0,
          zIndex: 650,
          backgroundColor: "rgba(255, 255, 255, 0.94)",
          backdropFilter: "blur(12px)",
          borderTop: "1px solid #E4E1D8",
          padding: "8px 12px max(8px, env(safe-area-inset-bottom))",
        }}
      >
        <div
          style={{
            maxWidth: "560px",
            margin: "0 auto",
            display: "grid",
            gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
            gap: "6px",
          }}
        >
          <button
            type="button"
            onClick={() => {
              setOnlyIndicated(false);
              setViewMode("split");
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: "4px",
              padding: "6px 4px",
              borderRadius: "10px",
              border: "none",
              cursor: "pointer",
              color: !onlyIndicated ? "#157F56" : "#5B584F",
              backgroundColor: !onlyIndicated ? "#EAF5F0" : "transparent",
              fontSize: "11px",
              fontWeight: !onlyIndicated ? 600 : 500,
            }}
          >
            <Map size={18} strokeWidth={1.75} aria-hidden="true" />
            <span>Mapa</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setOnlyIndicated(true);
              setViewMode("list");
              window.scrollTo({ top: 180, behavior: "smooth" });
            }}
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: "4px",
              padding: "6px 4px",
              borderRadius: "10px",
              border: "none",
              cursor: "pointer",
              color: onlyIndicated ? "#157F56" : "#5B584F",
              backgroundColor: onlyIndicated ? "#EAF5F0" : "transparent",
              fontSize: "11px",
              fontWeight: onlyIndicated ? 600 : 500,
            }}
          >
            <ThumbsUp size={18} strokeWidth={1.75} aria-hidden="true" />
            <span>Indicados</span>
          </button>

          <Link
            href="/admin"
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: "4px",
              padding: "6px 4px",
              borderRadius: "10px",
              color: "#5B584F",
              textDecoration: "none",
              fontSize: "11px",
              fontWeight: 500,
            }}
          >
            <Briefcase size={18} strokeWidth={1.75} aria-hidden="true" />
            <span>Sou profissional</span>
          </Link>
        </div>
      </nav>
    </div>
  );
}
