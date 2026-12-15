"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { PublicStorefrontPayload } from "@flowsync/shared-types";
import { Building2, LocateFixed, Moon, Sun } from "lucide-react";
import "maplibre-gl/dist/maplibre-gl.css";
import { getCategoryPinSvg } from "@/components/CategoryIcon";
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
    label: "3D Ruas",
    pitch: 34,
  },
  dark: {
    url: "https://tiles.openfreemap.org/styles/dark",
    label: "Escuro",
    pitch: 18,
  },
  positron: {
    url: "https://tiles.openfreemap.org/styles/positron",
    label: "Limpo",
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
            color: catMeta?.pinColor ?? b.brand_primary ?? "#157F56",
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
        "fill-opacity": 0.12,
      },
    });
    map.addLayer({
      id: "fs-approx-areas-line",
      type: "line",
      source: "fs-approx-areas",
      paint: {
        "line-color": ["get", "color"],
        "line-width": 1.5,
        "line-opacity": 0.72,
      },
    });
  }, [mappable]);

  // Initialize MapLibre GL once on client — preserves static worker URL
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

  // Render crisp SVG markers, popups, LGPD circles & fit bounds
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
      el.innerHTML = `<div style="width:16px;height:16px;border-radius:999px;background:#161614;border:3px solid #FFFFFF;box-shadow:0 2px 8px rgba(22,22,20,0.35);"></div>`;
      const userMarker = new ml.Marker({ element: el })
        .setLngLat([userCoords.lng, userCoords.lat])
        .setPopup(
          new ml.Popup({ offset: 12 }).setHTML(
            `<div style="font-family:Inter,system-ui,sans-serif;font-size:12px;font-weight:600;color:#161614;">Sua localização</div>`,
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
      const pinColor = catMeta?.pinColor ?? biz.brand_primary ?? "#157F56";
      const iconSvg = getCategoryPinSvg(catSlug);
      const isFeatured = biz.featured_tier === "featured";
      const isIndicated = biz.featured_tier === "indicated";
      const isSelected = selectedSlug === biz.slug;

      const ringColor = isSelected
        ? "#161614"
        : isFeatured
          ? "#B45309"
          : "#FFFFFF";

      const size = isSelected ? 40 : isFeatured ? 38 : 34;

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
          border:2.5px solid ${ringColor};
          box-shadow:0 4px 12px rgba(22,22,20,0.28);
          display:flex;
          align-items:center;
          justify-content:center;
          cursor:pointer;
          transition:transform 160ms cubic-bezier(0.22,1,0.36,1);
        ">
          ${iconSvg}
          ${
            isFeatured
              ? `<span style="position:absolute;top:-5px;right:-5px;background:#FEF6E7;color:#B45309;font-size:9px;font-weight:700;width:15px;height:15px;border-radius:999px;display:flex;align-items:center;justify-content:center;border:1.5px solid #B45309;">★</span>`
              : ""
          }
        </div>
      `;

      const badgeHtml = isFeatured || isIndicated
        ? `<span style="background:#FEF6E7;color:#B45309;border:1px solid #F3DFB5;padding:2px 6px;border-radius:6px;font-size:10px;font-weight:600;">Patrocinado</span>`
        : "";

      const ratingHtml =
        (biz.indications_count ?? 0) > 0
          ? `<div style="font-size:12px;color:#0F5E40;font-weight:500;margin-top:6px;font-variant-numeric:tabular-nums;">Indicado por ${biz.indications_count} ${biz.indications_count === 1 ? "vizinho" : "vizinhos"} · ${(biz.rating_avg || 5).toFixed(1)}</div>`
          : "";

      const locationText = [biz.neighborhood, biz.city]
        .filter(Boolean)
        .join(" · ");

      const areaNote = biz.hide_exact_address
        ? `<div style="font-size:11px;color:#5B584F;margin-top:3px;">Atendimento em domicílio (área aproximada)</div>`
        : "";

      const visitFeeHtml = biz.visit_fee_label
        ? `<div style="font-size:11px;color:#5B584F;margin-top:3px;">${escapeHtml(biz.visit_fee_label)}</div>`
        : "";

      const avatarHtml = biz.logo_url
        ? `<img src="${escapeHtml(biz.logo_url)}" alt="" style="width:38px;height:38px;border-radius:8px;object-fit:cover;flex-shrink:0;border:1px solid #E4E1D8;" />`
        : "";

      const popupHtml = `
        <div style="min-width:210px;font-family:Inter,system-ui,sans-serif;">
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:6px;">
            ${badgeHtml}
            <span style="font-size:11px;color:#858075;font-weight:500;">${escapeHtml(catMeta?.label ?? biz.business_category)}</span>
          </div>
          <div style="display:flex;align-items:center;gap:10px;">
            ${avatarHtml}
            <div>
              <div style="font-weight:600;font-size:14px;color:#161614;line-height:1.25;">${escapeHtml(biz.display_name)}</div>
              ${locationText ? `<div style="font-size:12px;color:#5B584F;margin-top:2px;">${escapeHtml(locationText)}</div>` : ""}
            </div>
          </div>
          ${areaNote}
          ${visitFeeHtml}
          ${ratingHtml}
          <div style="margin-top:10px;display:flex;gap:6px;">
            <a href="/p/${encodeURIComponent(biz.slug)}" style="display:inline-block;background:#157F56;color:#FFFFFF;padding:6px 12px;border-radius:8px;font-size:12px;font-weight:600;text-decoration:none;">Ver perfil</a>
          </div>
        </div>
      `;

      const popup = new ml.Popup({
        offset: 20,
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

  const themeIcon = (key: VectorMapTheme) => {
    if (key === "liberty") return <Building2 size={13} strokeWidth={1.75} aria-hidden="true" />;
    if (key === "dark") return <Moon size={13} strokeWidth={1.75} aria-hidden="true" />;
    return <Sun size={13} strokeWidth={1.75} aria-hidden="true" />;
  };

  return (
    <div
      style={{
        position: "relative",
        borderRadius: "16px",
        overflow: "hidden",
        border: "1px solid #E4E1D8",
        backgroundColor: "#EFECE4",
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
          gap: "8px",
          flexWrap: "wrap",
          justifyContent: "flex-end",
          maxWidth: "calc(100% - 64px)",
        }}
      >
        <button
          type="button"
          onClick={onRequestLocation}
          disabled={locating}
          className="fs-map-floating-btn"
          style={{ cursor: locating ? "wait" : "pointer" }}
        >
          <LocateFixed size={14} color="#157F56" strokeWidth={1.85} aria-hidden="true" />
          {locating ? "Localizando..." : "Perto de mim"}
        </button>

        <div
          style={{
            display: "inline-flex",
            padding: "3px",
            borderRadius: "8px",
            backgroundColor: "rgba(255, 255, 255, 0.94)",
            border: "1px solid #D3CEC2",
            backdropFilter: "blur(8px)",
            boxShadow: "0 2px 10px rgba(22, 22, 20, 0.1)",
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
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "5px",
                  padding: "5px 9px",
                  borderRadius: "6px",
                  border: "none",
                  backgroundColor: active ? "#161614" : "transparent",
                  color: active ? "#FFFFFF" : "#5B584F",
                  fontSize: "12px",
                  fontWeight: active ? 600 : 500,
                  cursor: "pointer",
                  whiteSpace: "nowrap",
                  transition:
                    "background-color 160ms cubic-bezier(0.22, 1, 0.36, 1), color 160ms cubic-bezier(0.22, 1, 0.36, 1)",
                }}
              >
                {themeIcon(styleKey)}
                {MAP_STYLES[styleKey].label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Bottom-left pin counter pill */}
      <div
        className="fs-tabular"
        style={{
          position: "absolute",
          bottom: "12px",
          left: "12px",
          zIndex: 10,
          padding: "6px 12px",
          borderRadius: "999px",
          backgroundColor: "rgba(255, 255, 255, 0.94)",
          border: "1px solid #D3CEC2",
          color: "#161614",
          fontSize: "12px",
          fontWeight: 500,
          backdropFilter: "blur(8px)",
          boxShadow: "0 2px 8px rgba(22, 22, 20, 0.08)",
        }}
      >
        {mappable.length > 0
          ? `${mappable.length} ${mappable.length === 1 ? "profissional no mapa" : "profissionais no mapa"}`
          : "Nenhum pin com GPS neste filtro — veja a lista abaixo"}
      </div>
    </div>
  );
}
