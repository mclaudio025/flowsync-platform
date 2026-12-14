"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { PublicStorefrontPayload } from "@flowsync/shared-types";
import "maplibre-gl/dist/maplibre-gl.css";
import {
  findCategoryMetaBySlug,
  inferCategorySlugForBusiness,
} from "@/lib/directory";

interface ProfessionalsMapProps {
  businesses: PublicStorefrontPayload[];
  selectedSlug: string | null;
  onSelectBusiness: (slug: string) => void;
  userCoords: { lat: number; lng: number } | null;
  onRequestLocation: () => void;
  locating?: boolean;
  height?: string;
}

type VectorMapTheme = "liberty" | "dark" | "positron";

const MAP_STYLES: Record<
  VectorMapTheme,
  { url: string; label: string; pitch: number }
> = {
  liberty: {
    url: "https://tiles.openfreemap.org/styles/liberty",
    label: "🏙️ 3D Ruas",
    pitch: 34,
  },
  dark: {
    url: "https://tiles.openfreemap.org/styles/dark",
    label: "🌙 Escuro",
    pitch: 18,
  },
  positron: {
    url: "https://tiles.openfreemap.org/styles/positron",
    label: "☀️ Limpo",
    pitch: 0,
  },
};

const DEFAULT_CENTER_LNG_LAT: [number, number] = [-38.5267, -3.7319]; // Fortaleza, CE

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function buildCirclePolygon(
  lng: number,
  lat: number,
  radiusMeters: number,
  steps = 48,
): [number, number][] {
  const latDeg = radiusMeters / 111320;
  const lngDeg =
    radiusMeters / (111320 * Math.max(0.1, Math.cos((lat * Math.PI) / 180)));
  const ring: [number, number][] = [];
  for (let i = 0; i <= steps; i += 1) {
    const theta = (i / steps) * 2 * Math.PI;
    ring.push([lng + lngDeg * Math.cos(theta), lat + latDeg * Math.sin(theta)]);
  }
  return ring;
}

export function ProfessionalsMap({
  businesses,
  selectedSlug,
  onSelectBusiness,
  userCoords,
  onRequestLocation,
  locating = false,
  height = "400px",
}: ProfessionalsMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<import("maplibre-gl").Map | null>(null);
  const mlRef = useRef<typeof import("maplibre-gl") | null>(null);
  const markersRef = useRef<import("maplibre-gl").Marker[]>([]);
  const onSelectRef = useRef(onSelectBusiness);
  onSelectRef.current = onSelectBusiness;

  const [mapTheme, setMapTheme] = useState<VectorMapTheme>("liberty");
  const appliedThemeRef = useRef<VectorMapTheme>("liberty");
  const [ready, setReady] = useState(false);

  const mappable = useMemo(
    () =>
      businesses.filter(
        (b) =>
          typeof b.latitude === "number" &&
          typeof b.longitude === "number" &&
          Number.isFinite(b.latitude) &&
          Number.isFinite(b.longitude),
      ),
    [businesses],
  );

  // Sync LGPD approximate neighborhood circles (650m radius for home-service pros)
  const syncApproxCircles = useCallback(() => {
    const map = mapRef.current;
    if (!map || !map.isStyleLoaded()) return;

    const features = mappable
      .filter((b) => b.hide_exact_address)
      .map((b) => {
        const catMeta = findCategoryMetaBySlug(inferCategorySlugForBusiness(b));
        return {
          type: "Feature" as const,
          properties: {
            color: catMeta?.pinColor ?? b.brand_primary ?? "#22C55E",
          },
          geometry: {
            type: "Polygon" as const,
            coordinates: [buildCirclePolygon(b.longitude!, b.latitude!, 650)],
          },
        };
      });

    const data = {
      type: "FeatureCollection" as const,
      features,
    };

    const existingSource = map.getSource("fs-approx-areas") as
      | import("maplibre-gl").GeoJSONSource
      | undefined;

    if (existingSource) {
      existingSource.setData(data);
      return;
    }

    map.addSource("fs-approx-areas", { type: "geojson", data });
    map.addLayer({
      id: "fs-approx-areas-fill",
      type: "fill",
      source: "fs-approx-areas",
      paint: {
        "fill-color": ["get", "color"],
        "fill-opacity": 0.16,
      },
    });
    map.addLayer({
      id: "fs-approx-areas-line",
      type: "line",
      source: "fs-approx-areas",
      paint: {
        "line-color": ["get", "color"],
        "line-width": 1.8,
        "line-opacity": 0.75,
      },
    });
  }, [mappable]);

  // Initialize MapLibre GL once on client
  useEffect(() => {
    let cancelled = false;

    async function init() {
      const ml = await import("maplibre-gl");
      if (cancelled || !containerRef.current || mapRef.current) return;
      ml.setWorkerUrl("/maplibre-gl-worker.mjs");
      mlRef.current = ml;

      const map = new ml.Map({
        container: containerRef.current,
        style: MAP_STYLES.liberty.url,
        center: DEFAULT_CENTER_LNG_LAT,
        zoom: 12.2,
        pitch: MAP_STYLES.liberty.pitch,
        attributionControl: false,
      });

      map.addControl(
        new ml.NavigationControl({ showCompass: true, visualizePitch: true }),
        "top-left",
      );
      map.addControl(
        new ml.AttributionControl({ compact: true }),
        "bottom-right",
      );

      map.on("load", () => {
        if (!cancelled) setReady(true);
      });

      mapRef.current = map;
    }

    void init();

    return () => {
      cancelled = true;
      for (const m of markersRef.current) {
        m.remove();
      }
      markersRef.current = [];
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, []);

  // Switch vector style smoothly only when the user picks a different theme
  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map || appliedThemeRef.current === mapTheme) return;

    appliedThemeRef.current = mapTheme;
    const target = MAP_STYLES[mapTheme];
    map.setStyle(target.url);
    map.easeTo({ pitch: target.pitch, duration: 450 });

    const onStyleLoad = () => {
      syncApproxCircles();
    };
    map.once("style.load", onStyleLoad);
    return () => {
      map.off("style.load", onStyleLoad);
    };
  }, [mapTheme, ready, syncApproxCircles]);

  // Render markers, popups, LGPD circles & fit bounds
  useEffect(() => {
    const ml = mlRef.current;
    const map = mapRef.current;
    if (!ready || !ml || !map) return;

    for (const m of markersRef.current) {
      m.remove();
    }
    markersRef.current = [];

    if (map.isStyleLoaded()) {
      syncApproxCircles();
    }

    const bounds = new ml.LngLatBounds();
    let pointsCount = 0;

    if (userCoords) {
      bounds.extend([userCoords.lng, userCoords.lat]);
      pointsCount += 1;

      const el = document.createElement("div");
      el.innerHTML = `<div style="width:18px;height:18px;border-radius:999px;background:#3B82F6;border:3px solid #FFFFFF;box-shadow:0 0 0 8px rgba(59,130,246,0.3);"></div>`;
      const userMarker = new ml.Marker({ element: el })
        .setLngLat([userCoords.lng, userCoords.lat])
        .setPopup(
          new ml.Popup({ offset: 14 }).setHTML(
            `<div style="font-family:Inter,system-ui,sans-serif;font-size:12px;font-weight:700;color:#0F172A;">📍 Você está aqui</div>`,
          ),
        )
        .addTo(map);
      markersRef.current.push(userMarker);
    }

    for (const biz of mappable) {
      const lng = biz.longitude!;
      const lat = biz.latitude!;
      bounds.extend([lng, lat]);
      pointsCount += 1;

      const catSlug = inferCategorySlugForBusiness(biz);
      const catMeta = findCategoryMetaBySlug(catSlug);
      const pinColor = catMeta?.pinColor ?? biz.brand_primary ?? "#22C55E";
      const emoji = catMeta?.emoji ?? "📍";
      const isFeatured = biz.featured_tier === "featured";
      const isIndicated = biz.featured_tier === "indicated";
      const isSelected = selectedSlug === biz.slug;

      const ringColor = isSelected
        ? "#FFFFFF"
        : isFeatured
          ? "#F59E0B"
          : isIndicated
            ? "#3B82F6"
            : "rgba(255,255,255,0.88)";

      const size = isSelected ? 46 : isFeatured ? 42 : 36;

      const el = document.createElement("div");
      el.style.zIndex = isSelected
        ? "40"
        : isFeatured
          ? "30"
          : isIndicated
            ? "20"
            : "10";
      el.innerHTML = `
        <div style="
          position:relative;
          width:${size}px;
          height:${size}px;
          border-radius:999px;
          background:${pinColor};
          border:3px solid ${ringColor};
          box-shadow:${
            isFeatured
              ? "0 0 0 5px rgba(245,158,11,0.32), 0 8px 20px rgba(0,0,0,0.48)"
              : "0 5px 14px rgba(0,0,0,0.42)"
          };
          display:flex;
          align-items:center;
          justify-content:center;
          font-size:${isFeatured ? "19px" : "16px"};
          cursor:pointer;
          transition:transform 0.15s ease;
        ">
          <span>${emoji}</span>
          ${
            isFeatured
              ? `<span style="position:absolute;top:-6px;right:-6px;background:#F59E0B;color:#0B1014;font-size:10px;font-weight:800;width:17px;height:17px;border-radius:999px;display:flex;align-items:center;justify-content:center;border:1.5px solid #0B1014;">★</span>`
              : ""
          }
        </div>
      `;

      const badgeHtml = isFeatured
        ? `<span style="background:#FEF3C7;color:#92400E;padding:2px 6px;border-radius:999px;font-size:10px;font-weight:800;">★ DESTAQUE • PATROCINADO</span>`
        : isIndicated
          ? `<span style="background:#DBEAFE;color:#1E40AF;padding:2px 6px;border-radius:999px;font-size:10px;font-weight:800;">PATROCINADO</span>`
          : "";

      const ratingHtml =
        (biz.indications_count ?? 0) > 0
          ? `<div style="font-size:12px;color:#15803D;font-weight:600;margin-top:4px;">👍 Indicado por ${biz.indications_count} ${biz.indications_count === 1 ? "vizinho" : "vizinhos"} (★ ${(biz.rating_avg || 5).toFixed(1)})</div>`
          : "";

      const locationText = [biz.neighborhood, biz.city]
        .filter(Boolean)
        .join(" • ");

      const areaNote = biz.hide_exact_address
        ? `<div style="font-size:11px;color:#0F766E;margin-top:2px;">🛡️ Atendimento em domicílio (área aproximada)</div>`
        : "";

      const visitFeeHtml = biz.visit_fee_label
        ? `<div style="font-size:11px;color:#475569;margin-top:2px;">💬 ${escapeHtml(biz.visit_fee_label)}</div>`
        : "";

      const avatarHtml = biz.logo_url
        ? `<img src="${escapeHtml(biz.logo_url)}" alt="" style="width:40px;height:40px;border-radius:10px;object-fit:cover;flex-shrink:0;border:1px solid #E2E8F0;" />`
        : "";

      const popupHtml = `
        <div style="min-width:205px;font-family:Inter,system-ui,sans-serif;padding:2px;">
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:6px;">
            ${badgeHtml}
            <span style="font-size:11px;color:#64748B;font-weight:600;">${escapeHtml(catMeta?.label ?? biz.business_category)}</span>
          </div>
          <div style="display:flex;align-items:center;gap:9px;">
            ${avatarHtml}
            <div>
              <div style="font-weight:700;font-size:14px;color:#0F172A;">${escapeHtml(biz.display_name)}</div>
              ${locationText ? `<div style="font-size:12px;color:#64748B;margin-top:2px;">📍 ${escapeHtml(locationText)}</div>` : ""}
            </div>
          </div>
          ${areaNote}
          ${visitFeeHtml}
          ${ratingHtml}
          <div style="margin-top:9px;display:flex;gap:6px;">
            <a href="/p/${encodeURIComponent(biz.slug)}" style="display:inline-block;background:#16A34A;color:#FFFFFF;padding:6px 11px;border-radius:7px;font-size:12px;font-weight:700;text-decoration:none;">Ver Perfil</a>
          </div>
        </div>
      `;

      const popup = new ml.Popup({
        offset: 22,
        maxWidth: "260px",
      }).setHTML(popupHtml);

      el.addEventListener("click", () => {
        onSelectRef.current(biz.slug);
      });

      const marker = new ml.Marker({ element: el })
        .setLngLat([lng, lat])
        .setPopup(popup)
        .addTo(map);

      if (isSelected) {
        marker.togglePopup();
      }

      markersRef.current.push(marker);
    }

    if (pointsCount === 1) {
      const only = userCoords
        ? ([userCoords.lng, userCoords.lat] as [number, number])
        : ([mappable[0]!.longitude!, mappable[0]!.latitude!] as [number, number]);
      map.flyTo({ center: only, zoom: 14.5, duration: 600 });
    } else if (pointsCount > 1) {
      map.fitBounds(bounds, { padding: 54, maxZoom: 14.8, duration: 650 });
    }
  }, [mappable, selectedSlug, userCoords, ready, syncApproxCircles]);

  return (
    <div
      style={{
        position: "relative",
        borderRadius: "18px",
        overflow: "hidden",
        border: "1px solid rgba(148, 163, 184, 0.2)",
        backgroundColor: "#0D1318",
        boxShadow: "0 16px 40px rgba(0, 0, 0, 0.35)",
      }}
    >
      <div ref={containerRef} style={{ width: "100%", height }} />

      {/* Top-right floating controls: GPS + 3 Vector Map Styles */}
      <div
        style={{
          position: "absolute",
          top: "12px",
          right: "12px",
          zIndex: 10,
          display: "flex",
          gap: "6px",
          flexWrap: "wrap",
          justifyContent: "flex-end",
          maxWidth: "calc(100% - 64px)",
        }}
      >
        <button
          type="button"
          onClick={onRequestLocation}
          disabled={locating}
          style={{
            padding: "7px 11px",
            borderRadius: "10px",
            border: "1px solid rgba(255,255,255,0.2)",
            backgroundColor: "rgba(11, 16, 20, 0.88)",
            color: "#FFFFFF",
            fontSize: "12px",
            fontWeight: 700,
            cursor: locating ? "wait" : "pointer",
            backdropFilter: "blur(8px)",
            boxShadow: "0 4px 12px rgba(0,0,0,0.3)",
          }}
        >
          {locating ? "Localizando..." : "📍 Perto de mim"}
        </button>

        <div
          style={{
            display: "inline-flex",
            padding: "3px",
            borderRadius: "10px",
            backgroundColor: "rgba(11, 16, 20, 0.88)",
            border: "1px solid rgba(255,255,255,0.16)",
            backdropFilter: "blur(8px)",
            gap: "2px",
          }}
        >
          {(["liberty", "dark", "positron"] as const).map((styleKey) => {
            const active = mapTheme === styleKey;
            return (
              <button
                key={styleKey}
                type="button"
                onClick={() => setMapTheme(styleKey)}
                style={{
                  padding: "5px 8px",
                  borderRadius: "7px",
                  border: "none",
                  backgroundColor: active ? "#22C55E" : "transparent",
                  color: active ? "#06120A" : "#CBD5E1",
                  fontSize: "11px",
                  fontWeight: active ? 800 : 600,
                  cursor: "pointer",
                  whiteSpace: "nowrap",
                }}
              >
                {MAP_STYLES[styleKey].label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Bottom-left pin counter pill */}
      <div
        style={{
          position: "absolute",
          bottom: "12px",
          left: "12px",
          zIndex: 10,
          padding: "6px 11px",
          borderRadius: "999px",
          backgroundColor: "rgba(11, 16, 20, 0.88)",
          border: "1px solid rgba(148, 163, 184, 0.22)",
          color: "#E2E8F0",
          fontSize: "12px",
          fontWeight: 600,
          backdropFilter: "blur(8px)",
        }}
      >
        {mappable.length > 0
          ? `${mappable.length} ${mappable.length === 1 ? "profissional no mapa" : "profissionais no mapa"}`
          : "Nenhum pin com GPS neste filtro ainda — veja a lista abaixo"}
      </div>
    </div>
  );
}
