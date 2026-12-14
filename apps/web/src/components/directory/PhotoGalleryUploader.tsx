"use client";

import { useState } from "react";

interface PhotoGalleryUploaderProps {
  logoUrl: string | null;
  galleryPhotos: string[];
  rightsConfirmed: boolean;
  disabled?: boolean;
  onChangeLogo: (nextLogo: string | null) => void;
  onChangeGallery: (nextPhotos: string[]) => void;
  onChangeRightsConfirmed: (checked: boolean) => void;
}

async function compressImageFile(
  file: File,
  maxDimension: number,
  quality: number,
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Não foi possível ler a imagem."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Formato de imagem inválido."));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDimension || height > maxDimension) {
          if (width >= height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Navegador sem suporte a compressão de imagem."));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);

        // Prefer WebP for lightweight 4G delivery; fallback to JPEG
        let dataUrl = canvas.toDataURL("image/webp", quality);
        if (!dataUrl.startsWith("data:image/webp")) {
          dataUrl = canvas.toDataURL("image/jpeg", quality);
        }

        // Extra pass if still above ~180 KB string budget
        if (dataUrl.length > 220_000) {
          dataUrl = canvas.toDataURL("image/jpeg", 0.58);
        }

        resolve(dataUrl);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function PhotoGalleryUploader({
  logoUrl,
  galleryPhotos,
  rightsConfirmed,
  disabled = false,
  onChangeLogo,
  onChangeGallery,
  onChangeRightsConfirmed,
}: PhotoGalleryUploaderProps) {
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  async function handleLogoSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setBusy(true);
    setNotice(null);
    try {
      const compressed = await compressImageFile(file, 360, 0.78);
      onChangeLogo(compressed);
      setNotice("Foto de perfil otimizada! Clique em Salvar Perfil abaixo.");
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "Erro ao processar foto.");
    } finally {
      setBusy(false);
    }
  }

  async function handleGallerySelect(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (files.length === 0) return;

    const remaining = Math.max(0, 3 - galleryPhotos.length);
    if (remaining === 0) {
      setNotice("Limite de 3 fotos atingido. Remova uma para adicionar outra.");
      return;
    }

    setBusy(true);
    setNotice(null);
    try {
      const added: string[] = [];
      for (const file of files.slice(0, remaining)) {
        const compressed = await compressImageFile(file, 720, 0.72);
        added.push(compressed);
      }
      onChangeGallery([...galleryPhotos, ...added]);
      setNotice(
        `${added.length} ${added.length === 1 ? "foto otimizada" : "fotos otimizadas"} para 4G! Clique em Salvar Perfil.`,
      );
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "Erro ao processar foto.");
    } finally {
      setBusy(false);
    }
  }

  const hasAnyPhoto = Boolean(logoUrl) || galleryPhotos.length > 0;

  return (
    <div
      style={{
        display: "grid",
        gap: "14px",
        padding: "16px",
        borderRadius: "12px",
        border: "1px solid #E2E8F0",
        backgroundColor: "#F8FAFC",
      }}
    >
      <div>
        <strong style={{ fontSize: "14px", color: "#0F172A", display: "block" }}>
          📷 Foto de Perfil / Fachada e até 3 Fotos de Trabalhos Reais
        </strong>
        <span style={{ fontSize: "12px", color: "#64748B" }}>
          Perfis com foto do rosto, fachada ou trabalhos feitos passam 3x mais confiança no mapa. Otimizamos automaticamente para abrir rápido no 4G.
        </span>
      </div>

      {/* Profile / Avatar Photo */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "14px",
          flexWrap: "wrap",
        }}
      >
        <div
          style={{
            width: "72px",
            height: "72px",
            borderRadius: "16px",
            overflow: "hidden",
            backgroundColor: "#E2E8F0",
            border: "1px solid #CBD5E1",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
            fontSize: "24px",
          }}
        >
          {logoUrl ? (
            <img
              src={logoUrl}
              alt="Foto de perfil"
              style={{ width: "100%", height: "100%", objectFit: "cover" }}
            />
          ) : (
            "📷"
          )}
        </div>

        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", alignItems: "center" }}>
          <label
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              padding: "9px 13px",
              borderRadius: "9px",
              backgroundColor: "#0F172A",
              color: "#FFFFFF",
              fontSize: "12px",
              fontWeight: 700,
              cursor: disabled || busy ? "not-allowed" : "pointer",
              opacity: disabled || busy ? 0.6 : 1,
            }}
          >
            {logoUrl ? "Trocar foto de perfil" : "Escolher foto de perfil / rosto"}
            <input
              type="file"
              accept="image/*"
              onChange={handleLogoSelect}
              disabled={disabled || busy}
              style={{ display: "none" }}
            />
          </label>
          {logoUrl && !disabled && (
            <button
              type="button"
              onClick={() => onChangeLogo(null)}
              style={{
                padding: "8px 10px",
                borderRadius: "8px",
                border: "1px solid #CBD5E1",
                backgroundColor: "#FFFFFF",
                color: "#B91C1C",
                fontSize: "12px",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              Remover
            </button>
          )}
        </div>
      </div>

      {/* Portfolio / Service Photos (max 3) */}
      <div style={{ display: "grid", gap: "8px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
          <span style={{ fontSize: "12px", fontWeight: 700, color: "#334155" }}>
            Fotos dos seus trabalhos / oficina / espaço ({galleryPhotos.length}/3)
          </span>
          {galleryPhotos.length < 3 && !disabled && (
            <label
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                padding: "7px 12px",
                borderRadius: "8px",
                border: "1px solid #16A34A",
                backgroundColor: "rgba(22, 163, 74, 0.1)",
                color: "#15803D",
                fontSize: "12px",
                fontWeight: 700,
                cursor: busy ? "wait" : "pointer",
              }}
            >
              + Adicionar foto ({3 - galleryPhotos.length} restante{3 - galleryPhotos.length === 1 ? "" : "s"})
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={handleGallerySelect}
                disabled={disabled || busy}
                style={{ display: "none" }}
              />
            </label>
          )}
        </div>

        {galleryPhotos.length > 0 && (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
              gap: "10px",
            }}
          >
            {galleryPhotos.map((src, idx) => (
              <div
                key={idx}
                style={{
                  position: "relative",
                  aspectRatio: "4 / 3",
                  borderRadius: "10px",
                  overflow: "hidden",
                  border: "1px solid #CBD5E1",
                  backgroundColor: "#E2E8F0",
                }}
              >
                <img
                  src={src}
                  alt={`Foto de serviço ${idx + 1}`}
                  style={{ width: "100%", height: "100%", objectFit: "cover" }}
                />
                {!disabled && (
                  <button
                    type="button"
                    onClick={() =>
                      onChangeGallery(galleryPhotos.filter((_, i) => i !== idx))
                    }
                    aria-label="Remover foto"
                    style={{
                      position: "absolute",
                      top: "6px",
                      right: "6px",
                      width: "24px",
                      height: "24px",
                      borderRadius: "999px",
                      border: "none",
                      backgroundColor: "rgba(15, 23, 42, 0.85)",
                      color: "#FFFFFF",
                      fontSize: "12px",
                      fontWeight: 800,
                      cursor: "pointer",
                    }}
                  >
                    ✕
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Image Rights Declaration (Dra. Beatriz LGPD/Copyright compliance) */}
      {hasAnyPhoto && (
        <label
          style={{
            display: "flex",
            alignItems: "flex-start",
            gap: "8px",
            fontSize: "12px",
            color: "#334155",
            lineHeight: 1.45,
          }}
        >
          <input
            type="checkbox"
            checked={rightsConfirmed}
            onChange={(e) => onChangeRightsConfirmed(e.target.checked)}
            disabled={disabled}
            style={{ marginTop: "2px" }}
          />
          <span>
            Declaro que as fotos enviadas são reais do meu trabalho/estabelecimento e possuo autoria e autorização de imagem de eventuais pessoas retratadas.
          </span>
        </label>
      )}

      {notice && (
        <div style={{ fontSize: "12px", fontWeight: 600, color: "#0F766E" }}>
          {notice}
        </div>
      )}
    </div>
  );
}
