"use client";

import { useState } from "react";
import { MessageCircle } from "lucide-react";

function getSupportWhatsappDigits(explicit?: string): string {
  const raw =
    explicit?.trim() || process.env.NEXT_PUBLIC_SUPPORT_WHATSAPP?.trim() || "";
  return raw.replace(/\D/g, "");
}

function buildWhatsappUrl(digits: string, message: string): string {
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function WhatsAppSupportButton({
  variant = "floating",
  whatsappNumber,
  contextMessage = "Olá, estou usando o FlowSyncApps e gostaria de ajuda para configurar meu perfil.",
}: {
  variant?: "floating" | "sidebar";
  whatsappNumber?: string;
  contextMessage?: string;
}) {
  const [showSetupHint, setShowSetupHint] = useState(false);
  const digits = getSupportWhatsappDigits(whatsappNumber);
  const hasRealNumber = digits.length >= 10;
  const href = hasRealNumber ? buildWhatsappUrl(digits, contextMessage) : undefined;

  if (variant === "sidebar") {
    if (href) {
      return (
        <a
          href={href}
          target="_blank"
          rel="noreferrer"
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "8px",
            padding: "9px 12px",
            borderRadius: "8px",
            backgroundColor: "#157F56",
            color: "#FFFFFF",
            textDecoration: "none",
            fontSize: "12px",
            fontWeight: 600,
          }}
        >
          <MessageCircle size={15} strokeWidth={1.75} aria-hidden="true" />
          Suporte no WhatsApp
        </a>
      );
    }

    return (
      <>
        <button
          type="button"
          onClick={() => setShowSetupHint((v) => !v)}
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "8px",
            padding: "9px 12px",
            borderRadius: "8px",
            border: "none",
            backgroundColor: "#157F56",
            color: "#FFFFFF",
            fontSize: "12px",
            fontWeight: 600,
            cursor: "pointer",
          }}
        >
          <MessageCircle size={15} strokeWidth={1.75} aria-hidden="true" />
          Suporte humano
        </button>
        {showSetupHint ? (
          <div
            style={{
              padding: "10px 12px",
              borderRadius: "8px",
              backgroundColor: "#F7F6F2",
              border: "1px solid #E4E1D8",
              color: "#5B584F",
              fontSize: "11px",
              lineHeight: 1.5,
            }}
          >
            Precisa de ajuda? Envie um e-mail para{" "}
            <strong>suporte@flowsyncapps.com.br</strong> ou configure o número
            em <code>NEXT_PUBLIC_SUPPORT_WHATSAPP</code>.
          </div>
        ) : null}
      </>
    );
  }

  // Quiet floating pill on Claro Cartográfico pages
  const floatingStyle: React.CSSProperties = {
    position: "fixed",
    right: "20px",
    bottom: "20px",
    zIndex: 60,
    display: "inline-flex",
    alignItems: "center",
    gap: "8px",
    padding: "10px 16px",
    borderRadius: "999px",
    backgroundColor: "#161614",
    color: "#FFFFFF",
    border: "1px solid #2B2B27",
    textDecoration: "none",
    fontSize: "13px",
    fontWeight: 500,
    boxShadow: "0 8px 24px rgba(22, 22, 20, 0.16)",
  };

  if (!href) {
    return (
      <a href="/admin" style={floatingStyle}>
        <MessageCircle size={15} color="#6EE7B7" strokeWidth={1.75} aria-hidden="true" />
        Precisa de ajuda?
      </a>
    );
  }

  return (
    <a href={href} target="_blank" rel="noreferrer" style={floatingStyle}>
      <MessageCircle size={15} color="#6EE7B7" strokeWidth={1.75} aria-hidden="true" />
      Falar no WhatsApp
    </a>
  );
}
