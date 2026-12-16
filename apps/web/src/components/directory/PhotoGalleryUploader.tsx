"use client";

import { useState } from "react";
import { Camera, Plus, X } from "lucide-react";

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

        let dataUrl = canvas.toDataURL("image/webp", quality);
        if (!dataUrl.startsWith("data:image/webp")) {
          dataUrl = canvas.toDataURL("image/jpeg", quality);
        }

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
      setNotice("Foto de perfil otimizada. Clique em salvar perfil abaixo.");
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
        `${added.length} ${added.length === 1 ? "foto otimizada" : "fotos otimizadas"} para 4G. Clique em salvar perfil.`,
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
        gap: "16px",
        padding: "16px",
        borderRadius: "12px",
        border: "1px solid #E4E1D8",
        backgroundColor: "#F7F6F2",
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
          <Camera size={15} color="#157F56" strokeWidth={1.8} />
          Foto de perfil ou fachada e até 3 fotos de trabalho
        </strong>
        <span style={{ display: "block", fontSize: "12px", color: "#5B584F", marginTop: "3px" }}>
          Perfis com fotos reais geram mais confiança no mapa. As imagens são
          otimizadas automaticamente para carregar rápido no celular.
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
            width: "64px",
            height: "64px",
            borderRadius: "12px",
            overflow: "hidden",
            backgroundColor: "#EAE8E1",
            border: "1px solid #D3CEC2",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
            color: "#858075",
          }}
        >
          {logoUrl ? (
            <img
              src={logoUrl}
              alt="Foto de perfil"
              style={{ width: "100%", height: "100%", objectFit: "cover" }}
            />
          ) : (
            <Camera size={22} strokeWidth={1.5} />
          )}
        </div>

        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", alignItems: "center" }}>
          <label
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              padding: "8px 14px",
              borderRadius: "8px",
              backgroundColor: "#161614",
              color: "#FFFFFF",
              fontSize: "12px",
              fontWeight: 600,
              cursor: disabled || busy ? "not-allowed" : "pointer",
              opacity: disabled || busy ? 0.6 : 1,
            }}
          >
            {logoUrl ? "Trocar foto de perfil" : "Escolher foto de perfil"}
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
                padding: "8px 12px",
                borderRadius: "8px",
                border: "1px solid #D3CEC2",
                backgroundColor: "#FFFFFF",
                color: "#B91C1C",
                fontSize: "12px",
                fontWeight: 500,
                cursor: "pointer",
              }}
            >
              Remover
            </button>
          )}
        </div>
      </div>

      {/* Portfolio / Service Photos (max 3) */}
      <div style={{ display: "grid", gap: "10px" }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "8px",
            flexWrap: "wrap",
          }}
        >
          <span style={{ fontSize: "12px", fontWeight: 600, color: "#3E3C36" }}>
            Fotos de trabalhos, oficina ou espaço ({galleryPhotos.length}/3)
          </span>
          {galleryPhotos.length < 3 && !disabled && (
            <label
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "5px",
                padding: "7px 12px",
                borderRadius: "8px",
                border: "1px solid #C7E5D8",
                backgroundColor: "#EAF5F0",
                color: "#0F5E40",
                fontSize: "12px",
                fontWeight: 600,
                cursor: busy ? "wait" : "pointer",
              }}
            >
              <Plus size={14} strokeWidth={2} />
              Adicionar foto ({3 - galleryPhotos.length}{" "}
              {3 - galleryPhotos.length === 1 ? "restante" : "restantes"})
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
                  border: "1px solid #D3CEC2",
                  backgroundColor: "#EAE8E1",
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
                      backgroundColor: "rgba(22, 22, 20, 0.82)",
                      color: "#FFFFFF",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      cursor: "pointer",
                    }}
                  >
                    <X size={13} strokeWidth={2} />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Image Rights Declaration */}
      {hasAnyPhoto && (
        <label
          style={{
            display: "flex",
            alignItems: "flex-start",
            gap: "8px",
            fontSize: "12px",
            color: "#5B584F",
            lineHeight: 1.5,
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
            Declaro que as fotos enviadas são reais do meu trabalho ou
            estabelecimento e possuo autoria e autorização de imagem de pessoas
            eventualmente retratadas.
          </span>
        </label>
      )}

      {notice && (
        <div style={{ fontSize: "12px", fontWeight: 500, color: "#157F56" }}>
          {notice}
        </div>
      )}
    </div>
  );
}
