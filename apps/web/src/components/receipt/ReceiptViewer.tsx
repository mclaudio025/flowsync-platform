"use client";

import { useState } from "react";
import Link from "next/link";
import { REVIEW_PRAISE_TAGS, type ServiceReceipt } from "@flowsync/shared-types";
import {
  ArrowLeft,
  BadgeCheck,
  Check,
  ExternalLink,
  Lock,
  Printer,
  Star,
} from "lucide-react";
import { BrandMark } from "@/components/BrandMark";
import { platformApi } from "@/lib/api-client";

interface ReceiptViewerProps {
  receipt: ServiceReceipt;
  business: {
    slug: string;
    display_name: string;
    business_category: string;
    phone: string | null;
    neighborhood: string | null;
    city: string | null;
    state: string | null;
    logo_url: string | null;
    brand_primary: string;
  };
}

const PAYMENT_LABELS: Record<string, string> = {
  pix: "Pix",
  dinheiro: "Dinheiro",
  cartao_credito: "Cartão de crédito",
  cartao_debito: "Cartão de débito",
  transferencia: "Transferência bancária",
};

function formatBrl(cents: number): string {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(cents / 100);
}

function formatDatePtBr(iso: string): string {
  try {
    return new Date(iso).toLocaleString("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

const INPUT_STYLE: React.CSSProperties = {
  width: "100%",
  boxSizing: "border-box",
  padding: "10px 12px",
  borderRadius: "10px",
  border: "1px solid #D3CEC2",
  backgroundColor: "#F7F6F2",
  color: "#161614",
  fontSize: "14px",
  outline: "none",
};

export function ReceiptViewer({ receipt, business }: ReceiptViewerProps) {
  const [reviewed, setReviewed] = useState(Boolean(receipt.reviewed_at));
  const [stars, setStars] = useState(5);
  const [selectedTags, setSelectedTags] = useState<string[]>(["Pontual"]);
  const [authorName, setAuthorName] = useState(receipt.customer_name);
  const [authorPhone, setAuthorPhone] = useState(receipt.customer_phone ?? "");
  const [authorNeighborhood, setAuthorNeighborhood] = useState(
    business.neighborhood ?? "",
  );
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ tone: "ok" | "err"; text: string } | null>(
    null,
  );

  function toggleTag(tag: string) {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag].slice(0, 5),
    );
  }

  async function handleVerifiedReviewSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!authorName.trim() || !authorPhone.trim()) return;
    setSubmitting(true);
    setFeedback(null);
    try {
      await platformApi.addBusinessIndication(business.slug, {
        author_name: authorName.trim(),
        author_phone: authorPhone.trim(),
        author_neighborhood: authorNeighborhood.trim() || null,
        rating: stars,
        tags: selectedTags,
        comment: comment.trim() || null,
        receipt_code: receipt.receipt_code,
      });
      setReviewed(true);
      setFeedback({
        tone: "ok",
        text: "Avaliação verificada registrada. Obrigado por ajudar outros moradores do bairro.",
      });
    } catch (err) {
      setFeedback({
        tone: "err",
        text: err instanceof Error ? err.message : "Não foi possível enviar sua avaliação.",
      });
    } finally {
      setSubmitting(false);
    }
  }

  const location = [business.neighborhood, business.city, business.state]
    .filter(Boolean)
    .join(" · ");

  return (
    <div
      style={{
        minHeight: "100vh",
        backgroundColor: "#F7F6F2",
        color: "#161614",
        fontFamily: "var(--fs-font-sans)",
      }}
    >
      {/* Quiet Top Bar */}
      <header
        style={{
          borderBottom: "1px solid #E4E1D8",
          backgroundColor: "rgba(247, 246, 242, 0.94)",
          backdropFilter: "blur(10px)",
        }}
      >
        <div
          style={{
            maxWidth: "560px",
            margin: "0 auto",
            padding: "12px 16px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "12px",
          }}
        >
          <BrandMark href="/" size={24} />
          <Link
            href="/profissionais"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              fontSize: "13px",
              fontWeight: 500,
              color: "#5B584F",
              textDecoration: "none",
            }}
          >
            <ArrowLeft size={14} strokeWidth={1.75} />
            Mapa do bairro
          </Link>
        </div>
      </header>

      <main
        style={{
          maxWidth: "560px",
          margin: "0 auto",
          padding: "28px 16px 72px",
          display: "grid",
          gap: "20px",
        }}
      >
        {/* Tactile Paper Digital Receipt */}
        <article
          style={{
            backgroundColor: "#FFFFFF",
            color: "#161614",
            borderRadius: "16px",
            border: "1px solid #E4E1D8",
            padding: "24px",
            boxShadow: "0 10px 28px rgba(22, 22, 20, 0.05)",
            display: "grid",
            gap: "20px",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "flex-start",
              justifyContent: "space-between",
              gap: "12px",
              borderBottom: "1px dashed #D3CEC2",
              paddingBottom: "16px",
              flexWrap: "wrap",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
              {business.logo_url ? (
                <img
                  src={business.logo_url}
                  alt={business.display_name}
                  style={{
                    width: "44px",
                    height: "44px",
                    borderRadius: "10px",
                    objectFit: "cover",
                    border: "1px solid #E4E1D8",
                  }}
                />
              ) : (
                <div
                  style={{
                    width: "44px",
                    height: "44px",
                    borderRadius: "10px",
                    backgroundColor: "#161614",
                    color: "#FFFFFF",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontFamily: "var(--fs-font-display)",
                    fontWeight: 600,
                    fontSize: "16px",
                    flexShrink: 0,
                  }}
                >
                  {business.display_name.slice(0, 2).toUpperCase()}
                </div>
              )}
              <div>
                <span
                  style={{
                    fontSize: "12px",
                    fontWeight: 500,
                    color: "#157F56",
                  }}
                >
                  Recibo digital de serviço
                </span>
                <h1
                  style={{
                    margin: "2px 0 0",
                    fontFamily: "var(--fs-font-display)",
                    fontSize: "19px",
                    fontWeight: 600,
                    color: "#161614",
                  }}
                >
                  {business.display_name}
                </h1>
                {location && (
                  <div style={{ fontSize: "12px", color: "#5B584F", marginTop: "2px" }}>
                    {location}
                  </div>
                )}
              </div>
            </div>

            <div style={{ textAlign: "right" }}>
              <div style={{ fontSize: "11px", color: "#858075", fontWeight: 500 }}>
                Código
              </div>
              <div
                style={{
                  fontSize: "13px",
                  fontWeight: 500,
                  fontFamily: "var(--fs-font-mono)",
                  fontVariantNumeric: "tabular-nums",
                  color: "#161614",
                  backgroundColor: "#F7F6F2",
                  border: "1px solid #E4E1D8",
                  padding: "3px 8px",
                  borderRadius: "6px",
                  marginTop: "2px",
                }}
              >
                {receipt.receipt_code}
              </div>
            </div>
          </div>

          {/* Amount block */}
          <div
            style={{
              padding: "16px",
              borderRadius: "12px",
              backgroundColor: "#F7F6F2",
              border: "1px solid #E4E1D8",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "12px",
            }}
          >
            <div>
              <div style={{ fontSize: "12px", color: "#5B584F", fontWeight: 500 }}>
                Valor recebido
              </div>
              <div
                style={{
                  fontFamily: "var(--fs-font-mono)",
                  fontVariantNumeric: "tabular-nums",
                  fontSize: "28px",
                  fontWeight: 500,
                  color: "#161614",
                  marginTop: "2px",
                }}
              >
                {formatBrl(receipt.amount_cents)}
              </div>
            </div>
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "5px",
                padding: "5px 10px",
                borderRadius: "999px",
                backgroundColor: "#EAF5F0",
                border: "1px solid #C7E5D8",
                color: "#0F5E40",
                fontSize: "12px",
                fontWeight: 600,
              }}
            >
              <Check size={13} strokeWidth={2} />
              Pago via {PAYMENT_LABELS[receipt.payment_method] ?? receipt.payment_method}
            </span>
          </div>

          {/* Details list */}
          <dl
            style={{
              margin: 0,
              display: "grid",
              gap: "12px",
              fontSize: "14px",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", gap: "16px" }}>
              <dt style={{ color: "#858075" }}>Recebido de</dt>
              <dd style={{ margin: 0, fontWeight: 600, color: "#161614", textAlign: "right" }}>
                {receipt.customer_name}
              </dd>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", gap: "16px" }}>
              <dt style={{ color: "#858075" }}>Referente a</dt>
              <dd style={{ margin: 0, fontWeight: 500, color: "#161614", textAlign: "right" }}>
                {receipt.service_description}
              </dd>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", gap: "16px" }}>
              <dt style={{ color: "#858075" }}>Data e hora</dt>
              <dd
                style={{
                  margin: 0,
                  fontFamily: "var(--fs-font-mono)",
                  fontVariantNumeric: "tabular-nums",
                  fontSize: "13px",
                  color: "#3E3C36",
                  textAlign: "right",
                }}
              >
                {formatDatePtBr(receipt.issued_at)}
              </dd>
            </div>
            {receipt.issuer_document && (
              <div style={{ display: "flex", justifyContent: "space-between", gap: "16px" }}>
                <dt style={{ color: "#858075" }}>CPF / CNPJ</dt>
                <dd
                  style={{
                    margin: 0,
                    fontFamily: "var(--fs-font-mono)",
                    fontVariantNumeric: "tabular-nums",
                    fontSize: "13px",
                    color: "#3E3C36",
                    textAlign: "right",
                  }}
                >
                  {receipt.issuer_document}
                </dd>
              </div>
            )}
            {receipt.notes && (
              <div
                style={{
                  marginTop: "4px",
                  padding: "12px",
                  borderRadius: "10px",
                  backgroundColor: "#F7F6F2",
                  border: "1px solid #E4E1D8",
                  fontSize: "13px",
                  color: "#5B584F",
                  lineHeight: 1.5,
                }}
              >
                <strong style={{ color: "#161614", fontWeight: 600 }}>Observações:</strong>{" "}
                {receipt.notes}
              </div>
            )}
          </dl>

          {/* Actions */}
          <div
            style={{
              display: "flex",
              gap: "10px",
              flexWrap: "wrap",
              paddingTop: "16px",
              borderTop: "1px solid #F0EFEA",
            }}
          >
            <button
              type="button"
              onClick={() => window.print()}
              style={{
                flex: "1 1 170px",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "8px",
                padding: "10px 14px",
                borderRadius: "10px",
                border: "1px solid #D3CEC2",
                backgroundColor: "#FFFFFF",
                color: "#161614",
                fontWeight: 600,
                fontSize: "13px",
                cursor: "pointer",
              }}
            >
              <Printer size={15} strokeWidth={1.75} />
              Imprimir ou PDF
            </button>
            <Link
              href={`/p/${business.slug}`}
              style={{
                flex: "1 1 170px",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "8px",
                padding: "10px 14px",
                borderRadius: "10px",
                backgroundColor: "#161614",
                color: "#FFFFFF",
                fontWeight: 600,
                fontSize: "13px",
                textDecoration: "none",
              }}
            >
              Ver perfil do profissional
              <ExternalLink size={14} strokeWidth={1.75} />
            </Link>
          </div>

          <p
            style={{
              margin: 0,
              fontSize: "11px",
              color: "#858075",
              textAlign: "center",
              lineHeight: 1.5,
            }}
          >
            Comprovante digital emitido via FlowSyncApps. Não substitui Nota
            Fiscal de Serviços (NFS-e).
          </p>
        </article>

        {/* Verified Service Review Box */}
        <section
          style={{
            backgroundColor: "#FFFFFF",
            border: "1px solid #C7E5D8",
            borderRadius: "16px",
            padding: "24px",
            display: "grid",
            gap: "16px",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "8px",
              flexWrap: "wrap",
            }}
          >
            <h2
              style={{
                margin: 0,
                fontFamily: "var(--fs-font-display)",
                fontSize: "19px",
                fontWeight: 600,
                color: "#161614",
              }}
            >
              Como foi o atendimento?
            </h2>
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "5px",
                fontSize: "12px",
                fontWeight: 600,
                padding: "4px 10px",
                borderRadius: "999px",
                backgroundColor: "#EAF5F0",
                border: "1px solid #C7E5D8",
                color: "#0F5E40",
              }}
            >
              <BadgeCheck size={14} strokeWidth={1.85} />
              Serviço verificado
            </span>
          </div>

          {reviewed ? (
            <div
              style={{
                padding: "16px",
                borderRadius: "12px",
                backgroundColor: "#EAF5F0",
                border: "1px solid #C7E5D8",
                color: "#0F5E40",
                fontSize: "14px",
                fontWeight: 500,
                lineHeight: 1.55,
              }}
            >
              {feedback?.text ??
                "Este recibo já possui uma avaliação verificada registrada. Obrigado por fortalecer profissionais de confiança no bairro."}
            </div>
          ) : (
            <form onSubmit={handleVerifiedReviewSubmit} style={{ display: "grid", gap: "12px" }}>
              <p style={{ margin: 0, fontSize: "13px", color: "#5B584F", lineHeight: 1.5 }}>
                Sua nota recebe o selo <strong style={{ color: "#161614" }}>Serviço verificado</strong>{" "}
                e ajuda moradores do bairro a escolherem com segurança.
              </p>

              {/* Stars */}
              <div style={{ display: "flex", gap: "6px", alignItems: "center" }}>
                {[1, 2, 3, 4, 5].map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setStars(s)}
                    aria-label={`${s} estrelas`}
                    style={{
                      background: "transparent",
                      border: "none",
                      cursor: "pointer",
                      padding: "2px",
                    }}
                  >
                    <Star
                      size={24}
                      fill={s <= stars ? "#B45309" : "transparent"}
                      color={s <= stars ? "#B45309" : "#D3CEC2"}
                      strokeWidth={1.65}
                    />
                  </button>
                ))}
                <span
                  style={{
                    fontFamily: "var(--fs-font-mono)",
                    fontVariantNumeric: "tabular-nums",
                    fontSize: "14px",
                    fontWeight: 500,
                    color: "#161614",
                    marginLeft: "6px",
                  }}
                >
                  {stars}.0
                </span>
              </div>

              {/* Praise Tags */}
              <div style={{ display: "grid", gap: "8px" }}>
                <span style={{ fontSize: "12px", color: "#5B584F", fontWeight: 500 }}>
                  O que você mais elogia
                </span>
                <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                  {REVIEW_PRAISE_TAGS.map((tag) => {
                    const active = selectedTags.includes(tag);
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => toggleTag(tag)}
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "4px",
                          padding: "6px 11px",
                          borderRadius: "999px",
                          border: active ? "1px solid #157F56" : "1px solid #E4E1D8",
                          backgroundColor: active ? "#EAF5F0" : "#F7F6F2",
                          color: active ? "#0F5E40" : "#5B584F",
                          fontSize: "12px",
                          fontWeight: active ? 600 : 500,
                          cursor: "pointer",
                        }}
                      >
                        {active && <Check size={12} strokeWidth={2} />}
                        {tag}
                      </button>
                    );
                  })}
                </div>
              </div>

              <input
                type="text"
                required
                minLength={2}
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                placeholder="Seu nome"
                style={INPUT_STYLE}
              />

              <div>
                <input
                  type="tel"
                  required
                  value={authorPhone}
                  onChange={(e) => setAuthorPhone(e.target.value)}
                  placeholder="Seu WhatsApp com DDD"
                  style={INPUT_STYLE}
                />
                <span
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "5px",
                    fontSize: "11px",
                    color: "#858075",
                    marginTop: "5px",
                  }}
                >
                  <Lock size={11} strokeWidth={1.75} />
                  Usado apenas como antifraude. Nunca aparece publicamente.
                </span>
              </div>

              <input
                type="text"
                value={authorNeighborhood}
                onChange={(e) => setAuthorNeighborhood(e.target.value)}
                placeholder="Seu bairro (opcional)"
                style={INPUT_STYLE}
              />

              <textarea
                rows={2}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Conte em uma frase como foi o serviço (opcional)"
                style={{ ...INPUT_STYLE, resize: "none" }}
              />

              {feedback && (
                <div
                  style={{
                    fontSize: "13px",
                    fontWeight: 500,
                    color: feedback.tone === "ok" ? "#0F5E40" : "#B91C1C",
                  }}
                >
                  {feedback.text}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                style={{
                  padding: "12px 16px",
                  borderRadius: "10px",
                  border: "none",
                  backgroundColor: "#157F56",
                  color: "#FFFFFF",
                  fontWeight: 600,
                  fontSize: "14px",
                  cursor: submitting ? "wait" : "pointer",
                }}
              >
                {submitting ? "Registrando avaliação..." : "Enviar avaliação verificada"}
              </button>
            </form>
          )}
        </section>
      </main>
    </div>
  );
}
