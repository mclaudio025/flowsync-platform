"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  REVIEW_PRAISE_TAGS,
  type PublicStorefrontPayload,
  type ReportReason,
} from "@flowsync/shared-types";
import { platformApi } from "@/lib/api-client";
import {
  DIRECTORY_CATEGORIES,
  findCategoryMetaBySlug,
  inferCategorySlugForBusiness,
  slugifyPath,
} from "@/lib/directory";
import { ProfessionalsMap } from "./ProfessionalsMap";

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
      setLocationNotice("Seu navegador não suporta GPS automático.");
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
        setLocationNotice("Mostrando profissionais mais próximos de você!");
        setLocating(false);
      },
      () => {
        setLocationNotice("Permissão de GPS negada. Você pode escolher o bairro acima.");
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
      setIndFeedback("Indicação verificada e registrada! Obrigado por ajudar seus vizinhos.");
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
      setReportFeedback("Denúncia registrada. Nossa moderação vai analisar rapidamente.");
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
      `Olá, ${quoteTarget.display_name}! Encontrei seu perfil no mapa do FlowSyncApps e gostaria de pedir um orçamento.`,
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
    <div style={{ display: "grid", gap: "22px" }}>
      {/* Indica+ Inspired Top Location & Search Header */}
      <section
        style={{
          padding: "20px",
          borderRadius: "20px",
          backgroundColor: "#131A20",
          border: "1px solid rgba(148, 163, 184, 0.14)",
          display: "grid",
          gap: "16px",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "flex-end",
            justifyContent: "space-between",
            gap: "14px",
            flexWrap: "wrap",
          }}
        >
          <div style={{ display: "grid", gap: "4px" }}>
            <span
              style={{
                fontSize: "11px",
                fontWeight: 800,
                letterSpacing: "0.08em",
                color: "#22C55E",
                textTransform: "uppercase",
              }}
            >
              LOCALIZAÇÃO
            </span>
            <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
              <select
                value={selectedArea}
                onChange={(e) => setSelectedArea(e.target.value)}
                aria-label="Selecionar bairro ou cidade"
                style={{
                  backgroundColor: "transparent",
                  border: "none",
                  color: "#FFFFFF",
                  fontSize: "20px",
                  fontWeight: 800,
                  padding: "2px 6px 2px 0",
                  cursor: "pointer",
                  outline: "none",
                }}
              >
                <option value="" style={{ backgroundColor: "#131A20", color: "#FFFFFF" }}>
                  Todos os bairros e cidades ▾
                </option>
                {areaOptions.map((area) => (
                  <option
                    key={area}
                    value={area}
                    style={{ backgroundColor: "#131A20", color: "#FFFFFF" }}
                  >
                    {area}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* View Mode Switcher */}
          <div
            style={{
              display: "inline-flex",
              padding: "4px",
              borderRadius: "12px",
              backgroundColor: "#0B1014",
              border: "1px solid rgba(148, 163, 184, 0.16)",
              gap: "4px",
            }}
          >
            {(
              [
                { id: "split", label: "Mapa + Lista" },
                { id: "map", label: "Só Mapa" },
                { id: "list", label: "Só Lista" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setViewMode(opt.id)}
                style={{
                  padding: "7px 12px",
                  borderRadius: "8px",
                  border: "none",
                  backgroundColor:
                    viewMode === opt.id ? "#22C55E" : "transparent",
                  color: viewMode === opt.id ? "#06120A" : "#94A3B8",
                  fontWeight: 700,
                  fontSize: "12px",
                  cursor: "pointer",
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
            padding: "12px 15px",
            borderRadius: "14px",
            backgroundColor: "#0B1014",
            border: "1px solid rgba(148, 163, 184, 0.18)",
          }}
        >
          <span style={{ fontSize: "16px", color: "#22C55E" }}>🔍</span>
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="O que você precisa hoje? (eletrônica, cabeleireiro, pedreiro, diarista, marceneiro...)"
            aria-label="Buscar profissional ou serviço"
            style={{
              flex: 1,
              backgroundColor: "transparent",
              border: "none",
              color: "#F8FAFC",
              fontSize: "15px",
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
                color: "#94A3B8",
                cursor: "pointer",
                fontSize: "13px",
              }}
            >
              Limpar
            </button>
          )}
        </div>

        {locationNotice && (
          <div style={{ fontSize: "12px", color: "#5EEAD4", fontWeight: 600 }}>
            {locationNotice}
          </div>
        )}

        {/* Categories Row — Indica+ Icon Tile Style */}
        <div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              marginBottom: "10px",
            }}
          >
            <strong style={{ fontSize: "15px", color: "#FFFFFF" }}>
              Categorias
            </strong>
            {selectedCategory && (
              <button
                type="button"
                onClick={() => setSelectedCategory("")}
                style={{
                  background: "transparent",
                  border: "none",
                  color: "#22C55E",
                  fontSize: "12px",
                  fontWeight: 700,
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
              gap: "10px",
              overflowX: "auto",
              paddingBottom: "6px",
            }}
          >
            <button
              type="button"
              onClick={() => setSelectedCategory("")}
              style={{
                flex: "0 0 auto",
                width: "84px",
                padding: "11px 8px",
                borderRadius: "14px",
                border:
                  selectedCategory === ""
                    ? "1.5px solid #22C55E"
                    : "1px solid rgba(148, 163, 184, 0.14)",
                backgroundColor:
                  selectedCategory === "" ? "rgba(34, 197, 94, 0.14)" : "#0E1419",
                color: "#FFFFFF",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: "6px",
                cursor: "pointer",
              }}
            >
              <span style={{ fontSize: "20px" }}>🗺️</span>
              <span style={{ fontSize: "11px", fontWeight: 600 }}>Todos</span>
            </button>

            {primaryCategories.map((cat) => {
              const active = selectedCategory === cat.slug;
              return (
                <button
                  key={cat.slug}
                  type="button"
                  onClick={() =>
                    setSelectedCategory(active ? "" : cat.slug)
                  }
                  style={{
                    flex: "0 0 auto",
                    width: "84px",
                    padding: "11px 8px",
                    borderRadius: "14px",
                    border: active
                      ? `1.5px solid ${cat.pinColor}`
                      : "1px solid rgba(148, 163, 184, 0.14)",
                    backgroundColor: active
                      ? `${cat.pinColor}24`
                      : "#0E1419",
                    color: "#FFFFFF",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: "6px",
                    cursor: "pointer",
                  }}
                >
                  <span style={{ fontSize: "20px" }}>{cat.emoji}</span>
                  <span
                    style={{
                      fontSize: "11px",
                      fontWeight: 600,
                      whiteSpace: "nowrap",
                    }}
                  >
                    {cat.shortLabel}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Interactive Map */}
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

      {/* Indica+ Style "Mais indicados do seu bairro" Cards */}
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
              <h2 style={{ margin: 0, fontSize: "22px", color: "#FFFFFF" }}>
                Mais indicados{" "}
                {selectedArea ? `em ${selectedArea}` : "no seu bairro"}
              </h2>
              <p
                style={{
                  margin: "4px 0 0",
                  fontSize: "13px",
                  color: "#94A3B8",
                }}
              >
                {filteredBusinesses.length}{" "}
                {filteredBusinesses.length === 1
                  ? "profissional encontrado"
                  : "profissionais encontrados"}{" "}
                • Ordenado por destaque, proximidade e indicações de vizinhos
              </p>
            </div>
          </div>

          {filteredBusinesses.length === 0 ? (
            <div
              style={{
                padding: "36px 24px",
                borderRadius: "18px",
                border: "1px solid rgba(148, 163, 184, 0.16)",
                backgroundColor: "#131A20",
                textAlign: "center",
              }}
            >
              <h3 style={{ margin: "0 0 8px", fontSize: "19px", color: "#FFFFFF" }}>
                Ainda não temos profissionais cadastrados com esse filtro
              </h3>
              <p style={{ margin: "0 0 18px", fontSize: "14px", color: "#94A3B8" }}>
                Você trabalha nessa área ou região? Cadastre seu estabelecimento
                agora e seja o primeiro indicado no mapa do seu bairro!
              </p>
              <Link
                href="/admin"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "8px",
                  padding: "11px 20px",
                  borderRadius: "10px",
                  backgroundColor: "#22C55E",
                  color: "#06120A",
                  fontWeight: 800,
                  fontSize: "14px",
                  textDecoration: "none",
                }}
              >
                Cadastrar meu estabelecimento no mapa
              </Link>
            </div>
          ) : (
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 300px), 1fr))",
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
                  .join(" • ");
                const canQuote =
                  Boolean(whatsappDigits) &&
                  (biz.service_mode === "quote" || biz.service_mode === "both");

                return (
                  <article
                    key={biz.slug}
                    onClick={() => setSelectedSlug(biz.slug)}
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      justifyContent: "space-between",
                      gap: "14px",
                      padding: "20px",
                      borderRadius: "18px",
                      backgroundColor: "#131A20",
                      border: isSelected
                        ? "1.5px solid #22C55E"
                        : isFeatured
                          ? "1px solid rgba(245, 158, 11, 0.45)"
                          : "1px solid rgba(148, 163, 184, 0.14)",
                      boxShadow: isFeatured
                        ? "0 8px 24px rgba(245, 158, 11, 0.08)"
                        : "none",
                      cursor: "pointer",
                    }}
                  >
                    <div style={{ display: "grid", gap: "10px" }}>
                      {/* Badges + Rating row */}
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          gap: "8px",
                          flexWrap: "wrap",
                        }}
                      >
                        <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                          {isFeatured ? (
                            <span
                              style={{
                                fontSize: "10px",
                                fontWeight: 800,
                                letterSpacing: "0.05em",
                                padding: "4px 8px",
                                borderRadius: "6px",
                                backgroundColor: "rgba(245, 158, 11, 0.18)",
                                color: "#FBBF24",
                              }}
                              title="Espaço impulsionado pelo estabelecimento"
                            >
                              ★ DESTAQUE • PATROCINADO
                            </span>
                          ) : isIndicated ? (
                            <span
                              style={{
                                fontSize: "10px",
                                fontWeight: 800,
                                letterSpacing: "0.05em",
                                padding: "4px 8px",
                                borderRadius: "6px",
                                backgroundColor: "rgba(59, 130, 246, 0.18)",
                                color: "#60A5FA",
                              }}
                              title="Espaço impulsionado pelo estabelecimento"
                            >
                              DESTAQUE • PATROCINADO
                            </span>
                          ) : null}

                          {(biz.indications_count ?? 0) > 0 ? (
                            <span
                              style={{
                                fontSize: "11px",
                                fontWeight: 700,
                                padding: "3px 8px",
                                borderRadius: "6px",
                                backgroundColor: "rgba(34, 197, 94, 0.16)",
                                color: "#4ADE80",
                              }}
                            >
                              👍 INDICADO POR VIZINHOS • ★ {(biz.rating_avg || 5).toFixed(1)} ({biz.indications_count})
                            </span>
                          ) : !isFeatured && !isIndicated ? (
                            <span
                              style={{
                                fontSize: "11px",
                                fontWeight: 700,
                                padding: "3px 8px",
                                borderRadius: "6px",
                                backgroundColor: "rgba(148, 163, 184, 0.12)",
                                color: "#CBD5E1",
                              }}
                            >
                              {catMeta?.emoji} {catMeta?.label ?? biz.business_category}
                            </span>
                          ) : null}
                        </div>

                        {distanceKm !== null && (
                          <span
                            style={{
                              fontSize: "11px",
                              fontWeight: 700,
                              color: "#38BDF8",
                            }}
                          >
                            📍 {formatDistance(distanceKm)}
                          </span>
                        )}
                      </div>

                      {/* Name + Specialty + Avatar badge */}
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
                              fontSize: "19px",
                              fontWeight: 800,
                              color: "#FFFFFF",
                            }}
                          >
                            {biz.display_name}
                          </h3>
                          <p
                            style={{
                              margin: 0,
                              fontSize: "13px",
                              color: "#94A3B8",
                              fontWeight: 500,
                            }}
                          >
                            {catMeta?.emoji} {catMeta?.label ?? biz.business_category}
                            {locationLabel ? ` • ${locationLabel}` : ""}
                          </p>
                        </div>

                        <div
                          style={{
                            width: "56px",
                            height: "56px",
                            borderRadius: "14px",
                            overflow: "hidden",
                            backgroundColor: `${catMeta?.pinColor ?? biz.brand_primary}24`,
                            border: `1px solid ${catMeta?.pinColor ?? biz.brand_primary}55`,
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            fontSize: "24px",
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
                            catMeta?.emoji ?? "📍"
                          )}
                        </div>
                      </div>

                      {/* Real work/storefront photos (up to 3) */}
                      {(biz.gallery_photos?.length ?? 0) > 0 && (
                        <div
                          style={{
                            display: "grid",
                            gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
                            gap: "6px",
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
                                border: "1px solid rgba(148, 163, 184, 0.18)",
                                borderRadius: "8px",
                                overflow: "hidden",
                                aspectRatio: "4 / 3",
                                backgroundColor: "#0B1014",
                                cursor: "pointer",
                              }}
                            >
                              <img
                                src={src}
                                alt={`Trabalho de ${biz.display_name} ${idx + 1}`}
                                style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
                              />
                            </button>
                          ))}
                        </div>
                      )}

                      {/* Highlight quote (Indica+ signature touch) or description */}
                      {biz.highlight_quote ? (
                        <p
                          style={{
                            margin: 0,
                            fontSize: "13px",
                            fontStyle: "italic",
                            color: "#CBD5E1",
                            lineHeight: 1.45,
                          }}
                        >
                          &ldquo;{biz.highlight_quote}&rdquo;
                        </p>
                      ) : (
                        <p
                          style={{
                            margin: 0,
                            fontSize: "13px",
                            color: "#94A3B8",
                            lineHeight: 1.5,
                          }}
                        >
                          {biz.description ??
                            "Profissional disponível no seu bairro com atendimento rápido."}
                        </p>
                      )}

                      {/* Practical local hiring signals (beats Google Maps) */}
                      <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                        {biz.available_this_week !== false && (
                          <span
                            style={{
                              fontSize: "11px",
                              fontWeight: 600,
                              color: "#4ADE80",
                              backgroundColor: "rgba(34, 197, 94, 0.1)",
                              border: "1px solid rgba(34, 197, 94, 0.25)",
                              padding: "3px 8px",
                              borderRadius: "999px",
                            }}
                          >
                            ✓ Disponível esta semana
                          </span>
                        )}
                        {biz.visit_fee_label && (
                          <span
                            style={{
                              fontSize: "11px",
                              fontWeight: 600,
                              color: "#38BDF8",
                              backgroundColor: "rgba(56, 189, 248, 0.1)",
                              border: "1px solid rgba(56, 189, 248, 0.25)",
                              padding: "3px 8px",
                              borderRadius: "999px",
                            }}
                          >
                            💬 {biz.visit_fee_label}
                          </span>
                        )}
                        {biz.hide_exact_address && (
                          <span
                            style={{
                              fontSize: "11px",
                              color: "#94A3B8",
                              backgroundColor: "#0B1014",
                              border: "1px solid rgba(148, 163, 184, 0.14)",
                              padding: "3px 8px",
                              borderRadius: "999px",
                            }}
                          >
                            🛡️ Atende em domicílio
                          </span>
                        )}
                        {(biz.service_neighborhoods ?? []).slice(0, 3).map((nb) => (
                          <span
                            key={nb}
                            style={{
                              fontSize: "11px",
                              color: "#94A3B8",
                              backgroundColor: "#0B1014",
                              border: "1px solid rgba(148, 163, 184, 0.14)",
                              padding: "3px 8px",
                              borderRadius: "999px",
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
                        borderTop: "1px solid rgba(148, 163, 184, 0.1)",
                      }}
                    >
                      <Link
                        href={`/p/${biz.slug}`}
                        onClick={(e) => e.stopPropagation()}
                        style={{
                          flex: "1 1 120px",
                          textAlign: "center",
                          padding: "10px 14px",
                          borderRadius: "10px",
                          backgroundColor: "#22C55E",
                          color: "#06120A",
                          fontWeight: 800,
                          fontSize: "13px",
                          textDecoration: "none",
                        }}
                      >
                        {biz.service_mode === "quote"
                          ? "Ver Perfil"
                          : "Ver Perfil / Agendar"}
                      </Link>

                      {canQuote && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setQuoteTarget(biz);
                          }}
                          style={{
                            padding: "10px 12px",
                            borderRadius: "10px",
                            border: "1px solid rgba(34, 197, 94, 0.35)",
                            backgroundColor: "rgba(34, 197, 94, 0.1)",
                            color: "#4ADE80",
                            fontWeight: 700,
                            fontSize: "12px",
                            cursor: "pointer",
                          }}
                        >
                          💬 Orçamento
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
                          padding: "10px 11px",
                          borderRadius: "10px",
                          border: "1px solid rgba(148, 163, 184, 0.2)",
                          backgroundColor: "#0B1014",
                          color: "#CBD5E1",
                          fontWeight: 600,
                          fontSize: "12px",
                          cursor: "pointer",
                        }}
                        title="Indicar este profissional para vizinhos"
                      >
                        👍 Indicar
                      </button>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setReportTarget(biz);
                          setReportFeedback(null);
                        }}
                        style={{
                          padding: "10px 9px",
                          borderRadius: "10px",
                          border: "1px solid rgba(148, 163, 184, 0.14)",
                          backgroundColor: "transparent",
                          color: "#64748B",
                          fontSize: "12px",
                          cursor: "pointer",
                        }}
                        title="Denunciar perfil ou avaliação irregular"
                        aria-label={`Denunciar ${biz.display_name}`}
                      >
                        🚩
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Modal: Indicar Profissional (Prova Social de Vizinhos) */}
      {indicateTarget && (
        <div
          role="dialog"
          aria-modal="true"
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 1000,
            backgroundColor: "rgba(0, 0, 0, 0.72)",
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
              borderRadius: "20px",
              backgroundColor: "#131A20",
              border: "1px solid rgba(148, 163, 184, 0.22)",
              padding: "22px",
              color: "#F8FAFC",
              display: "grid",
              gap: "14px",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h3 style={{ margin: 0, fontSize: "18px" }}>
                👍 Indicar {indicateTarget.display_name}
              </h3>
              <button
                type="button"
                onClick={() => setIndicateTarget(null)}
                style={{
                  background: "transparent",
                  border: "none",
                  color: "#94A3B8",
                  fontSize: "18px",
                  cursor: "pointer",
                }}
              >
                ✕
              </button>
            </div>
            <p style={{ margin: 0, fontSize: "13px", color: "#94A3B8" }}>
              Sua indicação ajuda vizinhos do bairro a encontrarem profissionais de confiança.
            </p>

            <form onSubmit={handleSubmitIndication} style={{ display: "grid", gap: "12px" }}>
              <div>
                <label style={{ display: "block", fontSize: "12px", color: "#CBD5E1", marginBottom: "6px" }}>
                  Sua nota
                </label>
                <div style={{ display: "flex", gap: "6px" }}>
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setIndRating(star)}
                      style={{
                        fontSize: "22px",
                        background: "transparent",
                        border: "none",
                        cursor: "pointer",
                        color: star <= indRating ? "#FBBF24" : "#334155",
                      }}
                    >
                      ★
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label style={{ display: "block", fontSize: "12px", color: "#CBD5E1", marginBottom: "6px" }}>
                  O que você mais elogia? (opcional)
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
                          padding: "6px 10px",
                          borderRadius: "999px",
                          border: active
                            ? "1.5px solid #22C55E"
                            : "1px solid rgba(148, 163, 184, 0.24)",
                          backgroundColor: active
                            ? "rgba(34, 197, 94, 0.16)"
                            : "#0B1014",
                          color: active ? "#4ADE80" : "#CBD5E1",
                          fontSize: "11px",
                          fontWeight: 700,
                          cursor: "pointer",
                        }}
                      >
                        {active ? "✓ " : ""}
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
                placeholder="Seu nome (ex.: Carlos M.)"
                style={{
                  padding: "11px 13px",
                  borderRadius: "10px",
                  border: "1px solid rgba(148, 163, 184, 0.22)",
                  backgroundColor: "#0B1014",
                  color: "#FFFFFF",
                  fontSize: "14px",
                }}
              />

              <div>
                <input
                  type="tel"
                  required
                  value={indPhone}
                  onChange={(e) => setIndPhone(e.target.value)}
                  placeholder="Seu WhatsApp com DDD (ex.: 85 99999-0000)"
                  style={{
                    width: "100%",
                    boxSizing: "border-box",
                    padding: "11px 13px",
                    borderRadius: "10px",
                    border: "1px solid rgba(148, 163, 184, 0.22)",
                    backgroundColor: "#0B1014",
                    color: "#FFFFFF",
                    fontSize: "14px",
                  }}
                />
                <span style={{ display: "block", fontSize: "11px", color: "#94A3B8", marginTop: "4px" }}>
                  🔒 Usado apenas como antifraude (1 indicação por número). Nunca aparece publicamente e não enviamos spam.
                </span>
              </div>

              <input
                type="text"
                value={indNeighborhood}
                onChange={(e) => setIndNeighborhood(e.target.value)}
                placeholder="Seu bairro (opcional)"
                style={{
                  padding: "11px 13px",
                  borderRadius: "10px",
                  border: "1px solid rgba(148, 163, 184, 0.22)",
                  backgroundColor: "#0B1014",
                  color: "#FFFFFF",
                  fontSize: "14px",
                }}
              />

              <textarea
                rows={2}
                value={indComment}
                onChange={(e) => setIndComment(e.target.value)}
                placeholder="Comentário curto (ex.: Trabalho impecável e pontual!)"
                style={{
                  padding: "11px 13px",
                  borderRadius: "10px",
                  border: "1px solid rgba(148, 163, 184, 0.22)",
                  backgroundColor: "#0B1014",
                  color: "#FFFFFF",
                  fontSize: "14px",
                  resize: "none",
                }}
              />

              {indFeedback && (
                <div style={{ fontSize: "13px", color: "#4ADE80", fontWeight: 600 }}>
                  {indFeedback}
                </div>
              )}

              <button
                type="submit"
                disabled={indSubmitting}
                style={{
                  padding: "12px",
                  borderRadius: "10px",
                  border: "none",
                  backgroundColor: "#22C55E",
                  color: "#06120A",
                  fontWeight: 800,
                  fontSize: "14px",
                  cursor: indSubmitting ? "wait" : "pointer",
                }}
              >
                {indSubmitting ? "Enviando..." : "Confirmar Indicação"}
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
            backgroundColor: "rgba(0, 0, 0, 0.72)",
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
              borderRadius: "20px",
              backgroundColor: "#131A20",
              border: "1px solid rgba(34, 197, 94, 0.35)",
              padding: "22px",
              color: "#F8FAFC",
              display: "grid",
              gap: "14px",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h3 style={{ margin: 0, fontSize: "18px" }}>
                💬 Orçamento Rápido — {quoteTarget.display_name}
              </h3>
              <button
                type="button"
                onClick={() => setQuoteTarget(null)}
                style={{
                  background: "transparent",
                  border: "none",
                  color: "#94A3B8",
                  fontSize: "18px",
                  cursor: "pointer",
                }}
              >
                ✕
              </button>
            </div>
            <p style={{ margin: 0, fontSize: "13px", color: "#94A3B8" }}>
              Responda 3 itens rápidos para receber um orçamento mais preciso direto no WhatsApp:
            </p>
            <form onSubmit={handleSendWhatsAppQuote} style={{ display: "grid", gap: "10px" }}>
              <input
                type="text"
                required
                value={quoteNeighborhood}
                onChange={(e) => setQuoteNeighborhood(e.target.value)}
                placeholder="1. Qual é o seu bairro?"
                style={{
                  padding: "11px 13px",
                  borderRadius: "10px",
                  border: "1px solid rgba(148, 163, 184, 0.22)",
                  backgroundColor: "#0B1014",
                  color: "#FFFFFF",
                  fontSize: "14px",
                }}
              />
              <textarea
                rows={3}
                required
                value={quoteText}
                onChange={(e) => setQuoteText(e.target.value)}
                placeholder="2. O que você precisa? (ex.: TV Samsung 50'' sem imagem / trocar 3 tomadas / assentar piso)"
                style={{
                  padding: "11px 13px",
                  borderRadius: "10px",
                  border: "1px solid rgba(148, 163, 184, 0.22)",
                  backgroundColor: "#0B1014",
                  color: "#FFFFFF",
                  fontSize: "14px",
                  resize: "none",
                }}
              />
              <label style={{ fontSize: "13px", color: "#CBD5E1", display: "grid", gap: "6px" }}>
                3. Precisa de visita ou retirada em domicílio?
                <div style={{ display: "flex", gap: "8px" }}>
                  {(["sim", "nao"] as const).map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setQuoteNeedsVisit(opt)}
                      style={{
                        flex: 1,
                        padding: "9px",
                        borderRadius: "9px",
                        border:
                          quoteNeedsVisit === opt
                            ? "1.5px solid #22C55E"
                            : "1px solid rgba(148, 163, 184, 0.22)",
                        backgroundColor:
                          quoteNeedsVisit === opt
                            ? "rgba(34, 197, 94, 0.16)"
                            : "#0B1014",
                        color: "#FFFFFF",
                        fontWeight: 700,
                        fontSize: "13px",
                        cursor: "pointer",
                      }}
                    >
                      {opt === "sim" ? "Sim, no meu endereço" : "Não, levo até o local"}
                    </button>
                  ))}
                </div>
              </label>
              <button
                type="submit"
                style={{
                  padding: "12px",
                  borderRadius: "10px",
                  border: "none",
                  backgroundColor: "#22C55E",
                  color: "#06120A",
                  fontWeight: 800,
                  fontSize: "14px",
                  cursor: "pointer",
                }}
              >
                Enviar orçamento no WhatsApp agora
              </button>
              <p style={{ margin: 0, fontSize: "11px", color: "#64748B", lineHeight: 1.45 }}>
                Aviso: o FlowSyncApps apenas conecta você ao profissional. Negociação, execução e pagamento são combinados diretamente com o prestador.
              </p>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Denunciar Perfil / Avaliação (CDC / Trust & Safety) */}
      {reportTarget && (
        <div
          role="dialog"
          aria-modal="true"
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 1000,
            backgroundColor: "rgba(0, 0, 0, 0.72)",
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
              borderRadius: "20px",
              backgroundColor: "#131A20",
              border: "1px solid rgba(239, 68, 68, 0.35)",
              padding: "22px",
              color: "#F8FAFC",
              display: "grid",
              gap: "12px",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h3 style={{ margin: 0, fontSize: "17px" }}>
                🚩 Denunciar — {reportTarget.display_name}
              </h3>
              <button
                type="button"
                onClick={() => setReportTarget(null)}
                style={{ background: "transparent", border: "none", color: "#94A3B8", fontSize: "18px", cursor: "pointer" }}
              >
                ✕
              </button>
            </div>
            <form onSubmit={handleSubmitReport} style={{ display: "grid", gap: "10px" }}>
              <select
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value as ReportReason)}
                style={{
                  padding: "11px 13px",
                  borderRadius: "10px",
                  border: "1px solid rgba(148, 163, 184, 0.22)",
                  backgroundColor: "#0B1014",
                  color: "#FFFFFF",
                  fontSize: "14px",
                }}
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
                placeholder="Descreva rapidamente o que aconteceu (opcional)..."
                style={{
                  padding: "11px 13px",
                  borderRadius: "10px",
                  border: "1px solid rgba(148, 163, 184, 0.22)",
                  backgroundColor: "#0B1014",
                  color: "#FFFFFF",
                  fontSize: "14px",
                  resize: "none",
                }}
              />
              {reportFeedback && (
                <div style={{ fontSize: "13px", color: "#4ADE80", fontWeight: 600 }}>
                  {reportFeedback}
                </div>
              )}
              <button
                type="submit"
                disabled={reportSubmitting}
                style={{
                  padding: "11px",
                  borderRadius: "10px",
                  border: "none",
                  backgroundColor: "#EF4444",
                  color: "#FFFFFF",
                  fontWeight: 700,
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
            backgroundColor: "rgba(0, 0, 0, 0.88)",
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
              borderRadius: "14px",
              objectFit: "contain",
            }}
          />
        </div>
      )}

      {/* Platform transparency & legal disclaimer + /termos & /privacidade */}
      <div
        style={{
          margin: "4px 0 0",
          fontSize: "12px",
          color: "#64748B",
          lineHeight: 1.55,
          textAlign: "center",
          display: "grid",
          gap: "8px",
        }}
      >
        <p style={{ margin: 0 }}>
          Transparência: perfis com etiqueta <strong>Patrocinado</strong> são espaços de destaque contratados. O selo{" "}
          <strong>Indicado por vizinhos</strong> vem exclusivamente de avaliações verificadas por telefone. O FlowSyncApps atua como guia de descoberta local — negociação e pagamento ocorrem diretamente com o profissional.
        </p>
        <div style={{ display: "flex", justifyContent: "center", gap: "16px", flexWrap: "wrap" }}>
          <Link href="/termos" style={{ color: "#94A3B8", textDecoration: "underline" }}>
            Termos de Uso
          </Link>
          <Link href="/privacidade" style={{ color: "#94A3B8", textDecoration: "underline" }}>
            Política de Privacidade (LGPD)
          </Link>
        </div>
      </div>

      {/* Consumer-First Native PWA Bottom Bar (Mapa • Indicados • Sou Profissional) */}
      <nav
        aria-label="Menu inferior do aplicativo"
        style={{
          position: "fixed",
          bottom: 0,
          left: 0,
          right: 0,
          zIndex: 650,
          backgroundColor: "rgba(11, 16, 20, 0.96)",
          backdropFilter: "blur(12px)",
          borderTop: "1px solid rgba(148, 163, 184, 0.16)",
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
              gap: "3px",
              padding: "6px 4px",
              borderRadius: "10px",
              border: "none",
              cursor: "pointer",
              color: !onlyIndicated ? "#22C55E" : "#CBD5E1",
              backgroundColor: !onlyIndicated
                ? "rgba(34, 197, 94, 0.14)"
                : "transparent",
              fontSize: "11px",
              fontWeight: !onlyIndicated ? 700 : 600,
            }}
          >
            <span style={{ fontSize: "17px", lineHeight: 1 }}>🗺️</span>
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
              gap: "3px",
              padding: "6px 4px",
              borderRadius: "10px",
              border: "none",
              cursor: "pointer",
              color: onlyIndicated ? "#22C55E" : "#CBD5E1",
              backgroundColor: onlyIndicated
                ? "rgba(34, 197, 94, 0.14)"
                : "transparent",
              fontSize: "11px",
              fontWeight: onlyIndicated ? 700 : 600,
            }}
          >
            <span style={{ fontSize: "17px", lineHeight: 1 }}>👍</span>
            <span>Indicados</span>
          </button>

          <Link
            href="/admin"
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: "3px",
              padding: "6px 4px",
              borderRadius: "10px",
              color: "#CBD5E1",
              textDecoration: "none",
              fontSize: "11px",
              fontWeight: 600,
            }}
          >
            <span style={{ fontSize: "17px", lineHeight: 1 }}>🏢</span>
            <span>Sou Profissional</span>
          </Link>
        </div>
      </nav>
    </div>
  );
}
