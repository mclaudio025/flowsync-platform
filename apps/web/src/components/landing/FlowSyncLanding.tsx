"use client";

import { useState } from "react";
import Link from "next/link";
import {
  IconArrowRight,
  IconBriefcase,
  IconCalendar,
  IconCheck,
  IconFileText,
  IconGlobe,
  IconHome,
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
  musePrompt: string;
  serviceName: string;
  specialist: string;
  slot: string;
  price: string;
  fiscalTag: string;
  categorySchema: string;
}

const VERTICALS: readonly VerticalScenario[] = [
  {
    id: "diarista",
    label: "Diarista / Autônomo",
    demoHref: "/demo/diarista",
    businessName: "Maria Lima • Diarista & Organização",
    domain: "marialima.app",
    accent: "#15A6A0",
    musePrompt:
      "Muse, encontra uma diarista confiável perto de mim para sexta às 8h que emita nota fiscal.",
    serviceName: "Diária Padrão (até 2 quartos)",
    specialist: "Maria Lima • Em Domicílio",
    slot: "Sexta • 08:00",
    price: "R$ 180,00",
    fiscalTag: "NFS-e • CNPJ Técnico",
    categorySchema: "ProfessionalService",
  },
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
    fiscalTag: "NFS-e • Simples / MEI",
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
    fiscalTag: "NFS-e • Padrão Nacional",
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
    fiscalTag: "NFS-e • MEI / CNPJ Técnico",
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
    fiscalTag: "NFS-e • MEI / Simples",
    categorySchema: "PetStore",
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
    fiscalTag: "NFS-e • Redução 60% Saúde",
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
    fiscalTag: "NFS-e • Redução 30% Reg.",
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
      "Para diaristas, autônomos, manicures, barbeiros e profissionais liberais trabalharem organizados e visíveis no Muse.",
    features: [
      "14 dias grátis • Zero taxa de implantação",
      "Configure sozinho em 5 min pelo celular (+ suporte humano)",
      "App PWA próprio com sua marca, registro ou CNPJ Técnico",
      "Agenda online 24h (Presencial, Online ou em Domicílio)",
      "Página estruturada para ser achado no Meta Muse e Google",
    ],
  },
  {
    name: "Pro",
    monthly: "R$ 59,90",
    badge: "Mais escolhido",
    highlight: true,
    description:
      "Para quem quer agenda cheia, fim dos furos no WhatsApp e emissão da nova NFS-e 2027 em 1 clique.",
    features: [
      "14 dias grátis • Zero taxa de implantação",
      "Emissão de NFS-e Padrão Nacional em 1 clique (MEI, Simples e CNPJ Técnico)",
      "Código NBS + cálculo IBS/CBS e redução de 60% Saúde prontos",
      "Até 5 profissionais na agenda visual + Lembretes no WhatsApp",
      "Domínio próprio (seunegocio.com.br) com HTTPS + Sinal via Pix",
    ],
  },
  {
    name: "Equipe",
    monthly: "R$ 119,90",
    badge: "Escala total",
    highlight: false,
    description:
      "Para salões, clínicas, pet shops e escritórios com equipe maior e automações completas.",
    features: [
      "14 dias grátis • Zero taxa de implantação",
      "Profissionais e serviços ilimitados",
      "NFS-e Padrão Nacional + envio automático do PDF no WhatsApp",
      "Automações de retorno de clientes (n8n + WhatsApp)",
      "Agent Gateway (API REST + MCP) + Permissões (RBAC) e Auditoria",
    ],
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
            <a href="#nota-fiscal">Nota Fiscal 2027</a>
            <a href="#porque-muse">Por que o Muse?</a>
            <a href="#segmentos">Para quem é</a>
            <Link href="/profissionais">Diretório</Link>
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
              Ver App Demo
            </Link>
          </div>
        </div>
      </header>

      {/* HERO — High-Conversion First Impression */}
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
                Seja visto pelo Muse. Emita sua nota fiscal pelo celular.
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
                  diaristas, autônomos, manicures, cabeleireiros, barbearias, pet shops e profissionais liberais
                </strong>
                . Você cria seu próprio aplicativo em <strong style={{ color: "#FFFFFF" }}>5 minutos sozinho</strong>,
                abre as portas para agendamentos pelo <strong style={{ color: "#FFFFFF" }}>Meta Muse</strong> e fica em dia
                com o <strong style={{ color: "#FFFFFF" }}>CNPJ Técnico</strong> e a{" "}
                <strong style={{ color: "#FFFFFF" }}>NFS-e 2027</strong> — com suporte humano sempre que precisar.
              </p>

              <div style={{ display: "flex", flexWrap: "wrap", gap: "12px", paddingTop: "4px" }}>
                <Link href="/admin" className="fs-hero-cta fs-hero-cta-primary">
                  Começar 14 Dias Grátis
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
                  Faça tudo sozinho pelo celular
                </span>
                <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
                  <IconCheck size={15} color="#5EEAD4" />
                  Suporte humano quando precisar
                </span>
                <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
                  <IconCheck size={15} color="#5EEAD4" />
                  A partir de R$ 29,90/mês
                </span>
              </div>

              {/* Interactive Vertical Pills */}
              <div style={{ paddingTop: "6px" }}>
                <div
                  style={{
                    fontSize: "12px",
                    fontWeight: 600,
                    color: "#8E99AD",
                    marginBottom: "10px",
                  }}
                >
                  Escolha sua profissão e veja como o Muse agenda e gera sua nota:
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
                      ) : v.id === "diarista" ? (
                        <IconHome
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

            {/* Right Interactive Muse -> FlowSync -> NFS-e Stage */}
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
                    Encontrado na hora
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
                  Ponte FlowSyncApps: Agenda ao vivo + App PWA + {active.fiscalTag}
                </span>
              </div>

              {/* Step 2: Business White-Label App Confirmation + 1-Click NFS-e */}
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
                    Agendado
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
                    <IconFileText size={14} color="#5EEAD4" />
                    {active.fiscalTag} em 1 clique
                  </span>
                  <Link
                    href={active.demoHref}
                    style={{
                      color: active.accent,
                      fontWeight: 700,
                      textDecoration: "none",
                    }}
                  >
                    Abrir App {active.label} →
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2: REFORMA 2027 & CNPJ TÉCNICO — IN PLAIN PORTUGUESE */}
      <section
        id="nota-fiscal"
        className="fs-section"
        style={{ backgroundColor: "#FFFFFF", borderBottom: "1px solid #E5E7EB" }}
      >
        <div className="fs-container">
          <div style={{ maxWidth: "740px", marginBottom: "40px" }}>
            <h2
              className="fs-display"
              style={{
                margin: "0 0 12px",
                fontSize: "clamp(26px, 3.6vw, 38px)",
                fontWeight: 800,
                lineHeight: 1.15,
              }}
            >
              A nova regra da nota fiscal chegou. Você não precisa sofrer para ficar em dia.
            </h2>
            <p style={{ margin: 0, fontSize: "16px", color: "#4B5563", lineHeight: 1.65 }}>
              Com a Reforma Tributária de 2027, <strong>trabalhadores informais (como diaristas e autônomos)</strong>,{" "}
              <strong>MEIs</strong> e <strong>profissionais liberais</strong> passam a lidar com{" "}
              <strong>CNPJ Técnico</strong> e <strong>NFS-e Padrão Nacional</strong>. A FlowSyncApps transforma essa burocracia em 3 passos simples no celular — sem precisar de computador nem sistema complicado.
            </p>
          </div>

          <div className="fs-pillars-grid">
            <div
              style={{
                backgroundColor: "#FAFBFD",
                border: "1px solid #E4E8F0",
                borderRadius: "16px",
                padding: "24px",
                display: "flex",
                flexDirection: "column",
                gap: "10px",
              }}
            >
              <div
                style={{
                  width: "36px",
                  height: "36px",
                  borderRadius: "10px",
                  backgroundColor: "#EBF0FF",
                  color: "#3157D5",
                  fontWeight: 800,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                1
              </div>
              <h3 style={{ margin: 0, fontSize: "18px", fontWeight: 700 }}>
                Configure tudo sozinho em 5 minutos
              </h3>
              <p style={{ margin: 0, fontSize: "14px", color: "#4B5563", lineHeight: 1.6 }}>
                Cadastre seu nome, serviços, preços e informe se você é <strong>autônomo (CNPJ Técnico)</strong>,{" "}
                <strong>MEI</strong>, <strong>Simples</strong> ou <strong>Saúde (com redução de 60%)</strong>. Travou em algum passo? Chame nosso suporte humano.
              </p>
            </div>

            <div
              style={{
                backgroundColor: "#FAFBFD",
                border: "1px solid #E4E8F0",
                borderRadius: "16px",
                padding: "24px",
                display: "flex",
                flexDirection: "column",
                gap: "10px",
              }}
            >
              <div
                style={{
                  width: "36px",
                  height: "36px",
                  borderRadius: "10px",
                  backgroundColor: "#E6F7F6",
                  color: "#15A6A0",
                  fontWeight: 800,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                2
              </div>
              <h3 style={{ margin: 0, fontSize: "18px", fontWeight: 700 }}>
                Seja encontrado e feche horários 24h
              </h3>
              <p style={{ margin: 0, fontSize: "14px", color: "#4B5563", lineHeight: 1.6 }}>
                Seu trabalho ganha página própria e <strong>App PWA</strong> instalável, já estruturado para o{" "}
                <strong>Meta Muse</strong> e o Google. O cliente escolhe o dia, o horário e confirma sem você parar o atendimento.
              </p>
            </div>

            <div
              style={{
                backgroundColor: "#FAFBFD",
                border: "1px solid #E4E8F0",
                borderRadius: "16px",
                padding: "24px",
                display: "flex",
                flexDirection: "column",
                gap: "10px",
              }}
            >
              <div
                style={{
                  width: "36px",
                  height: "36px",
                  borderRadius: "10px",
                  backgroundColor: "#FEF5E6",
                  color: "#B45309",
                  fontWeight: 800,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                3
              </div>
              <h3 style={{ margin: 0, fontSize: "18px", fontWeight: 700 }}>
                Terminou o serviço? Emita a NFS-e em 1 clique
              </h3>
              <p style={{ margin: 0, fontSize: "14px", color: "#4B5563", lineHeight: 1.6 }}>
                Direto no agendamento concluído, toque em <strong>&ldquo;Emitir NFS-e&rdquo;</strong>. O app preenche código NBS, dados do cliente e regras de IBS/CBS automaticamente, sem risco de nota duplicada.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 3: BEFORE VS AFTER */}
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
              Quem se profissionaliza agora sai na frente — e cobra o que merece.
            </h2>
            <p style={{ margin: 0, fontSize: "16px", color: "#4B5563", lineHeight: 1.65 }}>
              Clientes confiam e pagam mais por profissionais organizados, fáceis de agendar e que emitem nota fiscal na hora.
            </p>
          </div>

          <div className="fs-contrast-grid">
            <div
              style={{
                backgroundColor: "#FFFFFF",
                border: "1px solid #E5E7EB",
                borderRadius: "16px",
                padding: "28px",
              }}
            >
              <h3 style={{ margin: "0 0 14px", fontSize: "19px", fontWeight: 700, color: "#991B1B" }}>
                Trabalhando no improviso hoje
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
                <li>Invisível quando o cliente pede indicação para o Meta Muse ou Google.</li>
                <li>Perde clientes porque não consegue responder WhatsApp enquanto trabalha.</li>
                <li>Furos de última hora sem lembrete e sem sinal via Pix.</li>
                <li>Medo e dor de cabeça toda vez que o cliente pede nota fiscal ou com as novas regras do CNPJ Técnico.</li>
              </ul>
            </div>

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
                Trabalhando com a FlowSyncApps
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
                <li>Seu app próprio no celular do cliente — sem mostrar concorrentes ao lado.</li>
                <li>Pronto para ser encontrado e agendado pelo Meta Muse 24 horas por dia.</li>
                <li>Lembretes automáticos no WhatsApp + sinal Pix acabando com os furos.</li>
                <li>Emissão da NFS-e Padrão Nacional (MEI, Simples ou CNPJ Técnico) em 1 clique — e suporte humano se precisar!</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 4: VERTICALS SHOWCASE */}
      <section
        id="segmentos"
        className="fs-section"
        style={{ backgroundColor: "#FFFFFF", borderTop: "1px solid #E5E7EB", borderBottom: "1px solid #E5E7EB" }}
      >
        <div className="fs-container">
          <div style={{ maxWidth: "680px", marginBottom: "36px" }}>
            <h2
              className="fs-display"
              style={{
                margin: "0 0 10px",
                fontSize: "clamp(26px, 3.6vw, 36px)",
                fontWeight: 800,
              }}
            >
              Para trabalhadores autônomos, negócios locais e profissionais liberais.
            </h2>
            <p style={{ margin: 0, fontSize: "16px", color: "#4B5563", lineHeight: 1.6 }}>
              Teste agora uma demonstração real clicando no segmento que mais combina com o seu trabalho:
            </p>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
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
                    <strong>{v.serviceName}</strong> • {v.fiscalTag}.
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
                  <span>{v.price}</span>
                  <Link
                    href={v.demoHref}
                    style={{ color: "#3157D5", textDecoration: "none", fontWeight: 700 }}
                  >
                    Testar Demo →
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 5: DAILY ROI PILLARS */}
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
              Um único furo evitado ou 1 cliente novo do Muse já paga o mês inteiro.
            </h2>
          </div>

          <div className="fs-pillars-grid">
            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              <div
                style={{
                  width: "42px",
                  height: "42px",
                  borderRadius: "12px",
                  backgroundColor: "#EBF0FF",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <IconSmartphone size={20} color="#3157D5" />
              </div>
              <h3 style={{ margin: 0, fontSize: "19px", fontWeight: 700 }}>
                Seu App no celular do cliente — sem concorrentes
              </h3>
              <p style={{ margin: 0, fontSize: "15px", color: "#4B5563", lineHeight: 1.6 }}>
                Diferente de aplicativos que mostram outros profissionais do lado do seu nome, o PWA da FlowSyncApps coloca <strong>só o seu trabalho</strong> na tela inicial do cliente.
              </p>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              <div
                style={{
                  width: "42px",
                  height: "42px",
                  borderRadius: "12px",
                  backgroundColor: "#E6F7F6",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <IconCalendar size={20} color="#15A6A0" />
              </div>
              <h3 style={{ margin: 0, fontSize: "19px", fontWeight: 700 }}>
                Autonomia total + Suporte humano quando precisar
              </h3>
              <p style={{ margin: 0, fontSize: "15px", color: "#4B5563", lineHeight: 1.6 }}>
                Tudo foi desenhado para você mexer sozinho no celular: abrir/fechar horários, mudar preços e emitir notas. E se tiver qualquer dúvida, nosso suporte te ajuda na hora.
              </p>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              <div
                style={{
                  width: "42px",
                  height: "42px",
                  borderRadius: "12px",
                  backgroundColor: "#FEF5E6",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <IconGlobe size={20} color="#B45309" />
              </div>
              <h3 style={{ margin: 0, fontSize: "19px", fontWeight: 700 }}>
                Pronto para o Muse e para a Reforma Tributária
              </h3>
              <p style={{ margin: 0, fontSize: "15px", color: "#4B5563", lineHeight: 1.6 }}>
                Visibilidade pronta para o <strong>Meta Muse</strong> + emissão em 1 clique da <strong>NFS-e Padrão Nacional</strong> (CNPJ Técnico, MEI, Simples, NBS e redução de 60% na Saúde).
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 6: ACCESSIBLE VOLUME PRICING */}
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
              Preço justo para quem trabalha por conta própria.
            </h2>
            <p style={{ margin: 0, fontSize: "16px", color: "#4B5563", lineHeight: 1.6 }}>
              Teste <strong>14 dias grátis</strong>, com <strong>zero taxa de implantação</strong> e sem fidelidade. Configure sozinho agora — e acione nosso suporte se precisar de uma mão!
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

          {/* Optional Assisted Support Banner */}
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
                Quer ajuda para deixar tudo configurado sem perder tempo?
              </strong>
              <p style={{ margin: "4px 0 0", fontSize: "14px", color: "#4B5563" }}>
                Você pode montar tudo sozinho grátis nos 14 dias — ou contratar nossa <strong>Configuração Assistida (R$ 199 único opcional)</strong>: cadastramos seus serviços, configuramos seu domínio próprio e orientamos seu perfil fiscal e Google Meu Negócio.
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
              Começar Agora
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
            Trabalhe com liberdade, seja visto pelo Muse e fique em dia com a nota fiscal.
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
            Crie sua conta em 2 minutos, teste 14 dias grátis e conte com o nosso suporte humano sempre que precisar.
          </p>
          <div style={{ display: "flex", gap: "12px", flexWrap: "wrap", justifyContent: "center", paddingTop: "8px" }}>
            <Link href="/admin" className="fs-hero-cta fs-hero-cta-primary">
              Criar Minha Conta Grátis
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
              <strong style={{ color: "#FFFFFF" }}>FlowSyncApps</strong> — Seu trabalho conectado ao futuro.
            </span>
          </div>
          <div style={{ display: "flex", gap: "18px" }}>
            <Link href="/demo/diarista" style={{ color: "#94A3B8", textDecoration: "none" }}>
              Demo Diarista
            </Link>
            <Link href="/demo" style={{ color: "#94A3B8", textDecoration: "none" }}>
              Demo Barbearia
            </Link>
            <Link href="/demo/petshop" style={{ color: "#94A3B8", textDecoration: "none" }}>
              Demo Pet Shop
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
