"use client";

import { useEffect, useRef, useState } from "react";
import "maplibre-gl/dist/maplibre-gl.css";

interface LocationPinPickerProps {
  latitude: number | null;
  longitude: number | null;
  addressQuery: string;
  onChange: (coords: { latitude: number; longitude: number }) => void;
}

const DEFAULT_LNG_LAT: [number, number] = [-38.5267, -3.7319]; // Fortaleza, CE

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
      el.innerHTML = `<div style="width:34px;height:34px;border-radius:999px;background:#16A34A;border:3px solid #FFFFFF;box-shadow:0 5px 14px rgba(0,0,0,0.42);display:flex;align-items:center;justify-content:center;font-size:16px;cursor:grab;">📍</div>`;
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
        setStatusMsg("Localização capturada pelo GPS! Clique em Salvar Perfil.");
        setBusy(false);
      },
      () => {
        setStatusMsg("Não foi possível obter o GPS. Use 'Buscar pelo endereço' ou clique no mapa.");
        setBusy(false);
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  async function handleGeocodeAddress() {
    const query = addressQuery.trim();
    if (!query) {
      setStatusMsg("Preencha primeiro o Bairro ou Cidade nos campos acima.");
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
        setStatusMsg("Endereço localizado! Você pode arrastar o pin para ajustar.");
      } else {
        setStatusMsg("Endereço não encontrado automaticamente. Clique direto no mapa para marcar.");
      }
    } catch {
      setStatusMsg("Falha ao buscar endereço. Clique direto no mapa para marcar seu pin.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      style={{
        display: "grid",
        gap: "10px",
        padding: "14px",
        borderRadius: "12px",
        border: "1px solid #E2E8F0",
        backgroundColor: "#F8FAFC",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "8px",
          flexWrap: "wrap",
        }}
      >
        <div>
          <strong style={{ fontSize: "13px", color: "#0F172A", display: "block" }}>
            📍 Posição no Mapa de Profissionais
          </strong>
          <span style={{ fontSize: "12px", color: "#64748B" }}>
            Clique no mapa, arraste o pin ou use um dos botões ao lado para aparecer no mapa.
          </span>
        </div>

        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
          <button
            type="button"
            className="fs-btn fs-btn-secondary"
            onClick={handleGeocodeAddress}
            disabled={busy}
            style={{ fontSize: "12px", padding: "7px 11px" }}
          >
            🔍 Buscar pelo endereço
          </button>
          <button
            type="button"
            className="fs-btn fs-btn-secondary"
            onClick={handleUseGps}
            disabled={busy}
            style={{ fontSize: "12px", padding: "7px 11px" }}
          >
            📍 Usar meu GPS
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
          border: "1px solid #CBD5E1",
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
          color: "#475569",
        }}
      >
        <span>
          {latitude !== null && longitude !== null
            ? `Coordenadas ativas: ${latitude}, ${longitude}`
            : "Sem pin marcado ainda (aparece apenas na lista, fora do mapa)."}
        </span>
        {statusMsg && (
          <span style={{ color: "#0F766E", fontWeight: 600 }}>{statusMsg}</span>
        )}
      </div>
    </div>
  );
}
