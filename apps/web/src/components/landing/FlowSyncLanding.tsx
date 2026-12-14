"use client";

import { useState } from "react";
import Link from "next/link";
import {
  IconArrowRight,
  IconCalendar,
  IconCheck,
  IconGlobe,
  IconPaw,
  IconScissors,
  IconShield,
  IconSmartphone,
  IconSparkles,
  IconZap,
} from "@/components/icons";
import "@/components/landing/landing.css";
import { WhatsAppSupportButton } from "@/components/WhatsAppSupportButton";

interface VerticalScenario {
  id: string;
  label: string;
  demoHref: string;
  businessName: string;
  domain: string;
  accent: string;
  customerAction: string;
  serviceName: string;
  specialist: string;
  slot: string;
  price: string;
  highlightTag: string;
}

const VERTICALS: readonly VerticalScenario[] = [
  {
    id: "barbearia",
    label: "Barbearia",
    demoHref: "/demo",
    businessName: "BarberFlow Studio",
    domain: "flowsyncapps.com.br/p/barberflow",
    accent: "#D99B38",
    customerAction:
      "Cliente abre o app instalado da barbearia (ou pede ao Meta Muse), escolhe Corte + Barba e garante o horário das 18h com sinal via Pix.",
    serviceName: "Corte + Barba Premium",
    specialist: "Rafael Costa • Cadeira 01",
    slot: "Hoje • 18:00",
    price: "R$ 85,00",
    highlightTag: "Lembrete WhatsApp + Comissão calculada",
  },
  {
    id: "petshop",
    label: "Pet Shop",
    demoHref: "/demo/petshop",
    businessName: "PetCare Banho & Tosa",
    domain: "flowsyncapps.com.br/p/petcare",
    accent: "#15A6A0",
    customerAction:
      "Tutora agenda Banho + Tosa Higiênica para o Thor (Shih-tzu, Porte P, alergia a perfume) e recebe confirmação automática no WhatsApp.",
    serviceName: "Banho + Tosa Higiênica (Porte P)",
    specialist: "Pet: Thor • Alergia a perfume",
    slot: "Sábado • 10:00",
    price: "R$ 95,00",
    highlightTag: "Ficha do Pet + Lembrete WhatsApp",
  },
  {
    id: "cabeleireiro",
    label: "Salão de Beleza",
    demoHref: "/demo/cabeleireiro",
    businessName: "Salão Adelaide Studio",
    domain: "flowsyncapps.com.br/p/adelaide",
    accent: "#C99746",
    customerAction:
      "Cliente agenda Corte + Escova em 1 minuto sem esperar resposta no WhatsApp, com opção de remarcar sozinha pelo app.",
    serviceName: "Corte Feminino + Escova",
    specialist: "Adelaide Nogueira",
    slot: "Amanhã • 15:00",
    price: "R$ 110,00",
    highlightTag: "App Próprio + Zero Concorrentes",
  },
  {
    id: "manicure",
    label: "Manicure & Estética",
    demoHref: "/demo/manicure",
    businessName: "Atelier Bela Unha",
    domain: "flowsyncapps.com.br/p/belaunha",
    accent: "#D95D89",
    customerAction:
      "Cliente reserva Esmaltação em Gel sexta às 14h, recebe aviso automático no WhatsApp e não esquece mais o horário.",
    serviceName: "Manicure + Esmaltação em Gel",
    specialist: "Camila Duarte",
    slot: "Sexta • 14:00",
    price: "R$ 75,00",
    highlightTag: "Sinal Pix Anti-Falta + WhatsApp",
  },
];

const PLANS = [
  {
    name: "Pro Mensal",
    price: "R$ 59,90",
    period: "/mês",
    subline: "7 dias grátis • Sem taxa de implantação • Cancele quando quiser",
    badge: "Ideal para começar",
    highlight: false,
    description:
      "Tudo o que sua barbearia, pet shop ou salão precisa para acabar com furos na agenda e ter app próprio no celular do cliente.",
    features: [
      "App próprio instalável (Android e iPhone) sem mostrar concorrentes",
      "Até 5 profissionais na agenda visual + Resumo de caixa e comissões",
      "Confirmação e lembrete automático no WhatsApp (fim do no-show)",
      "Sinal via Pix com botão Copiar Código + Remarcação pelo cliente",
      "Ficha do Pet (nome, porte e alergias) + Pronto para Meta Muse e Google",
      "Ativação assistida no WhatsApp no Dia 0 (se precisar de ajuda)",
    ],
    cta: "Testar 7 Dias Grátis",
  },
  {
    name: "Pro Anual (Pix)",
    price: "R$ 499",
    period: "/ano",
    subline: "Equivalente a R$ 41,58/mês • Economize R$ 219,80 no ano",
    badge: "Mais econômico",
    highlight: true,
    description:
      "O mesmo poder do Plano Pro com 30% de economia no Pix e prioridade na ativação do seu domínio próprio e Google Mapas.",
    features: [
      "Todos os recursos do Plano Pro incluídos por 12 meses",
      "Equivalente a menos de 1 corte ou banho por mês (R$ 41,58/mês)",
      "Domínio próprio (suabarbearia.com.br) com HTTPS configurado",
      "Acompanhamento de ativação no Instagram, Google Mapas e Meta Muse",
      "Acesso prioritário à emissão oficial de NFS-e (Fase 2)",
      "Suporte humano prioritário no WhatsApp",
    ],
    cta: "Começar 7 Dias Grátis",
  },
  {
    name: "Equipe",
    price: "R$ 119,90",
    period: "/mês",
    subline: "7 dias grátis • Profissionais ilimitados • Sem fidelidade",
    badge: "Redes e equipes maiores",
    highlight: false,
    description:
      "Para barbearias, pet shops e salões com mais de 5 cadeiras/profissionais que precisam de permissões por perfil e automações.",
    features: [
      "Profissionais e serviços ilimitados na agenda",
      "Controle de permissões por profissional (dono, gerente, equipe)",
      "Automações de retorno de clientes no WhatsApp (n8n)",
      "Relatório de caixa e comissões completo + trilha de auditoria",
      "Agent Gateway (API REST + MCP) para integrações avançadas",
    ],
    cta: "Testar 7 Dias Grátis",
  },
];

export function FlowSyncLanding({
  supportWhatsapp,
}: {
  supportWhatsapp?: string;
} = {}) {
  const [selectedId, setSelectedId] = useState<string>(VERTICALS[0]!.id);
  const active =
    VERTICALS.find((v) => v.id === selectedId) ?? VERTICALS[0]!;

  return (
    <div className="fs-landing">
      {/* Focused Top Navigation (1 clear conversion goal) */}
      <header className="fs-nav-bar">
        <div className="fs-nav-inner">
          <Link
            href="/"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "10px",
              textDecoration: "none",
              color: "#FFFFFF",
            }}
          >
            <img
              src="/icon.svg"
              alt="FlowSyncApps"
              width={32}
              height={32}
              style={{ borderRadius: "8px" }}
            />
            <span
              className="fs-display"
              style={{ fontSize: "18px", fontWeight: 800, color: "#FFFFFF" }}
            >
              FlowSyncApps
            </span>
          </Link>

          <nav className="fs-nav-links" aria-label="Seções principais">
            <Link href="/profissionais" style={{ color: "#4ADE80", fontWeight: 700 }}>
              🗺️ Mapa de Profissionais
            </Link>
            <a href="#como-funciona">Como funciona</a>
            <a href="#planos">Planos</a>
          </nav>

          <div style={{ display: "flex", alignItems: "center", gap: "8px", flexShrink: 0 }}>
            <Link
              href="/profissionais"
              className="fs-nav-mobile-map"
              style={{
                backgroundColor: "#22C55E",
                color: "#06120A",
                textDecoration: "none",
                fontSize: "12px",
                fontWeight: 800,
                padding: "8px 11px",
                borderRadius: "9px",
                whiteSpace: "nowrap",
                alignItems: "center",
                gap: "4px",
              }}
            >
              🗺️ Mapa
            </Link>
            <Link
              href="/admin"
              style={{
                color: "#E2E8F0",
                textDecoration: "none",
                fontSize: "13px",
                fontWeight: 600,
                padding: "8px 10px",
                borderRadius: "8px",
                border: "1px solid rgba(255,255,255,0.14)",
                whiteSpace: "nowrap",
              }}
            >
              Entrar
            </Link>
            <Link
              href="/admin"
              className="fs-hero-cta fs-hero-cta-primary fs-nav-desktop-only"
              style={{
                padding: "9px 16px",
                fontSize: "13px",
                borderRadius: "10px",
                whiteSpace: "nowrap",
              }}
            >
              Testar 7 Dias Grátis
            </Link>
          </div>
        </div>
      </header>

      {/* HERO — Direct Financial Pain First + Meta Muse as Future-Proof Bonus */}
      <section className="fs-hero">
        <div className="fs-container">
          <div className="fs-hero-grid">
            {/* Left Copy & CTAs */}
            <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
              <h1
                className="fs-display"
                style={{
                  margin: 0,
                  fontSize: "clamp(34px, 4.8vw, 54px)",
                  fontWeight: 800,
                  lineHeight: 1.07,
                  color: "#FFFFFF",
                }}
              >
                Seu app próprio sem concorrentes. Agenda cheia e zero furo.
              </h1>

              <p
                style={{
                  margin: 0,
                  fontSize: "17px",
                  lineHeight: 1.65,
                  color: "#BAC4D6",
                  maxWidth: "56ch",
                }}
              >
                Feito para{" "}
                <strong style={{ color: "#FFFFFF" }}>
                  barbearias, pet shops e salões
                </strong>
                . Seu cliente instala seu aplicativo no celular (Android e iPhone),
                agenda em 1 minuto, recebe{" "}
                <strong style={{ color: "#FFFFFF" }}>
                  lembrete automático no WhatsApp
                </strong>
                , paga <strong style={{ color: "#FFFFFF" }}>sinal via Pix</strong>{" "}
                para acabar com faltas — e seu negócio ainda nasce pronto para ser
                encontrado no <strong style={{ color: "#FFFFFF" }}>Google e Meta Muse</strong>.
              </p>

              <div style={{ display: "flex", flexWrap: "wrap", gap: "10px", paddingTop: "4px" }}>
                <Link
                  href="/profissionais"
                  className="fs-hero-cta"
                  style={{
                    backgroundColor: "#22C55E",
                    color: "#06120A",
                    border: "1px solid #4ADE80",
                    boxShadow: "0 10px 28px rgba(34, 197, 94, 0.25)",
                  }}
                >
                  🗺️ Abrir Mapa de Profissionais
                </Link>
                <Link href="/admin" className="fs-hero-cta fs-hero-cta-primary">
                  Cadastrar Meu Negócio
                  <IconArrowRight size={17} color="#FFFFFF" />
                </Link>
                <Link href={active.demoHref} className="fs-hero-cta fs-hero-cta-ghost">
                  Testar App {active.label} ao Vivo
                </Link>
              </div>

              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: "18px",
                  fontSize: "13px",
                  color: "#94A3B8",
                }}
              >
                <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
                  <IconCheck size={15} color="#5EEAD4" />
                  Pronto em 1 minuto pelo celular
                </span>
                <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
                  <IconCheck size={15} color="#5EEAD4" />
                  Ativação assistida no WhatsApp
                </span>
                <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
                  <IconCheck size={15} color="#5EEAD4" />
                  Zero comissão por agendamento
                </span>
              </div>

              {/* Focused 4-Vertical Selector (Barbearia & Pet Shop first) */}
              <div style={{ paddingTop: "6px" }}>
                <div
                  style={{
                    fontSize: "12px",
                    fontWeight: 600,
                    color: "#8E99AD",
                    marginBottom: "10px",
                  }}
                >
                  Escolha seu segmento e veja como o app funciona na prática:
                </div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                  {VERTICALS.map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      className="fs-pill"
                      data-active={active.id === v.id}
                      onClick={() => setSelectedId(v.id)}
                    >
                      {v.id === "petshop" ? (
                        <IconPaw
                          size={14}
                          color={active.id === v.id ? "#0B0D12" : "#94A3B8"}
                        />
                      ) : (
                        <IconScissors
                          size={14}
                          color={active.id === v.id ? "#0B0D12" : "#94A3B8"}
                        />
                      )}
                      {v.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Right Interactive Live Booking + WhatsApp Stage */}
            <div className="fs-stage" aria-live="polite">
              <div
                style={{
                  backgroundColor: "#1A1E2B",
                  border: "1px solid rgba(255,255,255,0.08)",
                  borderRadius: "14px",
                  padding: "16px",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    marginBottom: "8px",
                  }}
                >
                  <span
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "7px",
                      fontSize: "12px",
                      fontWeight: 700,
                      color: "#E2E8F0",
                    }}
                  >
                    <IconSmartphone size={15} color="#5EEAD4" />
                    Experiência do seu cliente ({active.label})
                  </span>
                  <span style={{ fontSize: "11px", color: "#5EEAD4", fontWeight: 600 }}>
                    Sem esperar no Zap
                  </span>
                </div>
                <p
                  style={{
                    margin: 0,
                    fontSize: "14px",
                    lineHeight: 1.55,
                    color: "#F1F5F9",
                  }}
                >
                  {active.customerAction}
                </p>
              </div>

              <div className="fs-bridge-connector">
                <IconZap size={15} color="#5EEAD4" />
                <span>{active.highlightTag}</span>
              </div>

              <div
                style={{
                  backgroundColor: "#0D0F16",
                  border: `1px solid ${active.accent}`,
                  borderRadius: "16px",
                  padding: "18px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "14px",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: "10px",
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 700, fontSize: "16px", color: "#FFFFFF" }}>
                      {active.businessName}
                    </div>
                    <div style={{ fontSize: "12px", color: "#94A3B8" }}>
                      https://{active.domain}
                    </div>
                  </div>
                  <span
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "5px",
                      padding: "5px 10px",
                      borderRadius: "999px",
                      backgroundColor: "rgba(22, 134, 91, 0.2)",
                      color: "#4ADE80",
                      fontSize: "11px",
                      fontWeight: 700,
                    }}
                  >
                    <IconCheck size={13} color="#4ADE80" />
                    Confirmado
                  </span>
                </div>

                <div
                  style={{
                    backgroundColor: "#161A26",
                    borderRadius: "12px",
                    padding: "14px",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: "12px",
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 600, fontSize: "14px", color: "#F8FAFC" }}>
                      {active.serviceName}
                    </div>
                    <div
                      style={{
                        fontSize: "12px",
                        color: "#94A3B8",
                        marginTop: "3px",
                        fontVariantNumeric: "tabular-nums",
                      }}
                    >
                      {active.specialist} • {active.slot}
                    </div>
                  </div>
                  <strong
                    style={{
                      fontSize: "17px",
                      color: active.accent,
                      fontVariantNumeric: "tabular-nums",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {active.price}
                  </strong>
                </div>

                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: "8px",
                    fontSize: "12px",
                    color: "#94A3B8",
                  }}
                >
                  <span style={{ display: "inline-flex", alignItems: "center", gap: "6px", color: "#CBD5E1" }}>
                    <IconSparkles size={14} color="#5EEAD4" />
                    Pronto para Google e Meta Muse
                  </span>
                  <Link
                    href={active.demoHref}
                    style={{
                      color: active.accent,
                      fontWeight: 700,
                      textDecoration: "none",
                    }}
                  >
                    Testar App ao Vivo →
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* BEFORE VS AFTER — Concrete Pain for Barbershops & Pet Shops */}
      <section
        id="porque-proprio"
        className="fs-section"
        style={{ backgroundColor: "#FFFFFF" }}
      >
        <div className="fs-container">
          <div style={{ maxWidth: "700px", marginBottom: "40px" }}>
            <h2
              className="fs-display"
              style={{
                margin: "0 0 12px",
                fontSize: "clamp(26px, 3.6vw, 38px)",
                fontWeight: 800,
                color: "#111827",
                lineHeight: 1.15,
              }}
            >
              Chega de perder cliente no WhatsApp ou pagar caro em app que mostra seu concorrente.
            </h2>
            <p style={{ margin: 0, fontSize: "16px", color: "#4B5563", lineHeight: 1.65 }}>
              Em aplicativos de marketplace, você paga mensalidade alta e seu cliente
              vê a barbearia ou pet shop da esquina logo abaixo. No FlowSyncApps, o
              aplicativo instalado no celular do cliente é <strong>100% seu</strong>.
            </p>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 280px), 1fr))",
              gap: "20px",
            }}
          >
            <div className="fs-compare-card" data-tone="before">
              <div style={{ fontSize: "13px", fontWeight: 700, color: "#B91C1C", marginBottom: "12px" }}>
                Sem aplicativo próprio hoje
              </div>
              <h3 style={{ margin: "0 0 14px", fontSize: "20px", fontWeight: 700, color: "#111827" }}>
                Furos na sexta/sábado e 1h por dia respondendo WhatsApp
              </h3>
              <ul style={{ margin: 0, paddingLeft: "18px", display: "flex", flexDirection: "column", gap: "10px", fontSize: "14px", color: "#4B5563", lineHeight: 1.55 }}>
                <li>Cliente manda &ldquo;tem horário hoje?&rdquo; às 22h, ninguém responde e ele marca em outro lugar.</li>
                <li>Até 20% de faltas (no-show) no fim de semana por falta de lembrete e sinal via Pix.</li>
                <li>Planilha manual toda sexta para fechar caixa e calcular comissão de cada profissional.</li>
                <li>No Pet Shop, falta saber o porte e alergias do pet antes de encaixar no banho &amp; tosa.</li>
              </ul>
            </div>

            <div className="fs-compare-card" data-tone="after">
              <div style={{ fontSize: "13px", fontWeight: 700, color: "#0F766E", marginBottom: "12px" }}>
                Com o seu App FlowSyncApps
              </div>
              <h3 style={{ margin: "0 0 14px", fontSize: "20px", fontWeight: 700, color: "#111827" }}>
                App instalado no celular do cliente + caixa e comissões no automático
              </h3>
              <ul style={{ margin: 0, paddingLeft: "18px", display: "flex", flexDirection: "column", gap: "10px", fontSize: "14px", color: "#1F2937", lineHeight: 1.55 }}>
                <li><strong>App próprio instalável (PWA):</strong> seu logo na tela inicial do cliente, sem concorrentes.</li>
                <li><strong>Lembrete automático no WhatsApp + Sinal via Pix:</strong> reduz faltas drasticamente.</li>
                <li><strong>Remarcação em 2 toques pelo cliente:</strong> libera a vaga automaticamente na sua agenda.</li>
                <li><strong>Resumo de caixa e comissões + Ficha do Pet:</strong> aposenta a planilha de vez.</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* HOW IT WORKS IN 3 SIMPLE STEPS */}
      <section
        id="como-funciona"
        className="fs-section"
        style={{ backgroundColor: "#F7F9FC", borderTop: "1px solid #E4E8F0" }}
      >
        <div className="fs-container">
          <div style={{ maxWidth: "680px", marginBottom: "36px" }}>
            <h2
              className="fs-display"
              style={{
                margin: "0 0 12px",
                fontSize: "clamp(26px, 3.6vw, 38px)",
                fontWeight: 800,
                color: "#111827",
                lineHeight: 1.15,
              }}
            >
              No ar em 1 minuto — e com suporte humano no WhatsApp no Dia 0.
            </h2>
            <p style={{ margin: 0, fontSize: "16px", color: "#4B5563", lineHeight: 1.65 }}>
              Sem sistemas complicados. Você cria tudo sozinho pelo celular e, se
              quiser ajuda para cadastrar seus serviços ou ativar no Google Mapas,
              nossa equipe te atende no WhatsApp.
            </p>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 240px), 1fr))",
              gap: "18px",
            }}
          >
            {[
              {
                Icon: IconSmartphone,
                step: "1. Crie em 1 minuto",
                desc: "Escolha Barbearia, Pet Shop ou Salão, digite seu nome e o app já nasce com 3 serviços prontos para editar e sua cor de marca.",
              },
              {
                Icon: IconCalendar,
                step: "2. Compartilhe no WhatsApp e Instagram",
                desc: "Mande seu link para os clientes fixos. Eles instalam seu app no Android ou iPhone e agendam sem precisar criar senha.",
              },
              {
                Icon: IconGlobe,
                step: "3. Receba agendamentos 24h (+ Meta Muse)",
                desc: "Cada reserva cai na agenda visual, calcula comissões automaticamente, dispara aviso no WhatsApp e já fica estruturada para o Google e o Meta Muse.",
              },
            ].map(({ Icon, step, desc }) => (
              <div
                key={step}
                style={{
                  backgroundColor: "#FFFFFF",
                  border: "1px solid #E4E8F0",
                  borderRadius: "16px",
                  padding: "24px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "12px",
                }}
              >
                <div
                  style={{
                    width: "40px",
                    height: "40px",
                    borderRadius: "10px",
                    backgroundColor: "#EBF0FF",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Icon size={20} color="#3157D5" />
                </div>
                <h3 style={{ margin: 0, fontSize: "17px", fontWeight: 700, color: "#111827" }}>
                  {step}
                </h3>
                <p style={{ margin: 0, fontSize: "14px", color: "#4B5563", lineHeight: 1.6 }}>
                  {desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* PLANS — CAC-Healthy Pro Pricing + Annual Pix Offer */}
      <section
        id="planos"
        className="fs-section"
        style={{ backgroundColor: "#FFFFFF", borderTop: "1px solid #E4E8F0" }}
      >
        <div className="fs-container">
          <div style={{ maxWidth: "680px", marginBottom: "40px" }}>
            <h2
              className="fs-display"
              style={{
                margin: "0 0 12px",
                fontSize: "clamp(26px, 3.6vw, 38px)",
                fontWeight: 800,
                color: "#111827",
                lineHeight: 1.15,
              }}
            >
              1 único horário salvo de falta já paga o mês inteiro.
            </h2>
            <p style={{ margin: 0, fontSize: "16px", color: "#4B5563", lineHeight: 1.65 }}>
              Comece com <strong>7 dias grátis</strong> e ativação assistida no
              WhatsApp. Zero taxa de implantação e zero comissão sobre os seus
              serviços.
            </p>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 270px), 1fr))",
              gap: "20px",
            }}
          >
            {PLANS.map((plan) => (
              <div
                key={plan.name}
                style={{
                  backgroundColor: plan.highlight ? "#0F1219" : "#F7F9FC",
                  color: plan.highlight ? "#FFFFFF" : "#111827",
                  border: plan.highlight
                    ? "1.5px solid #3157D5"
                    : "1px solid #E4E8F0",
                  borderRadius: "18px",
                  padding: "28px 24px",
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
                      marginBottom: "10px",
                      gap: "8px",
                    }}
                  >
                    <h3 style={{ margin: 0, fontSize: "20px", fontWeight: 700 }}>
                      {plan.name}
                    </h3>
                    <span
                      style={{
                        padding: "4px 10px",
                        borderRadius: "999px",
                        backgroundColor: plan.highlight ? "#3157D5" : "#EBF0FF",
                        color: plan.highlight ? "#FFFFFF" : "#3157D5",
                        fontSize: "11px",
                        fontWeight: 700,
                        whiteSpace: "nowrap",
                      }}
                    >
                      {plan.badge}
                    </span>
                  </div>

                  <p
                    style={{
                      margin: "0 0 20px",
                      fontSize: "14px",
                      color: plan.highlight ? "#94A3B8" : "#4B5563",
                      lineHeight: 1.5,
                    }}
                  >
                    {plan.description}
                  </p>

                  <div style={{ marginBottom: "20px" }}>
                    <div
                      className="fs-display"
                      style={{
                        fontSize: "34px",
                        fontWeight: 800,
                        fontVariantNumeric: "tabular-nums",
                      }}
                    >
                      {plan.price}
                      <span
                        style={{
                          fontSize: "14px",
                          fontWeight: 500,
                          opacity: 0.7,
                        }}
                      >
                        {plan.period}
                      </span>
                    </div>
                    <div
                      style={{
                        fontSize: "12px",
                        color: plan.highlight ? "#5EEAD4" : "#16865B",
                        fontWeight: 600,
                        marginTop: "4px",
                      }}
                    >
                      {plan.subline}
                    </div>
                  </div>

                  <ul
                    style={{
                      margin: 0,
                      padding: 0,
                      listStyle: "none",
                      display: "flex",
                      flexDirection: "column",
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
                          color: plan.highlight ? "#E2E8F0" : "#374151",
                        }}
                      >
                        <IconCheck
                          size={16}
                          color={plan.highlight ? "#5EEAD4" : "#16865B"}
                        />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Link
                  href="/admin"
                  className={
                    plan.highlight
                      ? "fs-hero-cta fs-hero-cta-primary"
                      : "fs-hero-cta"
                  }
                  style={
                    plan.highlight
                      ? undefined
                      : {
                          backgroundColor: "#FFFFFF",
                          color: "#111827",
                          border: "1px solid #D1D5DB",
                        }
                  }
                >
                  {plan.cta}
                </Link>
              </div>
            ))}
          </div>

          {/* Transparent Roadmap Note (Honest Fase 2 NFS-e — zero false promises) */}
          <div
            style={{
              marginTop: "24px",
              padding: "18px 22px",
              borderRadius: "14px",
              backgroundColor: "#F7F9FC",
              border: "1px solid #E4E8F0",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "14px",
            }}
          >
            <div style={{ maxWidth: "740px" }}>
              <strong style={{ fontSize: "14px", color: "#111827" }}>
                Em breve (Fase 2): Emissão oficial de NFS-e Padrão Nacional integrada
              </strong>
              <p style={{ margin: "4px 0 0", fontSize: "13px", color: "#4B5563", lineHeight: 1.55 }}>
                Hoje você já conta com <strong>comprovante de atendimento e relatório de caixa/comissões</strong> (sem valor fiscal; não substitui contador). Assinantes da Fase 1 têm acesso antecipado gratuito à ativação da emissão oficial de NFS-e assim que homologada.
              </p>
            </div>
            <Link
              href="/admin"
              style={{
                padding: "10px 18px",
                borderRadius: "10px",
                backgroundColor: "#111827",
                color: "#FFFFFF",
                textDecoration: "none",
                fontSize: "13px",
                fontWeight: 700,
                whiteSpace: "nowrap",
              }}
            >
              Garantir 7 Dias Grátis
            </Link>
          </div>
        </div>
      </section>

      {/* CLOSING CTA BANNER */}
      <section
        style={{
          backgroundColor: "#0B0D12",
          color: "#FFFFFF",
          padding: "72px 0",
        }}
      >
        <div
          className="fs-container"
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            textAlign: "center",
            gap: "18px",
          }}
        >
          <h2
            className="fs-display"
            style={{
              margin: 0,
              fontSize: "clamp(28px, 4vw, 44px)",
              fontWeight: 800,
              maxWidth: "22ch",
              lineHeight: 1.12,
            }}
          >
            Coloque o app do seu negócio na tela do seu cliente hoje.
          </h2>
          <p
            style={{
              margin: 0,
              fontSize: "16px",
              color: "#BAC4D6",
              maxWidth: "56ch",
              lineHeight: 1.6,
            }}
          >
            Crie em 1 minuto, teste 7 dias grátis com suporte humano no WhatsApp e
            pare de perder horários por falta de confirmação.
          </p>
          <div style={{ display: "flex", gap: "12px", flexWrap: "wrap", justifyContent: "center", paddingTop: "8px" }}>
            <Link href="/admin" className="fs-hero-cta fs-hero-cta-primary">
              Criar Meu App Agora
              <IconArrowRight size={17} color="#FFFFFF" />
            </Link>
            <Link href={active.demoHref} className="fs-hero-cta fs-hero-cta-ghost">
              Testar Demo ({active.label})
            </Link>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer
        style={{
          backgroundColor: "#08090D",
          color: "#94A3B8",
          padding: "28px 0",
          borderTop: "1px solid rgba(255,255,255,0.08)",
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
            gap: "14px",
          }}
        >
          <div style={{ display: "inline-flex", alignItems: "center", gap: "8px" }}>
            <IconShield size={15} color="#5EEAD4" />
            <span>
              <strong style={{ color: "#FFFFFF" }}>FlowSyncApps</strong> — Seu app próprio, sua agenda cheia.
            </span>
          </div>
          <div style={{ display: "flex", gap: "18px", flexWrap: "wrap" }}>
            <Link href="/demo" style={{ color: "#94A3B8", textDecoration: "none" }}>
              Demo Barbearia
            </Link>
            <Link href="/demo/petshop" style={{ color: "#94A3B8", textDecoration: "none" }}>
              Demo Pet Shop
            </Link>
            <Link href="/profissionais" style={{ color: "#4ADE80", textDecoration: "none", fontWeight: 600 }}>
              Mapa de Profissionais
            </Link>
            <Link href="/admin" style={{ color: "#94A3B8", textDecoration: "none" }}>
              Painel Admin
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
