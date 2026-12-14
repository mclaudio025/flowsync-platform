"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { PublicStorefrontPayload } from "@flowsync/shared-types";
import "leaflet/dist/leaflet.css";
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

const DEFAULT_CENTER: [number, number] = [-3.7319, -38.5267]; // Fortaleza, CE

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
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
  const mapRef = useRef<import("leaflet").Map | null>(null);
  const tileLayerRef = useRef<import("leaflet").TileLayer | null>(null);
  const markersLayerRef = useRef<import("leaflet").LayerGroup | null>(null);
  const leafletRef = useRef<typeof import("leaflet") | null>(null);
  const [mapTheme, setMapTheme] = useState<"dark" | "light">("dark");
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

  // Initialize Leaflet once on client
  useEffect(() => {
    let cancelled = false;

    async function init() {
      const L = await import("leaflet");
      if (cancelled || !containerRef.current || mapRef.current) return;
      leafletRef.current = L;

      const map = L.map(containerRef.current, {
        center: DEFAULT_CENTER,
        zoom: 12,
        zoomControl: true,
        attributionControl: true,
      });

      const tile = L.tileLayer(
        "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
        {
          attribution: "&copy; OpenStreetMap contributors",
          maxZoom: 19,
        },
      ).addTo(map);

      const markersLayer = L.layerGroup().addTo(map);

      mapRef.current = map;
      tileLayerRef.current = tile;
      markersLayerRef.current = markersLayer;
      setReady(true);
    }

    void init();

    return () => {
      cancelled = true;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        tileLayerRef.current = null;
        markersLayerRef.current = null;
      }
    };
  }, []);

  // Switch map theme between dark and light using CSS filter on the tile pane only
  // (keeps OpenStreetMap 100% free / zero API key and keeps pins + popups in true color)
  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;

    const tilePane = map.getPane("tilePane");
    if (tilePane) {
      tilePane.style.filter =
        mapTheme === "dark"
          ? "invert(100%) hue-rotate(180deg) brightness(92%) contrast(92%) saturate(85%)"
          : "none";
    }
  }, [mapTheme, ready]);

  // Render pins whenever businesses, selection, or user location changes
  useEffect(() => {
    const L = leafletRef.current;
    const map = mapRef.current;
    const layer = markersLayerRef.current;
    if (!ready || !L || !map || !layer) return;

    layer.clearLayers();
    const boundsPoints: [number, number][] = [];

    if (userCoords) {
      boundsPoints.push([userCoords.lat, userCoords.lng]);
      const userIcon = L.divIcon({
        className: "fs-user-location-pin",
        html: `<div style="width:18px;height:18px;border-radius:999px;background:#3B82F6;border:3px solid #FFFFFF;box-shadow:0 0 0 8px rgba(59,130,246,0.28);"></div>`,
        iconSize: [18, 18],
        iconAnchor: [9, 9],
      });
      L.marker([userCoords.lat, userCoords.lng], {
        icon: userIcon,
        zIndexOffset: 2000,
      })
        .bindPopup("<strong>Você está aqui</strong>")
        .addTo(layer);
    }

    for (const biz of mappable) {
      const lat = biz.latitude!;
      const lng = biz.longitude!;
      boundsPoints.push([lat, lng]);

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
            ? "#22C55E"
            : "rgba(255,255,255,0.65)";

      const size = isSelected ? 44 : isFeatured ? 40 : 34;

      const icon = L.divIcon({
        className: "fs-business-map-pin",
        html: `
          <div style="
            position:relative;
            width:${size}px;
            height:${size}px;
            border-radius:999px;
            background:${pinColor};
            border:3px solid ${ringColor};
            box-shadow:${isFeatured ? "0 0 0 5px rgba(245,158,11,0.3), 0 6px 18px rgba(0,0,0,0.55)" : "0 4px 12px rgba(0,0,0,0.45)"};
            display:flex;
            align-items:center;
            justify-content:center;
            font-size:${isFeatured ? "18px" : "15px"};
            cursor:pointer;
            transition:transform 0.15s ease;
          ">
            <span>${emoji}</span>
            ${isFeatured ? `<span style="position:absolute;top:-6px;right:-6px;background:#F59E0B;color:#0B1014;font-size:10px;font-weight:800;width:16px;height:16px;border-radius:999px;display:flex;align-items:center;justify-content:center;border:1.5px solid #0B1014;">★</span>` : ""}
          </div>
        `,
        iconSize: [size, size],
        iconAnchor: [size / 2, size / 2],
      });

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
        <div style="min-width:210px;font-family:Inter,system-ui,sans-serif;">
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
          <div style="margin-top:8px;display:flex;gap:6px;">
            <a href="/p/${encodeURIComponent(biz.slug)}" style="display:inline-block;background:#16A34A;color:#FFFFFF;padding:6px 10px;border-radius:7px;font-size:12px;font-weight:700;text-decoration:none;">Ver Perfil</a>
          </div>
        </div>
      `;

      if (biz.hide_exact_address) {
        L.circle([lat, lng], {
          radius: 650,
          color: pinColor,
          weight: 1.5,
          fillColor: pinColor,
          fillOpacity: 0.14,
        }).addTo(layer);
      }

      const marker = L.marker([lat, lng], {
        icon,
        zIndexOffset: isSelected ? 1500 : isFeatured ? 1000 : isIndicated ? 500 : 100,
      })
        .bindPopup(popupHtml)
        .addTo(layer);

      marker.on("click", () => {
        onSelectBusiness(biz.slug);
      });

      if (isSelected) {
        marker.openPopup();
      }
    }

    if (boundsPoints.length === 1) {
      map.setView(boundsPoints[0]!, 14, { animate: true });
    } else if (boundsPoints.length > 1) {
      const bounds = L.latLngBounds(boundsPoints);
      map.fitBounds(bounds, { padding: [42, 42], maxZoom: 14 });
    }
  }, [mappable, selectedSlug, userCoords, ready, onSelectBusiness]);

  return (
    <div
      style={{
        position: "relative",
        borderRadius: "18px",
        overflow: "hidden",
        border: "1px solid rgba(148, 163, 184, 0.18)",
        backgroundColor: "#0D1318",
      }}
    >
      <div ref={containerRef} style={{ width: "100%", height }} />

      {/* Top-right floating map controls */}
      <div
        style={{
          position: "absolute",
          top: "12px",
          right: "12px",
          zIndex: 500,
          display: "flex",
          gap: "8px",
          flexWrap: "wrap",
          justifyContent: "flex-end",
        }}
      >
        <button
          type="button"
          onClick={onRequestLocation}
          disabled={locating}
          style={{
            padding: "8px 12px",
            borderRadius: "10px",
            border: "1px solid rgba(255,255,255,0.16)",
            backgroundColor: "rgba(11, 16, 20, 0.9)",
            color: "#FFFFFF",
            fontSize: "12px",
            fontWeight: 700,
            cursor: locating ? "wait" : "pointer",
            backdropFilter: "blur(8px)",
            boxShadow: "0 4px 12px rgba(0,0,0,0.35)",
          }}
        >
          {locating ? "Localizando..." : "📍 Perto de mim"}
        </button>

        <button
          type="button"
          onClick={() => setMapTheme((t) => (t === "dark" ? "light" : "dark"))}
          style={{
            padding: "8px 12px",
            borderRadius: "10px",
            border: "1px solid rgba(255,255,255,0.16)",
            backgroundColor: "rgba(11, 16, 20, 0.9)",
            color: "#CBD5E1",
            fontSize: "12px",
            fontWeight: 600,
            cursor: "pointer",
            backdropFilter: "blur(8px)",
            boxShadow: "0 4px 12px rgba(0,0,0,0.35)",
          }}
        >
          {mapTheme === "dark" ? "☀️ Mapa claro" : "🌙 Mapa escuro"}
        </button>
      </div>

      {/* Bottom-left pin counter pill */}
      <div
        style={{
          position: "absolute",
          bottom: "12px",
          left: "12px",
          zIndex: 500,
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
