"use client";

import { useEffect, useState } from "react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export function PwaInstallPrompt({
  appName,
  enabled,
  accentColor = "#3157D5",
  accentText = "#FFFFFF",
}: {
  appName: string;
  enabled: boolean;
  accentColor?: string;
  accentText?: string;
}) {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const [isIos, setIsIos] = useState(false);

  useEffect(() => {
    if (!enabled || typeof window === "undefined") return;

    const standalone =
      window.matchMedia?.("(display-mode: standalone)").matches ||
      Boolean((navigator as Navigator & { standalone?: boolean }).standalone);
    if (standalone) {
      setInstalled(true);
      return;
    }

    const ua = navigator.userAgent.toLowerCase();
    setIsIos(/iphone|ipad|ipod/.test(ua));

    const handleBeforeInstall = (event: Event) => {
      event.preventDefault();
      setDeferredPrompt(event as BeforeInstallPromptEvent);
    };
    const handleInstalled = () => {
      setInstalled(true);
      setDeferredPrompt(null);
      setShowGuide(false);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    window.addEventListener("appinstalled", handleInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
      window.removeEventListener("appinstalled", handleInstalled);
    };
  }, [enabled]);

  if (!enabled || installed) return null;

  async function handleInstallClick() {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === "accepted") {
        setInstalled(true);
      }
      setDeferredPrompt(null);
      return;
    }
    setShowGuide(true);
  }

  return (
    <>
      <button
        type="button"
        onClick={() => void handleInstallClick()}
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: "6px",
          padding: "8px 12px",
          borderRadius: "9px",
          border: "none",
          backgroundColor: accentColor,
          color: accentText,
          fontSize: "12px",
          fontWeight: 700,
          whiteSpace: "nowrap",
          cursor: "pointer",
        }}
      >
        <svg
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke={accentText}
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
          <polyline points="7 10 12 15 17 10" />
          <line x1="12" y1="15" x2="12" y2="3" />
        </svg>
        Instalar App
      </button>

      {showGuide ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Instalar aplicativo ${appName}`}
          onClick={() => setShowGuide(false)}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 100,
            backgroundColor: "rgba(6, 11, 24, 0.72)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "20px",
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: "100%",
              maxWidth: "380px",
              borderRadius: "16px",
              backgroundColor: "#FFFFFF",
              color: "#172033",
              padding: "22px",
              boxShadow: "0 20px 50px rgba(0,0,0,0.35)",
            }}
          >
            <h3 style={{ margin: "0 0 8px", fontSize: "18px", fontWeight: 700 }}>
              Instalar {appName} no celular
            </h3>
            <p style={{ margin: "0 0 14px", fontSize: "14px", color: "#475467", lineHeight: 1.55 }}>
              Tenha o ícone de <strong>{appName}</strong> direto na tela inicial
              do seu celular para agendar em 1 toque, sem ocupar espaço na loja de
              apps.
            </p>

            {isIos ? (
              <ol
                style={{
                  margin: "0 0 18px",
                  paddingLeft: "18px",
                  fontSize: "14px",
                  color: "#172033",
                  lineHeight: 1.65,
                }}
              >
                <li>
                  Toque no botão <strong>Compartilhar</strong> (ícone de quadrado
                  com seta para cima) na barra inferior do Safari.
                </li>
                <li>
                  Role e toque em <strong>Adicionar à Tela de Início</strong>.
                </li>
                <li>
                  Toque em <strong>Adicionar</strong> no canto superior direito.
                </li>
              </ol>
            ) : (
              <ol
                style={{
                  margin: "0 0 18px",
                  paddingLeft: "18px",
                  fontSize: "14px",
                  color: "#172033",
                  lineHeight: 1.65,
                }}
              >
                <li>
                  Toque no menu do navegador (<strong>⋮</strong> no canto superior
                  direito do Chrome).
                </li>
                <li>
                  Toque em <strong>Instalar aplicativo</strong> ou{" "}
                  <strong>Adicionar à tela inicial</strong>.
                </li>
                <li>Confirme tocando em <strong>Instalar</strong>.</li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              style={{
                width: "100%",
                padding: "11px 16px",
                borderRadius: "10px",
                border: "none",
                backgroundColor: accentColor,
                color: accentText,
                fontSize: "14px",
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              Entendi
            </button>
          </div>
        </div>
      ) : null}
    </>
  );
}
