"use client";

import { useEffect, useState } from "react";
import { Download } from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export function PwaInstallPrompt({
  appName,
  enabled,
  accentColor = "#157F56",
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
          borderRadius: "8px",
          border: "none",
          backgroundColor: accentColor,
          color: accentText,
          fontSize: "13px",
          fontWeight: 600,
          whiteSpace: "nowrap",
          cursor: "pointer",
          transition: "opacity 160ms cubic-bezier(0.22, 1, 0.36, 1)",
        }}
      >
        <Download size={14} strokeWidth={1.8} aria-hidden="true" />
        Instalar app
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
            zIndex: 1000,
            backgroundColor: "rgba(22, 22, 20, 0.56)",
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
              border: "1px solid #E4E1D8",
              color: "#161614",
              padding: "24px",
              boxShadow: "0 16px 40px rgba(22, 22, 20, 0.16)",
            }}
          >
            <h3
              style={{
                margin: "0 0 8px",
                fontFamily: "var(--fs-font-display)",
                fontSize: "18px",
                fontWeight: 600,
              }}
            >
              Instalar {appName} no celular
            </h3>
            <p
              style={{
                margin: "0 0 16px",
                fontSize: "14px",
                color: "#5B584F",
                lineHeight: 1.55,
              }}
            >
              Adicione o ícone de <strong>{appName}</strong> na tela inicial
              para abrir em um toque, sem passar pela loja de aplicativos.
            </p>

            {isIos ? (
              <ol
                style={{
                  margin: "0 0 20px",
                  paddingLeft: "18px",
                  fontSize: "14px",
                  color: "#161614",
                  lineHeight: 1.65,
                }}
              >
                <li>
                  Toque em <strong>Compartilhar</strong> na barra inferior do
                  Safari.
                </li>
                <li>
                  Role e toque em <strong>Adicionar à Tela de Início</strong>.
                </li>
                <li>
                  Confirme tocando em <strong>Adicionar</strong>.
                </li>
              </ol>
            ) : (
              <ol
                style={{
                  margin: "0 0 20px",
                  paddingLeft: "18px",
                  fontSize: "14px",
                  color: "#161614",
                  lineHeight: 1.65,
                }}
              >
                <li>
                  Toque no menu do navegador (<strong>⋮</strong> no canto
                  superior direito do Chrome).
                </li>
                <li>
                  Escolha <strong>Instalar aplicativo</strong> ou{" "}
                  <strong>Adicionar à tela inicial</strong>.
                </li>
                <li>
                  Confirme tocando em <strong>Instalar</strong>.
                </li>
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
                fontWeight: 600,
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
