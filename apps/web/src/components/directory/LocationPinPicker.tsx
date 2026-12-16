"use client";

import { useEffect, useRef, useState } from "react";
import { LocateFixed, MapPin, Search } from "lucide-react";
import "maplibre-gl/dist/maplibre-gl.css";

interface LocationPinPickerProps {
  latitude: number | null;
  longitude: number | null;
  addressQuery: string;
  onChange: (coords: { latitude: number; longitude: number }) => void;
}

const DEFAULT_LNG_LAT: [number, number] = [-38.5267, -3.7319]; // Fortaleza, CE

const PIN_SVG = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 5.5-8 11-8 11s-8-5.5-8-11a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>`;

export function LocationPinPicker({
  latitude,
  longitude,
  addressQuery,
  onChange,
}: LocationPinPickerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<import("maplibre-gl").Map | null>(null);
  const markerRef = useRef<import("maplibre-gl").Marker | null>(null);
  const mlRef = useRef<typeof import("maplibre-gl") | null>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const [ready, setReady] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function init() {
      const ml = await import("maplibre-gl");
      if (cancelled || !containerRef.current || mapRef.current) return;
      ml.setWorkerUrl("/maplibre-gl-worker.mjs");
      mlRef.current = ml;

      const startCenter: [number, number] =
        latitude !== null && longitude !== null
          ? [longitude, latitude]
          : DEFAULT_LNG_LAT;

      const map = new ml.Map({
        container: containerRef.current,
        style: "https://tiles.openfreemap.org/styles/liberty",
        center: startCenter,
        zoom: latitude !== null ? 15 : 12,
        pitch: 24,
        attributionControl: false,
      });

      map.addControl(new ml.NavigationControl({ showCompass: false }), "top-left");
      map.addControl(new ml.AttributionControl({ compact: true }), "bottom-right");

      map.on("click", (ev) => {
        const nextLat = Number(ev.lngLat.lat.toFixed(6));
        const nextLng = Number(ev.lngLat.lng.toFixed(6));
        onChangeRef.current({ latitude: nextLat, longitude: nextLng });
        setStatusMsg(`Pin marcado em ${nextLat}, ${nextLng}`);
      });

      map.on("load", () => {
        if (!cancelled) setReady(true);
      });

      mapRef.current = map;
    }

    void init();

    return () => {
      cancelled = true;
      if (markerRef.current) {
        markerRef.current.remove();
        markerRef.current = null;
      }
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    const ml = mlRef.current;
    const map = mapRef.current;
    if (!ready || !ml || !map) return;

    if (latitude === null || longitude === null) {
      if (markerRef.current) {
        markerRef.current.remove();
        markerRef.current = null;
      }
      return;
    }

    if (!markerRef.current) {
      const el = document.createElement("div");
      el.innerHTML = `<div style="width:36px;height:36px;border-radius:999px;background:#157F56;border:2.5px solid #FFFFFF;box-shadow:0 4px 12px rgba(22,22,20,0.32);display:flex;align-items:center;justify-content:center;cursor:grab;">${PIN_SVG}</div>`;
      const marker = new ml.Marker({ element: el, draggable: true })
        .setLngLat([longitude, latitude])
        .addTo(map);
      marker.on("dragend", () => {
        const pos = marker.getLngLat();
        onChangeRef.current({
          latitude: Number(pos.lat.toFixed(6)),
          longitude: Number(pos.lng.toFixed(6)),
        });
      });
      markerRef.current = marker;
    } else {
      markerRef.current.setLngLat([longitude, latitude]);
    }

    map.flyTo({
      center: [longitude, latitude],
      zoom: Math.max(map.getZoom(), 15),
      duration: 500,
    });
  }, [latitude, longitude, ready]);

  function handleUseGps() {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setStatusMsg("Seu navegador não suporta GPS automático. Clique direto no mapa.");
      return;
    }
    setBusy(true);
    setStatusMsg("Obtendo sua localização...");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const nextLat = Number(pos.coords.latitude.toFixed(6));
        const nextLng = Number(pos.coords.longitude.toFixed(6));
        onChange({ latitude: nextLat, longitude: nextLng });
        setStatusMsg("Localização capturada pelo GPS. Clique em salvar perfil.");
        setBusy(false);
      },
      () => {
        setStatusMsg("Não foi possível obter o GPS. Busque pelo endereço ou clique no mapa.");
        setBusy(false);
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  async function handleGeocodeAddress() {
    const query = addressQuery.trim();
    if (!query) {
      setStatusMsg("Preencha primeiro o bairro ou a cidade nos campos acima.");
      return;
    }
    setBusy(true);
    setStatusMsg("Buscando endereço no mapa...");
    try {
      const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(
        `${query}, Brasil`,
      )}`;
      const res = await fetch(url, {
        headers: { Accept: "application/json" },
      });
      const list = (await res.json()) as Array<{ lat?: string; lon?: string }>;
      const first = list[0];
      if (first?.lat && first?.lon) {
        const nextLat = Number(Number(first.lat).toFixed(6));
        const nextLng = Number(Number(first.lon).toFixed(6));
        onChange({ latitude: nextLat, longitude: nextLng });
        setStatusMsg("Endereço localizado. Arraste o pin se precisar ajustar.");
      } else {
        setStatusMsg("Endereço não encontrado automaticamente. Clique no mapa para marcar.");
      }
    } catch {
      setStatusMsg("Falha ao buscar endereço. Clique direto no mapa para marcar.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      style={{
        display: "grid",
        gap: "12px",
        padding: "16px",
        borderRadius: "12px",
        border: "1px solid #E4E1D8",
        backgroundColor: "#F7F6F2",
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
          <strong
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              fontSize: "14px",
              fontWeight: 600,
              color: "#161614",
            }}
          >
            <MapPin size={15} color="#157F56" strokeWidth={1.8} />
            Posição no mapa de profissionais
          </strong>
          <span style={{ display: "block", fontSize: "12px", color: "#5B584F", marginTop: "2px" }}>
            Clique no mapa, arraste o pin ou use um dos botões ao lado.
          </span>
        </div>

        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
          <button
            type="button"
            onClick={handleGeocodeAddress}
            disabled={busy}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              padding: "7px 12px",
              borderRadius: "8px",
              border: "1px solid #D3CEC2",
              backgroundColor: "#FFFFFF",
              color: "#161614",
              fontSize: "12px",
              fontWeight: 600,
              cursor: busy ? "wait" : "pointer",
            }}
          >
            <Search size={13} strokeWidth={1.75} />
            Buscar pelo endereço
          </button>
          <button
            type="button"
            onClick={handleUseGps}
            disabled={busy}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              padding: "7px 12px",
              borderRadius: "8px",
              border: "1px solid #D3CEC2",
              backgroundColor: "#FFFFFF",
              color: "#161614",
              fontSize: "12px",
              fontWeight: 600,
              cursor: busy ? "wait" : "pointer",
            }}
          >
            <LocateFixed size={13} color="#157F56" strokeWidth={1.75} />
            Usar meu GPS
          </button>
        </div>
      </div>

      <div
        ref={containerRef}
        style={{
          width: "100%",
          height: "240px",
          borderRadius: "10px",
          overflow: "hidden",
          border: "1px solid #D3CEC2",
        }}
      />

      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "8px",
          flexWrap: "wrap",
          fontSize: "12px",
          color: "#5B584F",
        }}
      >
        <span style={{ fontFamily: "var(--fs-font-mono)", fontVariantNumeric: "tabular-nums" }}>
          {latitude !== null && longitude !== null
            ? `${latitude}, ${longitude}`
            : "Sem pin marcado ainda (aparece apenas na lista)"}
        </span>
        {statusMsg && (
          <span style={{ color: "#157F56", fontWeight: 500 }}>{statusMsg}</span>
        )}
      </div>
    </div>
  );
}
