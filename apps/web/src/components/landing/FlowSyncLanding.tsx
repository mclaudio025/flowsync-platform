"use client";

import { useState } from "react";
import Link from "next/link";
import {
  IconArrowRight,
  IconBriefcase,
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

interface VerticalScenario {
  id: string;
  label: string;
  demoHref: string;
  businessName: string;
  domain: string;
  accent: string;
  musePrompt: string;
  serviceName: string;
  specialist: string;
  slot: string;
  price: string;
  categorySchema: string;
}

const VERTICALS: readonly VerticalScenario[] = [
  {
    id: "cabeleireiro",
    label: "Cabeleireiro",
    demoHref: "/demo/cabeleireiro",
    businessName: "Salão Adelaide Studio",
    domain: "adelaidestudio.com.br",
    accent: "#C99746",
    musePrompt:
      "Muse, encontra um cabeleireiro perto de mim e marca corte com escova amanhã às 15h.",
    serviceName: "Corte Feminino + Escova",
    specialist: "Adelaide Nogueira",
    slot: "Amanhã • 15:00",
    price: "R$ 110,00",
    categorySchema: "HairSalon",
  },
  {
    id: "barbearia",
    label: "Barbearia",
    demoHref: "/demo",
    businessName: "BarberFlow Studio",
    domain: "barberflow.com.br",
    accent: "#D99B38",
    musePrompt:
      "Muse, agenda degradê e barba terapia hoje às 18h na barbearia aberta mais próxima.",
    serviceName: "Corte + Barba Premium",
    specialist: "Rafael Costa",
    slot: "Hoje • 18:00",
    price: "R$ 85,00",
    categorySchema: "BarberShop",
  },
  {
    id: "manicure",
    label: "Manicure",
    demoHref: "/demo/manicure",
    businessName: "Atelier Bela Unha",
    domain: "belaunha.com.br",
    accent: "#D95D89",
    musePrompt:
      "Muse, procura uma manicure com horário livre sexta às 14h para esmaltação em gel.",
    serviceName: "Manicure + Esmaltação em Gel",
    specialist: "Camila Duarte",
    slot: "Sexta • 14:00",
    price: "R$ 75,00",
    categorySchema: "NailSalon",
  },
  {
    id: "petshop",
    label: "Pet Shop",
    demoHref: "/demo/petshop",
    businessName: "PetCare Banho & Tosa",
    domain: "petcarelocal.com.br",
    accent: "#15A6A0",
    musePrompt:
      "Muse, marca banho e tosa higiênica pro meu Shih-tzu sábado às 10h perto de casa.",
    serviceName: "Banho + Tosa Higiênica (Porte P)",
    specialist: "Equipe Grooming",
    slot: "Sábado • 10:00",
    price: "R$ 95,00",
    categorySchema: "PetStore",
  },
  {
    id: "estetica",
    label: "Estética",
    demoHref: "/demo/estetica",
    businessName: "Clínica Pele Viva",
    domain: "peleviva.com.br",
    accent: "#4F75E8",
    musePrompt:
      "Muse, agenda limpeza de pele profunda quinta-feira no fim da tarde por perto.",
    serviceName: "Limpeza de Pele Profunda",
    specialist: "Dra. Larissa Lima",
    slot: "Quinta • 17:30",
    price: "R$ 160,00",
    categorySchema: "BeautySalon",
  },
  {
    id: "psicologo",
    label: "Psicólogo / Saúde",
    demoHref: "/demo/psicologo",
    businessName: "Dra. Marina Costa • Psicologia",
    domain: "dramarinacosta.com.br",
    accent: "#2B6CB0",
    musePrompt:
      "Muse, encontra uma psicóloga com horário online por vídeo amanhã às 19h.",
    serviceName: "Sessão Individual (Online/Presencial)",
    specialist: "Dra. Marina Costa • CRP 11/14820",
    slot: "Amanhã • 19:00",
    price: "R$ 180,00",
    categorySchema: "MedicalClinic",
  },
  {
    id: "advogado",
    label: "Advogado / Consultor",
    demoHref: "/demo/advogado",
    businessName: "Dr. Eduardo Vasconcelos • Advocacia",
    domain: "vasconcelosadv.com.br",
    accent: "#C99746",
    musePrompt:
      "Muse, agenda uma consulta trabalhista online ou presencial essa semana.",
    serviceName: "Consulta Jurídica Inicial",
    specialist: "Dr. Eduardo Vasconcelos • OAB/CE 28.410",
    slot: "Quarta • 16:00",
    price: "R$ 250,00",
    categorySchema: "LegalService",
  },
];

const PLANS = [
  {
    name: "Essencial",
    monthly: "R$ 29,90",
    badge: "Menos de 1 atendimento/mês",
    highlight: false,
    description:
      "Ideal para profissionais liberais e autônomos (psicólogos, dentistas, advogados, nutricionistas, manicures e barbeiros).",
    features: [
      "14 dias grátis • Sem taxa de implantação",
      "App PWA instalável + página própria com registro (CRP/OAB/CRO)",
      "Agenda online 24h (Presencial, Online ou Domicílio)",
      "Otimizado para ser encontrado pelo Meta Muse e Google",
      "Link profissional rápido pronto para WhatsApp e Instagram",
    ],
  },
  {
    name: "Pro",
    monthly: "R$ 59,90",
    badge: "Mais escolhido",
    highlight: true,
    description:
      "Para salões, barbearias, pet shops e consultórios que querem eliminar faltas, emitir NFS-e 2027 e fidelizar clientes.",
    features: [
      "14 dias grátis • Sem taxa de implantação",
      "Até 5 profissionais na agenda visual (Desktop + Mobile)",
      "Emissão de NFS-e Padrão Nacional em 1 clique (Reforma 2027 / NBS / IBS-CBS)",
      "Lembretes automáticos no WhatsApp (fim dos furos/no-show)",
      "Domínio próprio (seunegocio.com.br) com HTTPS + Sinal via Pix",
    ],
  },
  {
    name: "Equipe",
    monthly: "R$ 119,90",
    badge: "Escala total",
    highlight: false,
    description:
      "Para negócios em crescimento com equipe maior, envio automático da nota no WhatsApp e integração completa com IAs.",
    features: [
      "14 dias grátis • Sem taxa de implantação",
      "Profissionais e serviços ilimitados",
      "NFS-e Padrão Nacional + envio automático do PDF/XML no WhatsApp",
      "Automações de retorno automático de clientes (n8n + WhatsApp)",
      "Agent Gateway (API REST + MCP) + Permissões (RBAC) e Auditoria",
    ],
  },
];

export function FlowSyncLanding() {
  const [selectedId, setSelectedId] = useState<string>(VERTICALS[0]!.id);
  const active =
    VERTICALS.find((v) => v.id === selectedId) ?? VERTICALS[0]!;

  return (
    <div className="fs-landing">
      {/* Top Navigation */}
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
            <a href="#porque-muse">Por que o Muse?</a>
            <a href="#segmentos">Segmentos</a>
            <a href="#recursos">Plataforma</a>
            <a href="#planos">Planos</a>
          </nav>

          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <Link
              href="/admin"
              style={{
                color: "#CBD5E1",
                textDecoration: "none",
                fontSize: "14px",
                fontWeight: 600,
                padding: "8px 12px",
              }}
            >
              Entrar
            </Link>
            <Link
              href={active.demoHref}
              className="fs-hero-cta fs-hero-cta-primary"
              style={{ padding: "9px 16px", fontSize: "13px", borderRadius: "10px" }}
            >
              Ver App {active.label}
            </Link>
          </div>
        </div>
      </header>

      {/* HERO — First Impression */}
      <section className="fs-hero">
        <div className="fs-container">
          <div className="fs-hero-grid">
            {/* Left Copy & CTAs */}
            <div style={{ display: "flex", flexDirection: "column", gap: "22px" }}>
              <h1
                className="fs-display"
                style={{
                  margin: 0,
                  fontSize: "clamp(36px, 5vw, 56px)",
                  fontWeight: 800,
                  lineHeight: 1.06,
                  color: "#FFFFFF",
                }}
              >
                Abra as portas do seu negócio para o Muse.
              </h1>

              <p
                style={{
                  margin: 0,
                  fontSize: "17px",
                  lineHeight: 1.65,
                  color: "#BAC4D6",
                  maxWidth: "54ch",
                }}
              >
                Hoje os clientes já pedem ao <strong style={{ color: "#FFFFFF" }}>Meta Muse</strong> e às IAs para encontrar e agendar{" "}
                <strong style={{ color: "#FFFFFF" }}>cabeleireiros, barbearias, manicures, pet shops e profissionais liberais</strong>{" "}
                (psicólogos, dentistas, advogados, nutricionistas e consultores). A FlowSyncApps coloca seu negócio no ar com{" "}
                <strong style={{ color: "#FFFFFF" }}>aplicativo próprio (PWA)</strong>, agenda presencial ou online e ponte direta para fechar horários 24h.
              </p>

              <div style={{ display: "flex", flexWrap: "wrap", gap: "12px", paddingTop: "4px" }}>
                <Link href="/admin" className="fs-hero-cta fs-hero-cta-primary">
                  Conectar Meu Negócio
                  <IconArrowRight size={17} color="#FFFFFF" />
                </Link>
                <Link href={active.demoHref} className="fs-hero-cta fs-hero-cta-ghost">
                  Testar App {active.label} ao Vivo
                </Link>
              </div>

              {/* Interactive Vertical Pills */}
              <div style={{ paddingTop: "10px" }}>
                <div
                  style={{
                    fontSize: "12px",
                    fontWeight: 600,
                    color: "#8E99AD",
                    marginBottom: "10px",
                  }}
                >
                  Simule como o Muse agenda no seu segmento:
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
                      ) : v.id === "advogado" ? (
                        <IconBriefcase
                          size={14}
                          color={active.id === v.id ? "#0B0D12" : "#94A3B8"}
                        />
                      ) : v.id === "psicologo" ? (
                        <IconShield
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

            {/* Right Interactive Muse -> FlowSync Bridge Stage */}
            <div className="fs-stage" aria-live="polite">
              {/* Step 1: Customer asks Meta Muse */}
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
                    <IconSparkles size={15} color="#5EEAD4" />
                    Pedido do cliente no Meta Muse
                  </span>
                  <span style={{ fontSize: "11px", color: "#5EEAD4", fontWeight: 600 }}>
                    Conectado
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
                  &ldquo;{active.musePrompt}&rdquo;
                </p>
              </div>

              {/* Bridge Connector */}
              <div className="fs-bridge-connector">
                <IconZap size={15} color="#5EEAD4" />
                <span>
                  Ponte FlowSyncApps: Schema.org ({active.categorySchema}) + Horário ao vivo + Agent Gateway
                </span>
              </div>

              {/* Step 2: Business White-Label App Confirmation */}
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
                    Horário Confirmado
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
                    fontSize: "12px",
                    color: "#94A3B8",
                  }}
                >
                  <span>Registrado automaticamente na Agenda do Admin</span>
                  <Link
                    href={active.demoHref}
                    style={{
                      color: active.accent,
                      fontWeight: 700,
                      textDecoration: "none",
                    }}
                  >
                    Abrir App →
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2: THE REAL PROBLEM (Before vs After) */}
      <section id="porque-muse" className="fs-section">
        <div className="fs-container">
          <div style={{ maxWidth: "680px", marginBottom: "40px" }}>
            <h2
              className="fs-display"
              style={{
                margin: "0 0 12px",
                fontSize: "clamp(26px, 3.6vw, 38px)",
                fontWeight: 800,
                lineHeight: 1.15,
              }}
            >
              O cliente já está pedindo para o Muse. Seu negócio está visível?
            </h2>
            <p style={{ margin: 0, fontSize: "16px", color: "#4B5563", lineHeight: 1.65 }}>
              As grandes redes já estão integradas às inteligências artificiais. Sem página própria estruturada e agenda conectada, o comércio local perde o cliente antes mesmo de saber que ele procurou.
            </p>
          </div>

          <div className="fs-contrast-grid">
            {/* Before */}
            <div
              style={{
                backgroundColor: "#FFFFFF",
                border: "1px solid #E5E7EB",
                borderRadius: "16px",
                padding: "28px",
              }}
            >
              <h3 style={{ margin: "0 0 14px", fontSize: "19px", fontWeight: 700, color: "#991B1B" }}>
                Sem a FlowSyncApps — Portas fechadas para a IA
              </h3>
              <ul
                style={{
                  margin: 0,
                  paddingLeft: "18px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "12px",
                  fontSize: "15px",
                  color: "#4B5563",
                  lineHeight: 1.55,
                }}
              >
                <li>O Muse até vê seu pino no mapa, mas não encontra preços nem horários livres.</li>
                <li>Sem link de agendamento próprio, a IA não consegue marcar o cliente.</li>
                <li>Atendimento dependente de responder mensagem manual no WhatsApp o dia inteiro.</li>
                <li>O cliente acaba agendando no concorrente que respondeu e confirmou na hora.</li>
              </ul>
            </div>

            {/* After */}
            <div
              style={{
                backgroundColor: "#0F172A",
                color: "#F8FAFC",
                border: "1px solid #1E293B",
                borderRadius: "16px",
                padding: "28px",
              }}
            >
              <h3 style={{ margin: "0 0 14px", fontSize: "19px", fontWeight: 700, color: "#5EEAD4" }}>
                Com a FlowSyncApps — Enxergado e agendado 24h
              </h3>
              <ul
                style={{
                  margin: 0,
                  paddingLeft: "18px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "12px",
                  fontSize: "15px",
                  color: "#CBD5E1",
                  lineHeight: 1.55,
                }}
              >
                <li>Seu estabelecimento no ar no seu domínio próprio com dados estruturados para o Muse.</li>
                <li>Aplicativo PWA instalável no celular do cliente com a sua logo e suas cores.</li>
                <li>Agenda visual multi-profissional que bloqueia horários duplicados automaticamente.</li>
                <li>Confirmação instantânea e cobrança de sinal Pix/Cartão segura sob aprovação do cliente.</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 3: VERTICALS READY OUT OF THE BOX */}
      <section
        id="segmentos"
        className="fs-section"
        style={{ backgroundColor: "#FFFFFF", borderTop: "1px solid #E5E7EB", borderBottom: "1px solid #E5E7EB" }}
      >
        <div className="fs-container">
          <div style={{ maxWidth: "660px", marginBottom: "36px" }}>
            <h2
              className="fs-display"
              style={{
                margin: "0 0 10px",
                fontSize: "clamp(26px, 3.6vw, 36px)",
                fontWeight: 800,
              }}
            >
              Para negócios locais e profissionais liberais.
            </h2>
            <p style={{ margin: 0, fontSize: "16px", color: "#4B5563", lineHeight: 1.6 }}>
              De salões e pet shops a psicólogos, dentistas, advogados, nutricionistas, personal trainers e consultores — presencial, online ou em domicílio.
            </p>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
              gap: "16px",
            }}
          >
            {VERTICALS.map((v) => (
              <div
                key={v.id}
                style={{
                  backgroundColor: "#FAFBFD",
                  border: "1px solid #E4E8F0",
                  borderRadius: "14px",
                  padding: "20px",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                  gap: "14px",
                }}
              >
                <div>
                  <div
                    style={{
                      width: "10px",
                      height: "10px",
                      borderRadius: "999px",
                      backgroundColor: v.accent,
                      marginBottom: "12px",
                    }}
                  />
                  <h3 style={{ margin: "0 0 6px", fontSize: "17px", fontWeight: 700 }}>
                    {v.label}
                  </h3>
                  <p style={{ margin: 0, fontSize: "13px", color: "#4B5563", lineHeight: 1.55 }}>
                    Ex.: <strong>{v.serviceName}</strong> agendado direto pelo app PWA ou via Meta Muse.
                  </p>
                </div>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    fontSize: "12px",
                    fontWeight: 600,
                    color: "#667085",
                  }}
                >
                  <span>Schema.org: {v.categorySchema}</span>
                  <Link
                    href={v.demoHref}
                    style={{ color: "#3157D5", textDecoration: "none", fontWeight: 700 }}
                  >
                    Ver Demo →
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 4: WHY PAY FOR YOUR OWN APP (REAL DAILY ROI) */}
      <section id="recursos" className="fs-section">
        <div className="fs-container">
          <div style={{ maxWidth: "680px", marginBottom: "40px" }}>
            <h2
              className="fs-display"
              style={{
                margin: "0 0 10px",
                fontSize: "clamp(26px, 3.6vw, 36px)",
                fontWeight: 800,
              }}
            >
              Muito além de aparecer no Muse: um único furo evitado já paga o mês inteiro.
            </h2>
            <p style={{ margin: 0, fontSize: "16px", color: "#4B5563", lineHeight: 1.6 }}>
              Qualquer um cria um perfil grátis na internet, mas um perfil estático não organiza sua agenda, não reduz faltas e não segura o cliente no seu negócio.
            </p>
          </div>

          <div className="fs-pillars-grid">
            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              <div
                style={{
                  width: "42px",
                  height: "42px",
                  borderRadius: "12px",
                  backgroundColor: "#EBF0FF",
                  color: "#3157D5",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <IconSmartphone size={20} color="#3157D5" />
              </div>
              <h3 style={{ margin: 0, fontSize: "19px", fontWeight: 700 }}>
                Seu App na tela inicial — sem concorrentes
              </h3>
              <p style={{ margin: 0, fontSize: "15px", color: "#4B5563", lineHeight: 1.6 }}>
                Em aplicativos de marketplace, seu cliente vê 10 concorrentes ao lado do seu nome. Com o PWA da FlowSyncApps, o ícone no celular dele abre <strong>só o seu negócio</strong> em 2 toques.
              </p>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              <div
                style={{
                  width: "42px",
                  height: "42px",
                  borderRadius: "12px",
                  backgroundColor: "#E6F7F6",
                  color: "#15A6A0",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <IconCalendar size={20} color="#15A6A0" />
              </div>
              <h3 style={{ margin: 0, fontSize: "19px", fontWeight: 700 }}>
                Fim dos furos e do WhatsApp travado
              </h3>
              <p style={{ margin: 0, fontSize: "15px", color: "#4B5563", lineHeight: 1.6 }}>
                Pare de interromper o corte ou o banho do pet para responder &ldquo;tem horário?&rdquo;. Agenda 24h anti-conflito + lembretes automáticos no WhatsApp e opção de sinal via Pix.
              </p>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              <div
                style={{
                  width: "42px",
                  height: "42px",
                  borderRadius: "12px",
                  backgroundColor: "#FEF5E6",
                  color: "#B45309",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <IconGlobe size={20} color="#B45309" />
              </div>
              <h3 style={{ margin: 0, fontSize: "19px", fontWeight: 700 }}>
                Pronto para o Muse e para a NFS-e 2027
              </h3>
              <p style={{ margin: 0, fontSize: "15px", color: "#4B5563", lineHeight: 1.6 }}>
                Páginas estruturadas para o <strong>Meta Muse</strong> + emissão em 1 clique da <strong>NFS-e Padrão Nacional</strong> (MEI, Simples, CNPJ Técnico, NBS e redução de 60% na Saúde da Reforma Tributária).
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 5: ACCESSIBLE VOLUME PRICING */}
      <section
        id="planos"
        className="fs-section"
        style={{ backgroundColor: "#FFFFFF", borderTop: "1px solid #E5E7EB" }}
      >
        <div className="fs-container">
          <div style={{ maxWidth: "660px", marginBottom: "40px" }}>
            <h2
              className="fs-display"
              style={{
                margin: "0 0 10px",
                fontSize: "clamp(26px, 3.6vw, 36px)",
                fontWeight: 800,
              }}
            >
              Preço justo para caber no bolso de todo negócio local.
            </h2>
            <p style={{ margin: 0, fontSize: "16px", color: "#4B5563", lineHeight: 1.6 }}>
              Comece com <strong>14 dias grátis</strong> e <strong>zero taxa de implantação</strong>. Cancele quando quiser, sem fidelidade.
            </p>
          </div>

          <div className="fs-pricing-grid">
            {PLANS.map((plan) => (
              <div
                key={plan.name}
                style={{
                  backgroundColor: plan.highlight ? "#0B0D12" : "#FAFBFD",
                  color: plan.highlight ? "#F8FAFC" : "#111827",
                  border: plan.highlight
                    ? "1px solid #3157D5"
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
                      gap: "8px",
                      marginBottom: "10px",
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
                      {plan.monthly}
                      <span
                        style={{
                          fontSize: "14px",
                          fontWeight: 500,
                          opacity: 0.7,
                        }}
                      >
                        /mês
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
                      Sem taxa de implantação • 14 dias grátis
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
                  Testar 14 Dias Grátis
                </Link>
              </div>
            ))}
          </div>

          {/* Optional VIP Setup Add-on */}
          <div
            style={{
              marginTop: "24px",
              padding: "20px 24px",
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
            <div style={{ maxWidth: "680px" }}>
              <strong style={{ fontSize: "15px", color: "#111827" }}>
                Prefere que a nossa equipe configure tudo para você? (Opcional)
              </strong>
              <p style={{ margin: "4px 0 0", fontSize: "14px", color: "#4B5563" }}>
                <strong>Implantação VIP — R$ 199 (pagamento único):</strong> cadastramos sua logo, cores, catálogo de serviços, conectamos seu domínio próprio e deixamos seu Google Meu Negócio pronto para o Muse.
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
              Quero Implantação VIP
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
              maxWidth: "20ch",
              lineHeight: 1.12,
            }}
          >
            Seja enxergado pelo Muse antes da sua concorrência.
          </h2>
          <p
            style={{
              margin: 0,
              fontSize: "16px",
              color: "#BAC4D6",
              maxWidth: "54ch",
              lineHeight: 1.6,
            }}
          >
            Coloque seu salão, barbearia, pet shop, consultório ou escritório na nova economia agêntica com aplicativo próprio e agenda inteligente.
          </p>
          <div style={{ display: "flex", gap: "12px", flexWrap: "wrap", justifyContent: "center", paddingTop: "8px" }}>
            <Link href="/admin" className="fs-hero-cta fs-hero-cta-primary">
              Criar Minha Conta Agora
              <IconArrowRight size={17} color="#FFFFFF" />
            </Link>
            <Link href={active.demoHref} className="fs-hero-cta fs-hero-cta-ghost">
              Ver Demonstração ({active.label})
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
              <strong style={{ color: "#FFFFFF" }}>FlowSyncApps</strong> — Your Business. Connected.
            </span>
          </div>
          <div style={{ display: "flex", gap: "18px" }}>
            <Link href="/demo" style={{ color: "#94A3B8", textDecoration: "none" }}>
              App Demo PWA
            </Link>
            <Link href="/admin" style={{ color: "#94A3B8", textDecoration: "none" }}>
              Painel Admin
            </Link>
            <a href="/.well-known/flowsync.json" style={{ color: "#94A3B8", textDecoration: "none" }}>
              Agent Discovery
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
