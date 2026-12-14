"use client";

import { useState } from "react";
import Link from "next/link";
import { REVIEW_PRAISE_TAGS, type ServiceReceipt } from "@flowsync/shared-types";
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
  cartao_credito: "Cartão de Crédito",
  cartao_debito: "Cartão de Débito",
  transferencia: "Transferência Bancária",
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
  const [feedback, setFeedback] = useState<{ tone: "ok" | "err"; text: string } | null>(null);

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
        text: "Avaliação Verificada registrada! Obrigado por indicar este profissional aos seus vizinhos.",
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
    .join(" • ");

  return (
    <div
      style={{
        minHeight: "100vh",
        backgroundColor: "#0B1014",
        color: "#F8FAFC",
        fontFamily: "var(--font-inter, Inter, system-ui, sans-serif)",
        padding: "24px 16px 64px",
      }}
    >
      <main
        style={{
          maxWidth: "560px",
          margin: "0 auto",
          display: "grid",
          gap: "20px",
        }}
      >
        {/* Printable Digital Receipt Card */}
        <article
          style={{
            backgroundColor: "#FFFFFF",
            color: "#0F172A",
            borderRadius: "20px",
            padding: "24px",
            boxShadow: "0 20px 50px rgba(0, 0, 0, 0.4)",
            display: "grid",
            gap: "18px",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "12px",
              borderBottom: "1px dashed #CBD5E1",
              paddingBottom: "16px",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
              {business.logo_url ? (
                <img
                  src={business.logo_url}
                  alt={business.display_name}
                  style={{
                    width: "48px",
                    height: "48px",
                    borderRadius: "12px",
                    objectFit: "cover",
                    border: "1px solid #E2E8F0",
                  }}
                />
              ) : (
                <div
                  style={{
                    width: "48px",
                    height: "48px",
                    borderRadius: "12px",
                    backgroundColor: business.brand_primary || "#22C55E",
                    color: "#FFFFFF",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontWeight: 800,
                    fontSize: "18px",
                  }}
                >
                  {business.display_name.slice(0, 2).toUpperCase()}
                </div>
              )}
              <div>
                <span
                  style={{
                    fontSize: "11px",
                    fontWeight: 800,
                    letterSpacing: "0.08em",
                    color: "#15803D",
                    textTransform: "uppercase",
                  }}
                >
                  RECIBO DIGITAL DE SERVIÇO
                </span>
                <h1 style={{ margin: "2px 0 0", fontSize: "19px", fontWeight: 800 }}>
                  {business.display_name}
                </h1>
                {location && (
                  <div style={{ fontSize: "12px", color: "#64748B" }}>{location}</div>
                )}
              </div>
            </div>

            <div style={{ textAlign: "right" }}>
              <div style={{ fontSize: "11px", color: "#64748B", fontWeight: 600 }}>
                CÓDIGO
              </div>
              <div
                style={{
                  fontSize: "14px",
                  fontWeight: 800,
                  fontFamily: "monospace",
                  color: "#0F172A",
                }}
              >
                {receipt.receipt_code}
              </div>
            </div>
          </div>

          <div
            style={{
              padding: "16px",
              borderRadius: "14px",
              backgroundColor: "#F0FDF4",
              border: "1px solid #BBF7D0",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "8px",
            }}
          >
            <div>
              <div style={{ fontSize: "12px", color: "#166534", fontWeight: 600 }}>
                Valor recebido
              </div>
              <div style={{ fontSize: "28px", fontWeight: 800, color: "#14532D" }}>
                {formatBrl(receipt.amount_cents)}
              </div>
            </div>
            <span
              style={{
                padding: "6px 12px",
                borderRadius: "999px",
                backgroundColor: "#16A34A",
                color: "#FFFFFF",
                fontSize: "12px",
                fontWeight: 700,
              }}
            >
              ✓ Pago via {PAYMENT_LABELS[receipt.payment_method] ?? receipt.payment_method}
            </span>
          </div>

          <dl
            style={{
              margin: 0,
              display: "grid",
              gap: "10px",
              fontSize: "14px",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", gap: "12px" }}>
              <dt style={{ color: "#64748B" }}>Recebido de</dt>
              <dd style={{ margin: 0, fontWeight: 700, textAlign: "right" }}>
                {receipt.customer_name}
              </dd>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", gap: "12px" }}>
              <dt style={{ color: "#64748B" }}>Referente a</dt>
              <dd style={{ margin: 0, fontWeight: 700, textAlign: "right" }}>
                {receipt.service_description}
              </dd>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", gap: "12px" }}>
              <dt style={{ color: "#64748B" }}>Data / Hora</dt>
              <dd style={{ margin: 0, fontWeight: 600, textAlign: "right" }}>
                {formatDatePtBr(receipt.issued_at)}
              </dd>
            </div>
            {receipt.issuer_document && (
              <div style={{ display: "flex", justifyContent: "space-between", gap: "12px" }}>
                <dt style={{ color: "#64748B" }}>CPF / CNPJ do prestador</dt>
                <dd style={{ margin: 0, fontWeight: 600, textAlign: "right" }}>
                  {receipt.issuer_document}
                </dd>
              </div>
            )}
            {receipt.notes && (
              <div
                style={{
                  marginTop: "4px",
                  padding: "10px 12px",
                  borderRadius: "10px",
                  backgroundColor: "#F8FAFC",
                  border: "1px solid #E2E8F0",
                  fontSize: "13px",
                  color: "#475569",
                }}
              >
                <strong>Observações:</strong> {receipt.notes}
              </div>
            )}
          </dl>

          <div
            style={{
              display: "flex",
              gap: "10px",
              flexWrap: "wrap",
              paddingTop: "12px",
              borderTop: "1px solid #E2E8F0",
            }}
          >
            <button
              type="button"
              onClick={() => window.print()}
              style={{
                flex: 1,
                padding: "11px 14px",
                borderRadius: "10px",
                border: "1px solid #CBD5E1",
                backgroundColor: "#FFFFFF",
                color: "#0F172A",
                fontWeight: 700,
                fontSize: "13px",
                cursor: "pointer",
              }}
            >
              🖨️ Imprimir / Salvar PDF
            </button>
            <Link
              href={`/p/${business.slug}`}
              style={{
                flex: 1,
                textAlign: "center",
                padding: "11px 14px",
                borderRadius: "10px",
                backgroundColor: "#0F172A",
                color: "#FFFFFF",
                fontWeight: 700,
                fontSize: "13px",
                textDecoration: "none",
              }}
            >
              Ver Perfil / Agendar Novamente
            </Link>
          </div>

          <p style={{ margin: 0, fontSize: "11px", color: "#94A3B8", textAlign: "center" }}>
            Comprovante digital de prestação de serviço emitido via FlowSyncApps (não substitui Nota Fiscal de Serviços — NFS-e).
          </p>
        </article>

        {/* Verified Service Review Box (Viral Retention Loop!) */}
        <section
          style={{
            backgroundColor: "#131A20",
            border: "1px solid rgba(34, 197, 94, 0.35)",
            borderRadius: "20px",
            padding: "22px",
            display: "grid",
            gap: "14px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px", flexWrap: "wrap" }}>
            <h2 style={{ margin: 0, fontSize: "19px", color: "#FFFFFF" }}>
              ⭐ Como foi o atendimento?
            </h2>
            <span
              style={{
                fontSize: "11px",
                fontWeight: 800,
                padding: "4px 9px",
                borderRadius: "999px",
                backgroundColor: "rgba(34, 197, 94, 0.16)",
                color: "#4ADE80",
              }}
            >
              ✓ SERVIÇO VERIFICADO
            </span>
          </div>

          {reviewed ? (
            <div
              style={{
                padding: "16px",
                borderRadius: "12px",
                backgroundColor: "rgba(34, 197, 94, 0.14)",
                border: "1px solid rgba(34, 197, 94, 0.35)",
                color: "#86EFAC",
                fontSize: "14px",
                fontWeight: 600,
                lineHeight: 1.5,
              }}
            >
              {feedback?.text ??
                "✓ Este recibo já possui uma avaliação verificada registrada! Obrigado por fortalecer profissionais de confiança no bairro."}
            </div>
          ) : (
            <form onSubmit={handleVerifiedReviewSubmit} style={{ display: "grid", gap: "12px" }}>
              <p style={{ margin: 0, fontSize: "13px", color: "#94A3B8" }}>
                Sua nota ganha o selo <strong>Serviço Verificado</strong> e ajuda outros moradores do bairro a escolherem com segurança.
              </p>

              {/* Stars */}
              <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                {[1, 2, 3, 4, 5].map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setStars(s)}
                    style={{
                      fontSize: "28px",
                      background: "transparent",
                      border: "none",
                      cursor: "pointer",
                      color: s <= stars ? "#FBBF24" : "#334155",
                      padding: 0,
                    }}
                  >
                    ★
                  </button>
                ))}
                <span style={{ fontSize: "13px", fontWeight: 700, color: "#FBBF24", marginLeft: "4px" }}>
                  {stars}.0
                </span>
              </div>

              {/* Praise Tags */}
              <div style={{ display: "grid", gap: "6px" }}>
                <span style={{ fontSize: "12px", color: "#CBD5E1", fontWeight: 600 }}>
                  O que você mais gostou? (toque para marcar)
                </span>
                <div style={{ display: "flex", gap: "7px", flexWrap: "wrap" }}>
                  {REVIEW_PRAISE_TAGS.map((tag) => {
                    const active = selectedTags.includes(tag);
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => toggleTag(tag)}
                        style={{
                          padding: "7px 11px",
                          borderRadius: "999px",
                          border: active
                            ? "1.5px solid #22C55E"
                            : "1px solid rgba(148, 163, 184, 0.25)",
                          backgroundColor: active
                            ? "rgba(34, 197, 94, 0.18)"
                            : "#0B1014",
                          color: active ? "#4ADE80" : "#CBD5E1",
                          fontSize: "12px",
                          fontWeight: 700,
                          cursor: "pointer",
                        }}
                      >
                        {active ? "✓ " : ""}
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
                style={{
                  padding: "11px 13px",
                  borderRadius: "10px",
                  border: "1px solid rgba(148, 163, 184, 0.22)",
                  backgroundColor: "#0B1014",
                  color: "#FFFFFF",
                  fontSize: "14px",
                }}
              />

              <input
                type="tel"
                required
                value={authorPhone}
                onChange={(e) => setAuthorPhone(e.target.value)}
                placeholder="Seu WhatsApp com DDD (apenas antifraude, não aparece)"
                style={{
                  padding: "11px 13px",
                  borderRadius: "10px",
                  border: "1px solid rgba(148, 163, 184, 0.22)",
                  backgroundColor: "#0B1014",
                  color: "#FFFFFF",
                  fontSize: "14px",
                }}
              />

              <input
                type="text"
                value={authorNeighborhood}
                onChange={(e) => setAuthorNeighborhood(e.target.value)}
                placeholder="Seu bairro (opcional)"
                style={{
                  padding: "11px 13px",
                  borderRadius: "10px",
                  border: "1px solid rgba(148, 163, 184, 0.22)",
                  backgroundColor: "#0B1014",
                  color: "#FFFFFF",
                  fontSize: "14px",
                }}
              />

              <textarea
                rows={2}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Conte em 1 frase como foi o serviço (opcional)..."
                style={{
                  padding: "11px 13px",
                  borderRadius: "10px",
                  border: "1px solid rgba(148, 163, 184, 0.22)",
                  backgroundColor: "#0B1014",
                  color: "#FFFFFF",
                  fontSize: "14px",
                  resize: "none",
                }}
              />

              {feedback && (
                <div
                  style={{
                    fontSize: "13px",
                    fontWeight: 600,
                    color: feedback.tone === "ok" ? "#4ADE80" : "#F87171",
                  }}
                >
                  {feedback.text}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                style={{
                  padding: "13px",
                  borderRadius: "10px",
                  border: "none",
                  backgroundColor: "#22C55E",
                  color: "#06120A",
                  fontWeight: 800,
                  fontSize: "14px",
                  cursor: submitting ? "wait" : "pointer",
                }}
              >
                {submitting
                  ? "Registrando avaliação..."
                  : "Enviar Avaliação Verificada ⭐"}
              </button>
            </form>
          )}
        </section>
      </main>
    </div>
  );
}
