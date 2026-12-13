"use client";

import { useState } from "react";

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
  contextMessage = "Olá! Estou usando o FlowSyncApps e gostaria de ajuda para configurar meu aplicativo.",
}: {
  variant?: "floating" | "sidebar";
  whatsappNumber?: string;
  contextMessage?: string;
}) {
  const [showSetupHint, setShowSetupHint] = useState(false);
  const digits = getSupportWhatsappDigits(whatsappNumber);
  const hasRealNumber = digits.length >= 10;
  const href = hasRealNumber ? buildWhatsappUrl(digits, contextMessage) : undefined;

  const waIcon = (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
    </svg>
  );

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
            backgroundColor: "#16865B",
            color: "#FFFFFF",
            textDecoration: "none",
            fontSize: "12px",
            fontWeight: 700,
          }}
        >
          {waIcon}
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
            backgroundColor: "#16865B",
            color: "#FFFFFF",
            fontSize: "12px",
            fontWeight: 700,
            cursor: "pointer",
          }}
        >
          {waIcon}
          Suporte Humano
        </button>
        {showSetupHint ? (
          <div
            style={{
              padding: "10px",
              borderRadius: "8px",
              backgroundColor: "#1E1D27",
              border: "1px solid #2E2D3D",
              color: "#CBD5E1",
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

  // Floating button on Landing Page
  if (!href) {
    return (
      <a
        href="/admin"
        style={{
          position: "fixed",
          right: "18px",
          bottom: "18px",
          zIndex: 60,
          display: "inline-flex",
          alignItems: "center",
          gap: "8px",
          padding: "12px 16px",
          borderRadius: "999px",
          backgroundColor: "#16865B",
          color: "#FFFFFF",
          textDecoration: "none",
          fontSize: "13px",
          fontWeight: 700,
          boxShadow: "0 10px 28px rgba(0, 0, 0, 0.32)",
        }}
      >
        {waIcon}
        Precisa de ajuda?
      </a>
    );
  }

  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      style={{
        position: "fixed",
        right: "18px",
        bottom: "18px",
        zIndex: 60,
        display: "inline-flex",
        alignItems: "center",
        gap: "8px",
        padding: "12px 18px",
        borderRadius: "999px",
        backgroundColor: "#16865B",
        color: "#FFFFFF",
        textDecoration: "none",
        fontSize: "13px",
        fontWeight: 700,
        boxShadow: "0 10px 28px rgba(0, 0, 0, 0.32)",
      }}
    >
      {waIcon}
      Falar no WhatsApp
    </a>
  );
}
