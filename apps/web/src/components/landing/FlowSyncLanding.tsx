"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  MapPin,
  ReceiptText,
  ShieldCheck,
  Star,
} from "lucide-react";
import { BrandMark } from "@/components/BrandMark";
import { CategoryIcon } from "@/components/CategoryIcon";
import { WhatsAppSupportButton } from "@/components/WhatsAppSupportButton";
import "@/components/landing/landing.css";

interface PreviewScenario {
  id: string;
  categorySlug: string;
  shortLabel: string;
  businessName: string;
  neighborhood: string;
  pinLeft: string;
  pinTop: string;
  pinColor: string;
  rating: string;
  indications: number;
  verifiedReceiptCode: string;
  serviceName: string;
  price: string;
  signal: string;
  demoHref: string;
  ctaLabel: string;
  lgpdRadius: boolean;
}

const PREVIEW_SCENARIOS: readonly PreviewScenario[] = [
  {
    id: "eletronica",
    categorySlug: "eletronica",
    shortLabel: "Eletrônica",
    businessName: "Eletrônica Central",
    neighborhood: "Aldeota · 600 m",
    pinLeft: "28%",
    pinTop: "36%",
    pinColor: "#0284C7",
    rating: "4.9",
    indications: 18,
    verifiedReceiptCode: "REC-4821",
    serviceName: "Diagnóstico e reparo de TV",
    price: "Orçamento no WhatsApp",
    signal: "Fotos reais da bancada · Zero comissão",
    demoHref: "/profissionais?categoria=eletronica",
    ctaLabel: "Ver no mapa",
    lgpdRadius: false,
  },
  {
    id: "diarista",
    categorySlug: "diarista",
    shortLabel: "Diarista",
    businessName: "Maria Lima · Limpeza",
    neighborhood: "Meireles · Raio 650 m",
    pinLeft: "66%",
    pinTop: "38%",
    pinColor: "#0D9488",
    rating: "5.0",
    indications: 24,
    verifiedReceiptCode: "REC-5104",
    serviceName: "Faxina residencial completa",
    price: "R$ 160,00",
    signal: "Rua protegida (LGPD) · Avaliada por vizinhas",
    demoHref: "/profissionais?categoria=diarista",
    ctaLabel: "Ver no mapa",
    lgpdRadius: true,
  },
  {
    id: "pedreiro",
    categorySlug: "pedreiro",
    shortLabel: "Pedreiro",
    businessName: "José Reformas e Pisos",
    neighborhood: "Cocó · Raio 650 m",
    pinLeft: "42%",
    pinTop: "70%",
    pinColor: "#C2410C",
    rating: "4.8",
    indications: 15,
    verifiedReceiptCode: "REC-3912",
    serviceName: "Assentamento de porcelanato",
    price: "Visita sob consulta",
    signal: "Recibo digital + selo Serviço Verificado",
    demoHref: "/profissionais?categoria=pedreiro",
    ctaLabel: "Ver no mapa",
    lgpdRadius: true,
  },
  {
    id: "barbearia",
    categorySlug: "barbearia",
    shortLabel: "Barbearia",
    businessName: "BarberFlow Studio",
    neighborhood: "Dionísio Torres · 1,1 km",
    pinLeft: "76%",
    pinTop: "68%",
    pinColor: "#B45309",
    rating: "4.9",
    indications: 31,
    verifiedReceiptCode: "REC-6049",
    serviceName: "Corte masculino + barba",
    price: "R$ 85,00",
    signal: "App próprio instalável · Zero concorrentes",
    demoHref: "/demo",
    ctaLabel: "Abrir app demo",
    lgpdRadius: false,
  },
];

const PLANS = [
  {
    name: "Grátis no Mapa",
    price: "R$ 0",
    period: "/mês",
    note: "Sem cartão · Pronto em 1 minuto",
    description:
      "Entre no mapa do seu bairro com fotos reais, receba orçamentos no WhatsApp e acumule indicações verificadas.",
    features: [
      "Perfil público no Mapa 3D com até 3 fotos de trabalho",
      "Pré-orçamento qualificado direto no WhatsApp",
      "Avaliações de vizinhos de 1 a 5 estrelas com tags",
      "Modo domicílio LGPD com raio aproximado de 650 m",
      "Estruturado para busca no Google e Meta Muse",
    ],
    cta: "Criar perfil grátis",
    featured: false,
  },
  {
    name: "Destaque + Recibo Digital",
    price: "R$ 29,90",
    period: "/mês",
    note: "Autônomo individual: R$ 19,90/mês · Pix mensal",
    description:
      "Fique sempre visível no topo do bairro e envie recibos digitais que convertem cada serviço em avaliação verificada.",
    features: [
      "Espaço transparente Patrocinado no topo do bairro",
      "Recibo digital em 1 clique no WhatsApp com código único",
      "Convite automático de avaliação com selo Serviço Verificado",
      "Direito de resposta nas avaliações e cliques no WhatsApp",
      "Sem fidelidade, pausa quando lotar e 7 dias de garantia",
    ],
    cta: "Ativar Destaque + Recibo",
    featured: true,
  },
  {
    name: "Pro Completo",
    price: "R$ 59,90",
    period: "/mês",
    note: "Barbearias, pet shops, salões e equipes",
    description:
      "Tudo do Destaque mais seu aplicativo próprio instalável, agenda multi-profissional, recibos e NFS-e quando liberada.",
    features: [
      "App PWA próprio blindado, sem mostrar concorrentes",
      "Agenda online multi-profissional e resumo de caixa",
      "Recibos digitais ilimitados com avaliações verificadas",
      "Remarcação pelo cliente, sinal via Pix e ficha do pet",
      "Emissão de NFS-e inclusa na Fase 2 sem custo extra",
    ],
    cta: "Criar app completo",
    featured: false,
  },
];

export function FlowSyncLanding({
  supportWhatsapp,
}: {
  supportWhatsapp?: string;
} = {}) {
  const [selectedId, setSelectedId] = useState<string>(PREVIEW_SCENARIOS[0]!.id);
  const active =
    PREVIEW_SCENARIOS.find((item) => item.id === selectedId) ??
    PREVIEW_SCENARIOS[0]!;

  return (
    <div className="fs-landing">
      {/* Top Navigation */}
      <header className="fs-nav-bar">
        <div className="fs-nav-inner">
          <BrandMark href="/" size={28} />

          <nav className="fs-nav-links" aria-label="Navegação principal">
            <Link href="/profissionais">Mapa do bairro</Link>
            <a href="#como-funciona">Como funciona</a>
            <a href="#planos">Planos</a>
          </nav>

          <div style={{ display: "flex", alignItems: "center", gap: "8px", flexShrink: 0 }}>
            <Link
              href="/profissionais"
              className="fs-btn fs-btn-primary fs-nav-mobile-map"
              style={{ padding: "8px 12px", fontSize: "13px", borderRadius: "8px" }}
            >
              <MapPin size={15} strokeWidth={1.75} aria-hidden="true" />
              Mapa
            </Link>
            <Link href="/admin" className="fs-btn fs-btn-quiet">
              Entrar
            </Link>
            <Link
              href="/admin"
              className="fs-btn fs-btn-primary fs-nav-desktop-only"
              style={{ padding: "8px 14px", fontSize: "13px", borderRadius: "8px" }}
            >
              Cadastrar negócio
            </Link>
          </div>
        </div>
      </header>

      {/* HERO — Calm cartographic paper + real interactive neighborhood preview */}
      <section className="fs-hero">
        <div className="fs-container">
          <div className="fs-hero-grid">
            {/* Left column: clear copy, 2 actions, quiet facts */}
            <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
              <h1
                className="fs-display"
                style={{
                  margin: 0,
                  fontSize: "clamp(32px, 4.4vw, 50px)",
                  fontWeight: 600,
                  lineHeight: 1.08,
                  color: "#161614",
                }}
              >
                Profissionais indicados no mapa do seu bairro
              </h1>

              <p
                style={{
                  margin: 0,
                  fontSize: "16px",
                  lineHeight: 1.6,
                  color: "#5B584F",
                  maxWidth: "48ch",
                }}
              >
                Encontre eletrônicas, pedreiros, diaristas, eletricistas,
                barbearias e pet shops perto de você com fotos reais e avaliações
                de vizinhos. Quem presta serviço entra grátis no mapa, envia
                recibos digitais no WhatsApp e pode ter agenda em app próprio.
              </p>

              <div
                className="fs-hero-actions"
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: "12px",
                  paddingTop: "4px",
                }}
              >
                <Link href="/profissionais" className="fs-btn fs-btn-primary">
                  <MapPin size={16} strokeWidth={1.75} aria-hidden="true" />
                  Abrir mapa do bairro
                </Link>
                <Link href="/admin" className="fs-btn fs-btn-secondary">
                  Cadastrar meu negócio
                  <ArrowRight size={16} strokeWidth={1.65} aria-hidden="true" />
                </Link>
              </div>

              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  alignItems: "center",
                  gap: "8px 16px",
                  fontSize: "13px",
                  color: "#858075",
                  paddingTop: "4px",
                }}
              >
                <span>Cadastro grátis no mapa</span>
                <span aria-hidden="true">·</span>
                <span>Zero comissão por orçamento</span>
                <span aria-hidden="true">·</span>
                <span>Recibo com avaliação verificada</span>
              </div>
            </div>

            {/* Right column: Tactile Cartographic Map + Verified Receipt preview */}
            <div className="fs-map-stage" aria-live="polite">
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "8px",
                  flexWrap: "wrap",
                }}
              >
                <div className="fs-seg-bar" role="tablist" aria-label="Exemplos no mapa">
                  {PREVIEW_SCENARIOS.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      role="tab"
                      aria-selected={active.id === item.id}
                      data-active={active.id === item.id}
                      onClick={() => setSelectedId(item.id)}
                      className="fs-seg-btn"
                    >
                      <CategoryIcon
                        slug={item.categorySlug}
                        size={14}
                        strokeWidth={1.7}
                      />
                      {item.shortLabel}
                    </button>
                  ))}
                </div>

                <span
                  className="fs-mono"
                  style={{ fontSize: "11px", color: "#858075" }}
                >
                  -3.7319, -38.5267
                </span>
              </div>

              {/* Cartographic Map Surface */}
              <div className="fs-map-canvas">
                <svg
                  viewBox="0 0 520 224"
                  preserveAspectRatio="xMidYMid slice"
                  aria-hidden="true"
                  style={{
                    position: "absolute",
                    inset: 0,
                    width: "100%",
                    height: "100%",
                  }}
                >
                  {/* City blocks in warm stone */}
                  <rect width="520" height="224" fill="#F2EFE7" />
                  <rect x="24" y="18" width="96" height="54" rx="4" fill="#E8E4D8" />
                  <rect x="136" y="18" width="114" height="54" rx="4" fill="#E8E4D8" />
                  <rect x="268" y="18" width="108" height="46" rx="4" fill="#E2E8DF" />
                  <rect x="394" y="18" width="102" height="54" rx="4" fill="#E8E4D8" />
                  <rect x="24" y="92" width="84" height="62" rx="4" fill="#E8E4D8" />
                  <rect x="128" y="92" width="122" height="48" rx="4" fill="#E8E4D8" />
                  <rect x="268" y="84" width="110" height="64" rx="4" fill="#E8E4D8" />
                  <rect x="394" y="92" width="102" height="58" rx="4" fill="#E8E4D8" />
                  <rect x="24" y="172" width="112" height="36" rx="4" fill="#E8E4D8" />
                  <rect x="156" y="158" width="94" height="50" rx="4" fill="#E2E8DF" />
                  <rect x="268" y="166" width="110" height="42" rx="4" fill="#E8E4D8" />
                  <rect x="394" y="166" width="102" height="42" rx="4" fill="#E8E4D8" />

                  {/* Main avenues & side streets */}
                  <path
                    d="M0 82 L520 82 M0 160 L520 160 M118 0 L118 224 M258 0 L258 224 M384 0 L384 224"
                    stroke="#FFFFFF"
                    strokeWidth="6"
                  />
                  <path
                    d="M0 82 L520 82 M258 0 L258 224"
                    stroke="#DCD7CA"
                    strokeWidth="1"
                  />

                  {/* LGPD 650m approximate radius circle for home-service pros */}
                  {active.lgpdRadius && (
                    <circle
                      cx={active.id === "diarista" ? "343" : "218"}
                      cy={active.id === "diarista" ? "85" : "156"}
                      r="54"
                      fill="rgba(21, 127, 86, 0.10)"
                      stroke="#157F56"
                      strokeWidth="1.25"
                      strokeDasharray="4 4"
                    />
                  )}
                </svg>

                {PREVIEW_SCENARIOS.map((pin) => {
                  const isCurrent = pin.id === active.id;
                  return (
                    <button
                      key={pin.id}
                      type="button"
                      data-active={isCurrent}
                      onClick={() => setSelectedId(pin.id)}
                      className="fs-map-pin-btn"
                      style={{ left: pin.pinLeft, top: pin.pinTop }}
                    >
                      <span
                        aria-hidden="true"
                        style={{
                          width: "22px",
                          height: "22px",
                          borderRadius: "999px",
                          backgroundColor: pin.pinColor,
                          color: "#FFFFFF",
                          display: "inline-flex",
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        <CategoryIcon slug={pin.categorySlug} size={12} strokeWidth={1.9} />
                      </span>
                      <span>{pin.shortLabel}</span>
                    </button>
                  );
                })}

                <div
                  style={{
                    position: "absolute",
                    left: "12px",
                    bottom: "12px",
                    padding: "4px 10px",
                    borderRadius: "999px",
                    backgroundColor: "rgba(255, 255, 255, 0.94)",
                    border: "1px solid #E4E1D8",
                    fontSize: "11px",
                    color: "#5B584F",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                  }}
                >
                  <span
                    aria-hidden="true"
                    style={{
                      width: "7px",
                      height: "7px",
                      borderRadius: "999px",
                      backgroundColor: "#157F56",
                    }}
                  />
                  Mapa 3D vetorial aberto · Sem taxa por clique
                </div>
              </div>

              {/* Selected Professional + Verified Receipt Card */}
              <div
                style={{
                  borderRadius: "12px",
                  border: "1px solid #E4E1D8",
                  backgroundColor: "#F7F6F2",
                  padding: "16px",
                  display: "grid",
                  gap: "12px",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "flex-start",
                    gap: "12px",
                    flexWrap: "wrap",
                  }}
                >
                  <div>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "8px",
                        flexWrap: "wrap",
                      }}
                    >
                      <span
                        style={{
                          fontFamily: "var(--fs-font-display)",
                          fontSize: "16px",
                          fontWeight: 600,
                          color: "#161614",
                        }}
                      >
                        {active.businessName}
                      </span>
                      <span
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "4px",
                          fontSize: "12px",
                          fontWeight: 600,
                          color: "#0F5E40",
                          backgroundColor: "#EAF5F0",
                          border: "1px solid #C7E5D8",
                          padding: "2px 8px",
                          borderRadius: "999px",
                        }}
                        className="fs-tabular"
                      >
                        <Star size={12} fill="#B45309" color="#B45309" strokeWidth={1.5} />
                        {active.rating} · {active.indications} vizinhos
                      </span>
                    </div>
                    <div style={{ fontSize: "13px", color: "#5B584F", marginTop: "2px" }}>
                      {active.neighborhood}
                    </div>
                  </div>

                  <span
                    className="fs-mono"
                    style={{
                      fontSize: "12px",
                      color: "#5B584F",
                      backgroundColor: "#FFFFFF",
                      border: "1px solid #E4E1D8",
                      padding: "4px 8px",
                      borderRadius: "8px",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "5px",
                    }}
                  >
                    <ReceiptText size={13} color="#157F56" strokeWidth={1.75} />
                    {active.verifiedReceiptCode}
                  </span>
                </div>

                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: "12px",
                    paddingTop: "10px",
                    borderTop: "1px solid #E4E1D8",
                    flexWrap: "wrap",
                  }}
                >
                  <div>
                    <div style={{ fontSize: "14px", fontWeight: 500, color: "#161614" }}>
                      {active.serviceName}
                    </div>
                    <div style={{ fontSize: "12px", color: "#858075", marginTop: "2px" }}>
                      {active.signal}
                    </div>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                    <span
                      className="fs-mono"
                      style={{
                        fontSize: "14px",
                        fontWeight: 500,
                        color: "#161614",
                      }}
                    >
                      {active.price}
                    </span>
                    <Link
                      href={active.demoHref}
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "4px",
                        fontSize: "13px",
                        fontWeight: 600,
                        color: "#157F56",
                        textDecoration: "none",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {active.ctaLabel}
                      <ArrowRight size={14} strokeWidth={1.75} />
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* BEFORE VS AFTER — Concrete local contrast */}
      <section id="porque-proprio" className="fs-section fs-section-surface">
        <div className="fs-container">
          <div style={{ maxWidth: "620px", marginBottom: "36px" }}>
            <h2
              className="fs-display"
              style={{
                margin: "0 0 12px",
                fontSize: "clamp(26px, 3.2vw, 36px)",
                fontWeight: 600,
                color: "#161614",
                lineHeight: 1.15,
              }}
            >
              Feito para quem vive de indicação no bairro e não quer pagar por lead
            </h2>
            <p
              style={{
                margin: 0,
                fontSize: "16px",
                color: "#5B584F",
                lineHeight: 1.6,
              }}
            >
              Em marketplaces tradicionais, você compra moedas para disputar o
              mesmo orçamento ou entrega seu cliente para o concorrente ao lado.
              Aqui você aparece no mapa, recebe direto no WhatsApp e fideliza no
              seu próprio endereço.
            </p>
          </div>

          <div className="fs-two-col">
            <div className="fs-card-subtle">
              <div
                style={{
                  fontSize: "13px",
                  fontWeight: 600,
                  color: "#858075",
                  marginBottom: "10px",
                }}
              >
                Sem o FlowSyncApps
              </div>
              <h3
                className="fs-display"
                style={{
                  margin: "0 0 16px",
                  fontSize: "20px",
                  fontWeight: 600,
                  color: "#161614",
                  lineHeight: 1.25,
                }}
              >
                Orçamentos soltos, indicação perdida e agenda na conversa
              </h3>
              <ul
                style={{
                  margin: 0,
                  padding: 0,
                  listStyle: "none",
                  display: "grid",
                  gap: "12px",
                  fontSize: "14px",
                  color: "#5B584F",
                  lineHeight: 1.55,
                }}
              >
                <li>
                  Vizinhos pedem indicação no grupo do condomínio e seu contato
                  some no histórico.
                </li>
                <li>
                  Apps de orçamento cobram por cada mensagem mesmo quando o
                  serviço não fecha.
                </li>
                <li>
                  Diaristas e autônomos precisam escolher entre sumir do mapa ou
                  expor o endereço de casa.
                </li>
                <li>
                  Barbearias e pet shops perdem horários no fim de semana por
                  falta de confirmação e remarcação rápida.
                </li>
              </ul>
            </div>

            <div className="fs-card">
              <div
                style={{
                  fontSize: "13px",
                  fontWeight: 600,
                  color: "#157F56",
                  marginBottom: "10px",
                }}
              >
                Com o FlowSyncApps
              </div>
              <h3
                className="fs-display"
                style={{
                  margin: "0 0 16px",
                  fontSize: "20px",
                  fontWeight: 600,
                  color: "#161614",
                  lineHeight: 1.25,
                }}
              >
                Presença local no mapa, recibo verificado e app próprio
              </h3>
              <ul
                style={{
                  margin: 0,
                  padding: 0,
                  listStyle: "none",
                  display: "grid",
                  gap: "12px",
                  fontSize: "14px",
                  color: "#161614",
                  lineHeight: 1.55,
                }}
              >
                {[
                  "Mapa do bairro com fotos reais e pré-orçamento estruturado direto no seu WhatsApp.",
                  "Recibo digital em 1 clique que convida o cliente a deixar avaliação com selo Serviço Verificado.",
                  "Modo domicílio LGPD que exibe apenas o raio de 650 m do bairro, nunca a sua rua.",
                  "App PWA instalável blindado para negócios com agenda, ficha do pet e resumo de caixa.",
                ].map((line) => (
                  <li
                    key={line}
                    style={{ display: "flex", alignItems: "flex-start", gap: "10px" }}
                  >
                    <CheckCircle2
                      size={16}
                      color="#157F56"
                      strokeWidth={1.75}
                      style={{ flexShrink: 0, marginTop: "3px" }}
                    />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* HOW IT WORKS — 3 numbered editorial steps, zero icon boxes */}
      <section id="como-funciona" className="fs-section fs-section-paper">
        <div className="fs-container">
          <div style={{ maxWidth: "600px", marginBottom: "36px" }}>
            <h2
              className="fs-display"
              style={{
                margin: "0 0 12px",
                fontSize: "clamp(26px, 3.2vw, 36px)",
                fontWeight: 600,
                color: "#161614",
                lineHeight: 1.15,
              }}
            >
              No ar pelo celular em poucos minutos
            </h2>
            <p
              style={{
                margin: 0,
                fontSize: "16px",
                color: "#5B584F",
                lineHeight: 1.6,
              }}
            >
              Você configura tudo sozinho no navegador e, se quiser ajuda para
              posicionar o pin no mapa ou cadastrar serviços, nossa equipe
              atende no WhatsApp.
            </p>
          </div>

          <div className="fs-three-col">
            {[
              {
                num: "01",
                title: "Cadastre seu perfil grátis",
                desc: "Escolha sua profissão, suba até 3 fotos reais de trabalho e marque sua área no mapa — com opção de proteger sua rua exata.",
              },
              {
                num: "02",
                title: "Receba orçamentos ou agendamentos",
                desc: "Moradores do bairro encontram você no mapa, no Google ou no Meta Muse e chamam no WhatsApp ou marcam horário no seu app.",
              },
              {
                num: "03",
                title: "Envie o recibo e suba nas indicações",
                desc: "Ao concluir o trabalho, envie o recibo digital pelo WhatsApp. O cliente avalia em segundos e seu perfil ganha o selo Serviço Verificado.",
              },
            ].map((item) => (
              <div
                key={item.num}
                className="fs-card"
                style={{ display: "flex", flexDirection: "column", gap: "12px" }}
              >
                <span
                  className="fs-mono"
                  style={{
                    fontSize: "13px",
                    fontWeight: 500,
                    color: "#157F56",
                  }}
                >
                  {item.num}
                </span>
                <h3
                  className="fs-display"
                  style={{
                    margin: 0,
                    fontSize: "18px",
                    fontWeight: 600,
                    color: "#161614",
                    lineHeight: 1.3,
                  }}
                >
                  {item.title}
                </h3>
                <p
                  style={{
                    margin: 0,
                    fontSize: "14px",
                    color: "#5B584F",
                    lineHeight: 1.6,
                  }}
                >
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* PLANS — Honest transparent pricing */}
      <section id="planos" className="fs-section fs-section-surface">
        <div className="fs-container">
          <div style={{ maxWidth: "600px", marginBottom: "36px" }}>
            <h2
              className="fs-display"
              style={{
                margin: 0,
                marginBottom: "12px",
                fontSize: "clamp(26px, 3.2vw, 36px)",
                fontWeight: 600,
                color: "#161614",
                lineHeight: 1.15,
              }}
            >
              Comece grátis no mapa e evolua quando precisar
            </h2>
            <p
              style={{
                margin: 0,
                fontSize: "16px",
                color: "#5B584F",
                lineHeight: 1.6,
              }}
            >
              Zero taxa de implantação e zero comissão sobre os seus serviços.
              Pagamento simples via Pix mensal, sem contrato preso.
            </p>
          </div>

          <div className="fs-three-col" style={{ alignItems: "stretch" }}>
            {PLANS.map((plan) => (
              <div
                key={plan.name}
                className={plan.featured ? "fs-plan-featured" : "fs-card-subtle"}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                  gap: "24px",
                }}
              >
                <div>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: "8px",
                      marginBottom: "10px",
                    }}
                  >
                    <h3
                      className="fs-display"
                      style={{
                        margin: 0,
                        fontSize: "19px",
                        fontWeight: 600,
                        color: plan.featured ? "#FFFFFF" : "#161614",
                      }}
                    >
                      {plan.name}
                    </h3>
                    {plan.featured && (
                      <span
                        style={{
                          padding: "3px 8px",
                          borderRadius: "999px",
                          backgroundColor: "rgba(21, 127, 86, 0.25)",
                          border: "1px solid rgba(74, 222, 128, 0.3)",
                          color: "#A7F3D0",
                          fontSize: "11px",
                          fontWeight: 600,
                          whiteSpace: "nowrap",
                        }}
                      >
                        Mais escolhido
                      </span>
                    )}
                  </div>

                  <p
                    style={{
                      margin: "0 0 20px",
                      fontSize: "14px",
                      color: plan.featured ? "#B8B5AA" : "#5B584F",
                      lineHeight: 1.55,
                    }}
                  >
                    {plan.description}
                  </p>

                  <div style={{ marginBottom: "20px" }}>
                    <div
                      className="fs-mono"
                      style={{
                        fontSize: "32px",
                        fontWeight: 500,
                        color: plan.featured ? "#FFFFFF" : "#161614",
                        lineHeight: 1.1,
                      }}
                    >
                      {plan.price}
                      <span
                        style={{
                          fontFamily: "var(--fs-font-sans)",
                          fontSize: "14px",
                          fontWeight: 400,
                          color: plan.featured ? "#A19E94" : "#858075",
                        }}
                      >
                        {plan.period}
                      </span>
                    </div>
                    <div
                      style={{
                        fontSize: "12px",
                        color: plan.featured ? "#A7F3D0" : "#157F56",
                        fontWeight: 500,
                        marginTop: "6px",
                      }}
                    >
                      {plan.note}
                    </div>
                  </div>

                  <ul
                    style={{
                      margin: 0,
                      padding: 0,
                      listStyle: "none",
                      display: "grid",
                      gap: "10px",
                      fontSize: "14px",
                    }}
                  >
                    {plan.features.map((feat) => (
                      <li
                        key={feat}
                        style={{
                          display: "flex",
                          alignItems: "flex-start",
                          gap: "8px",
                          color: plan.featured ? "#E4E1D8" : "#3E3C36",
                          lineHeight: 1.45,
                        }}
                      >
                        <Check
                          size={15}
                          color={plan.featured ? "#6EE7B7" : "#157F56"}
                          strokeWidth={2}
                          style={{ flexShrink: 0, marginTop: "3px" }}
                        />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Link
                  href="/admin"
                  className={
                    plan.featured ? "fs-btn fs-btn-primary" : "fs-btn fs-btn-secondary"
                  }
                  style={{ width: "100%" }}
                >
                  {plan.cta}
                </Link>
              </div>
            ))}
          </div>

          {/* Transparent Fase 2 NFS-e note */}
          <div
            style={{
              marginTop: "24px",
              padding: "20px 24px",
              borderRadius: "12px",
              backgroundColor: "#F7F6F2",
              border: "1px solid #E4E1D8",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "16px",
            }}
          >
            <div style={{ maxWidth: "720px" }}>
              <div
                style={{
                  fontSize: "14px",
                  fontWeight: 600,
                  color: "#161614",
                }}
              >
                Fase 2 em preparação: emissão oficial de NFS-e Padrão Nacional
              </div>
              <p
                style={{
                  margin: "4px 0 0",
                  fontSize: "13px",
                  color: "#5B584F",
                  lineHeight: 1.55,
                }}
              >
                Hoje você já conta com recibo digital de serviço e controle de
                caixa (sem valor fiscal; não substitui contador). Quem assina na
                Fase 1 recebe acesso antecipado à NFS-e integrada assim que
                homologada.
              </p>
            </div>
            <Link href="/admin" className="fs-btn fs-btn-dark" style={{ whiteSpace: "nowrap" }}>
              Garantir acesso
            </Link>
          </div>
        </div>
      </section>

      {/* CLOSING CTA */}
      <section className="fs-section fs-section-paper">
        <div
          className="fs-container"
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "flex-start",
            gap: "16px",
            maxWidth: "740px",
            margin: "0 auto",
          }}
        >
          <h2
            className="fs-display"
            style={{
              margin: 0,
              fontSize: "clamp(28px, 3.6vw, 40px)",
              fontWeight: 600,
              color: "#161614",
              lineHeight: 1.12,
            }}
          >
            Coloque seu trabalho no mapa do bairro hoje
          </h2>
          <p
            style={{
              margin: 0,
              fontSize: "16px",
              color: "#5B584F",
              lineHeight: 1.6,
              maxWidth: "54ch",
            }}
          >
            Cadastro gratuito em poucos minutos pelo celular, com recibos
            digitais para construir sua reputação verificada com clientes reais.
          </p>
          <div
            className="fs-hero-actions"
            style={{ display: "flex", gap: "12px", flexWrap: "wrap", paddingTop: "8px" }}
          >
            <Link href="/admin" className="fs-btn fs-btn-primary">
              Cadastrar meu negócio grátis
              <ArrowRight size={16} strokeWidth={1.75} />
            </Link>
            <Link href="/profissionais" className="fs-btn fs-btn-secondary">
              Explorar mapa de profissionais
            </Link>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer
        style={{
          backgroundColor: "#F7F6F2",
          color: "#5B584F",
          padding: "28px 0",
          fontSize: "13px",
        }}
      >
        <div
          className="fs-container"
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "16px",
          }}
        >
          <div style={{ display: "inline-flex", alignItems: "center", gap: "8px" }}>
            <ShieldCheck size={16} color="#157F56" strokeWidth={1.75} />
            <span>
              <strong style={{ color: "#161614", fontWeight: 600 }}>FlowSyncApps</strong>{" "}
              — Profissionais do bairro no mapa e app próprio
            </span>
          </div>
          <div style={{ display: "flex", gap: "20px", flexWrap: "wrap" }}>
            <Link href="/profissionais" className="fs-footer-link" style={{ color: "#157F56", fontWeight: 600 }}>
              Mapa de profissionais
            </Link>
            <Link href="/demo" className="fs-footer-link">
              Demo barbearia
            </Link>
            <Link href="/demo/petshop" className="fs-footer-link">
              Demo pet shop
            </Link>
            <Link href="/admin" className="fs-footer-link">
              Painel
            </Link>
            <Link href="/termos" className="fs-footer-link">
              Termos de uso
            </Link>
            <Link href="/privacidade" className="fs-footer-link">
              Privacidade (LGPD)
            </Link>
          </div>
        </div>
      </footer>

      <WhatsAppSupportButton
        variant="floating"
        whatsappNumber={supportWhatsapp}
      />
    </div>
  );
}
