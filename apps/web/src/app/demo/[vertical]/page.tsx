import { notFound } from "next/navigation";
import { headers } from "next/headers";
import type {
  Professional,
  ServiceItem,
  StorefrontThemePreset,
} from "@flowsync/shared-types";
import {
  BookingAppShell,
  type ServiceAttendanceMode,
} from "@/components/storefront/BookingAppShell";

interface VerticalDemoConfig {
  slug: string;
  displayName: string;
  shortName: string;
  description: string;
  address: string;
  openingHours: string[];
  brandPrimary: string;
  themePreset: StorefrontThemePreset;
  category: string;
  professionalCredential?: string;
  serviceModes?: ServiceAttendanceMode[];
  services: ServiceItem[];
  professionals: Professional[];
}

const DEMO_VERTICALS: Record<string, VerticalDemoConfig> = {
  cabeleireiro: {
    slug: "barberflow-demo",
    displayName: "Salão Adelaide Studio",
    shortName: "Adelaide Studio",
    description:
      "Cortes femininos, escova, coloração e tratamentos capilares com agendamento instantâneo pelo app PWA ou pelo Meta Muse.",
    address: "Av. Beira Mar, 2140 — Fortaleza, CE",
    openingHours: ["Tu-Sa 09:00-19:00"],
    brandPrimary: "#9E7735",
    themePreset: "classic_light",
    category: "HairSalon",
    services: [
      {
        id: "550e8400-e29b-41d4-a716-446655440010",
        organization_id: "11111111-1111-4111-8111-111111111111",
        name: "Corte Feminino + Escova",
        category: "Corte",
        description: "Visagismo personalizado, lavagem nutritiva e escova modelada.",
        duration_minutes: 60,
        price_cents: 11000,
        currency: "BRL",
        requires_deposit: false,
        deposit_cents: null,
        active: true,
        created_at: "2026-12-04T00:00:00.000Z",
      },
      {
        id: "550e8400-e29b-41d4-a716-446655440011",
        organization_id: "11111111-1111-4111-8111-111111111111",
        name: "Mechas & Iluminação",
        category: "Coloração",
        description: "Técnica iluminada com proteção de fios e finalização.",
        duration_minutes: 150,
        price_cents: 32000,
        currency: "BRL",
        requires_deposit: true,
        deposit_cents: 8000,
        active: true,
        created_at: "2026-12-04T00:00:00.000Z",
      },
      {
        id: "550e8400-e29b-41d4-a716-446655440014",
        organization_id: "11111111-1111-4111-8111-111111111111",
        name: "Hidratação Profunda + Escova",
        category: "Tratamento",
        description: "Reposição de massa e brilho intenso para cabelos secos.",
        duration_minutes: 50,
        price_cents: 9500,
        currency: "BRL",
        requires_deposit: false,
        deposit_cents: null,
        active: true,
        created_at: "2026-12-04T00:00:00.000Z",
      },
    ],
    professionals: [
      {
        id: "660e8400-e29b-41d4-a716-446655440003",
        organization_id: "11111111-1111-4111-8111-111111111111",
        name: "Adelaide Nogueira",
        specialty: "Hair Stylist • Cortes & Mechas",
        avatar_color: "#9E7735",
        work_start_hour: 9,
        work_end_hour: 19,
        active: true,
        created_at: "2026-12-04T00:00:00.000Z",
      },
      {
        id: "660e8400-e29b-41d4-a716-446655440001",
        organization_id: "11111111-1111-4111-8111-111111111111",
        name: "Bianca Ferreira",
        specialty: "Especialista em Terapia Capilar",
        avatar_color: "#15A6A0",
        work_start_hour: 9,
        work_end_hour: 18,
        active: true,
        created_at: "2026-12-04T00:00:00.000Z",
      },
    ],
  },
  manicure: {
    slug: "barberflow-demo",
    displayName: "Atelier Bela Unha",
    shortName: "Bela Unha",
    description:
      "Manicure, esmaltação em gel, fibra de vidro e spa dos pés com agendamento online pelo app PWA ou pelo Meta Muse.",
    address: "Rua Barbosa de Freitas, 910 — Fortaleza, CE",
    openingHours: ["Tu-Sa 09:00-19:00"],
    brandPrimary: "#D95D89",
    themePreset: "classic_light",
    category: "NailSalon",
    services: [
      {
        id: "550e8400-e29b-41d4-a716-446655440010",
        organization_id: "11111111-1111-4111-8111-111111111111",
        name: "Manicure + Esmaltação em Gel",
        category: "Mãos",
        description: "Cutilagem delicada e esmaltação em gel com brilho duradouro.",
        duration_minutes: 60,
        price_cents: 7500,
        currency: "BRL",
        requires_deposit: false,
        deposit_cents: null,
        active: true,
        created_at: "2026-12-04T00:00:00.000Z",
      },
      {
        id: "550e8400-e29b-41d4-a716-446655440011",
        organization_id: "11111111-1111-4111-8111-111111111111",
        name: "Alongamento em Fibra de Vidro",
        category: "Alongamento",
        description: "Acabamento natural, resistência superior e formato personalizado.",
        duration_minutes: 120,
        price_cents: 18000,
        currency: "BRL",
        requires_deposit: true,
        deposit_cents: 4500,
        active: true,
        created_at: "2026-12-04T00:00:00.000Z",
      },
      {
        id: "550e8400-e29b-41d4-a716-446655440012",
        organization_id: "11111111-1111-4111-8111-111111111111",
        name: "Combo Mão + Pedicure Spa",
        category: "Combo",
        description: "Esfoliação relaxante, hidratação e esmaltação completa.",
        duration_minutes: 80,
        price_cents: 9800,
        currency: "BRL",
        requires_deposit: false,
        deposit_cents: null,
        active: true,
        created_at: "2026-12-04T00:00:00.000Z",
      },
    ],
    professionals: [
      {
        id: "660e8400-e29b-41d4-a716-446655440003",
        organization_id: "11111111-1111-4111-8111-111111111111",
        name: "Camila Duarte",
        specialty: "Nail Designer • Fibra & Gel",
        avatar_color: "#D95D89",
        work_start_hour: 9,
        work_end_hour: 19,
        active: true,
        created_at: "2026-12-04T00:00:00.000Z",
      },
      {
        id: "660e8400-e29b-41d4-a716-446655440002",
        organization_id: "11111111-1111-4111-8111-111111111111",
        name: "Letícia Moraes",
        specialty: "Spa dos Pés & Nail Art",
        avatar_color: "#8B5CF6",
        work_start_hour: 9,
        work_end_hour: 18,
        active: true,
        created_at: "2026-12-04T00:00:00.000Z",
      },
    ],
  },
  estetica: {
    slug: "barberflow-demo",
    displayName: "Clínica Pele Viva",
    shortName: "Pele Viva",
    description:
      "Limpeza de pele profunda, drenagem linfática e protocolos faciais com agendamento rápido pelo app PWA ou Meta Muse.",
    address: "Av. Dom Luís, 650 — Fortaleza, CE",
    openingHours: ["Mo-Fr 08:00-19:00", "Sa 08:00-14:00"],
    brandPrimary: "#3157D5",
    themePreset: "modern_blue",
    category: "BeautySalon",
    services: [
      {
        id: "550e8400-e29b-41d4-a716-446655440010",
        organization_id: "11111111-1111-4111-8111-111111111111",
        name: "Limpeza de Pele Profunda",
        category: "Facial",
        description: "Extração suave, peeling de diamante e máscara calmante LED.",
        duration_minutes: 60,
        price_cents: 16000,
        currency: "BRL",
        requires_deposit: false,
        deposit_cents: null,
        active: true,
        created_at: "2026-12-04T00:00:00.000Z",
      },
      {
        id: "550e8400-e29b-41d4-a716-446655440011",
        organization_id: "11111111-1111-4111-8111-111111111111",
        name: "Drenagem Linfática Facial + Corporal",
        category: "Corporal",
        description: "Protocolo redutor de retenção e bem-estar imediato.",
        duration_minutes: 60,
        price_cents: 14500,
        currency: "BRL",
        requires_deposit: false,
        deposit_cents: null,
        active: true,
        created_at: "2026-12-04T00:00:00.000Z",
      },
    ],
    professionals: [
      {
        id: "660e8400-e29b-41d4-a716-446655440003",
        organization_id: "11111111-1111-4111-8111-111111111111",
        name: "Dra. Larissa Lima",
        specialty: "Esteticista & Biomedicina Estética",
        avatar_color: "#3157D5",
        work_start_hour: 8,
        work_end_hour: 19,
        active: true,
        created_at: "2026-12-04T00:00:00.000Z",
      },
    ],
  },
  psicologo: {
    slug: "barberflow-demo",
    displayName: "Dra. Marina Costa • Psicologia",
    shortName: "Dra. Marina",
    description:
      "Psicoterapia cognitivo-comportamental para adultos e adolescentes, com sessões online por vídeo ou presenciais em consultório.",
    address: "Av. Santos Dumont, 2828 — Sala 604 • Fortaleza, CE (e Online)",
    openingHours: ["Mo-Fr 08:00-20:00", "Sa 08:00-13:00"],
    brandPrimary: "#2B6CB0",
    themePreset: "modern_blue",
    category: "MedicalClinic",
    professionalCredential: "CRP 11/14820",
    serviceModes: ["online", "presencial"],
    services: [
      {
        id: "550e8400-e29b-41d4-a716-446655440010",
        organization_id: "11111111-1111-4111-8111-111111111111",
        name: "Sessão Individual (TCC)",
        category: "Psicoterapia",
        description:
          "Atendimento clínico individual de 50 minutos, online por vídeo ou presencial.",
        duration_minutes: 50,
        price_cents: 18000,
        currency: "BRL",
        requires_deposit: false,
        deposit_cents: null,
        active: true,
        created_at: "2026-12-04T00:00:00.000Z",
      },
      {
        id: "550e8400-e29b-41d4-a716-446655440011",
        organization_id: "11111111-1111-4111-8111-111111111111",
        name: "Primeira Avaliação & Acolhimento",
        category: "Avaliação",
        description:
          "Sessão inicial para definição de objetivos terapêuticos e plano de acompanhamento.",
        duration_minutes: 60,
        price_cents: 20000,
        currency: "BRL",
        requires_deposit: true,
        deposit_cents: 5000,
        active: true,
        created_at: "2026-12-04T00:00:00.000Z",
      },
      {
        id: "550e8400-e29b-41d4-a716-446655440012",
        organization_id: "11111111-1111-4111-8111-111111111111",
        name: "Terapia de Casal",
        category: "Casal",
        description:
          "Sessão conjunta focada em comunicação saudável e resolução de conflitos.",
        duration_minutes: 75,
        price_cents: 26000,
        currency: "BRL",
        requires_deposit: false,
        deposit_cents: null,
        active: true,
        created_at: "2026-12-04T00:00:00.000Z",
      },
    ],
    professionals: [
      {
        id: "660e8400-e29b-41d4-a716-446655440003",
        organization_id: "11111111-1111-4111-8111-111111111111",
        name: "Dra. Marina Costa",
        specialty: "Psicóloga Clínica • CRP 11/14820",
        avatar_color: "#2B6CB0",
        work_start_hour: 8,
        work_end_hour: 20,
        active: true,
        created_at: "2026-12-04T00:00:00.000Z",
      },
    ],
  },
  advogado: {
    slug: "barberflow-demo",
    displayName: "Dr. Eduardo Vasconcelos • Advocacia",
    shortName: "Vasconcelos Adv",
    description:
      "Consultoria jurídica especializada em Direito Trabalhista, Empresarial e Contratos — atendimento no escritório ou por videoconferência.",
    address: "Av. Washington Soares, 3663 — Torre II • Fortaleza, CE",
    openingHours: ["Mo-Fr 08:30-18:30"],
    brandPrimary: "#C99746",
    themePreset: "dark_luxury",
    category: "LegalService",
    professionalCredential: "OAB/CE 28.410",
    serviceModes: ["presencial", "online"],
    services: [
      {
        id: "550e8400-e29b-41d4-a716-446655440010",
        organization_id: "11111111-1111-4111-8111-111111111111",
        name: "Consulta Jurídica Inicial",
        category: "Consultoria",
        description:
          "Análise detalhada do caso com orientação estratégica e plano de ação.",
        duration_minutes: 50,
        price_cents: 25000,
        currency: "BRL",
        requires_deposit: true,
        deposit_cents: 8000,
        active: true,
        created_at: "2026-12-04T00:00:00.000Z",
      },
      {
        id: "550e8400-e29b-41d4-a716-446655440011",
        organization_id: "11111111-1111-4111-8111-111111111111",
        name: "Revisão de Contrato Empresarial",
        category: "Empresarial",
        description:
          "Sessão de parecer sobre cláusulas de risco, prazos e garantias contratuais.",
        duration_minutes: 60,
        price_cents: 35000,
        currency: "BRL",
        requires_deposit: false,
        deposit_cents: null,
        active: true,
        created_at: "2026-12-04T00:00:00.000Z",
      },
      {
        id: "550e8400-e29b-41d4-a716-446655440012",
        organization_id: "11111111-1111-4111-8111-111111111111",
        name: "Orientação Trabalhista & Rescisão",
        category: "Trabalhista",
        description:
          "Conferência de direitos, cálculos rescisórios e prevenção de passivos.",
        duration_minutes: 45,
        price_cents: 22000,
        currency: "BRL",
        requires_deposit: false,
        deposit_cents: null,
        active: true,
        created_at: "2026-12-04T00:00:00.000Z",
      },
    ],
    professionals: [
      {
        id: "660e8400-e29b-41d4-a716-446655440001",
        organization_id: "11111111-1111-4111-8111-111111111111",
        name: "Dr. Eduardo Vasconcelos",
        specialty: "Advogado • OAB/CE 28.410",
        avatar_color: "#C99746",
        work_start_hour: 8,
        work_end_hour: 18,
        active: true,
        created_at: "2026-12-04T00:00:00.000Z",
      },
    ],
  },
  diarista: {
    slug: "barberflow-demo",
    displayName: "Maria Lima • Diarista & Organização",
    shortName: "Maria Lima",
    description:
      "Limpeza residencial, faxina pesada e organização de ambientes com agendamento rápido pelo celular e emissão de Nota Fiscal (NFS-e / CNPJ Técnico).",
    address: "Atendimento em Domicílio • Fortaleza, CE",
    openingHours: ["Mo-Sa 08:00-18:00"],
    brandPrimary: "#15A6A0",
    themePreset: "classic_light",
    category: "ProfessionalService",
    professionalCredential: "NFS-e • CNPJ Técnico",
    serviceModes: ["domicilio"],
    services: [
      {
        id: "550e8400-e29b-41d4-a716-446655440010",
        organization_id: "11111111-1111-4111-8111-111111111111",
        name: "Diária Padrão (Apartamento até 2 quartos)",
        category: "Limpeza",
        description:
          "Limpeza completa de quartos, sala, cozinha, banheiros e área de serviço com emissão de NFS-e.",
        duration_minutes: 240,
        price_cents: 18000,
        currency: "BRL",
        requires_deposit: false,
        deposit_cents: null,
        active: true,
        created_at: "2026-12-04T00:00:00.000Z",
      },
      {
        id: "550e8400-e29b-41d4-a716-446655440011",
        organization_id: "11111111-1111-4111-8111-111111111111",
        name: "Faxina Pesada / Pós-Mudança",
        category: "Pesada",
        description:
          "Limpeza detalhada de armários, vidros, rejuntes e preparo para mudança.",
        duration_minutes: 360,
        price_cents: 26000,
        currency: "BRL",
        requires_deposit: true,
        deposit_cents: 6000,
        active: true,
        created_at: "2026-12-04T00:00:00.000Z",
      },
      {
        id: "550e8400-e29b-41d4-a716-446655440012",
        organization_id: "11111111-1111-4111-8111-111111111111",
        name: "Passadoria & Organização de Guarda-Roupas",
        category: "Organização",
        description:
          "Meio período focado em organização de closets, roupas e despensa.",
        duration_minutes: 180,
        price_cents: 14000,
        currency: "BRL",
        requires_deposit: false,
        deposit_cents: null,
        active: true,
        created_at: "2026-12-04T00:00:00.000Z",
      },
    ],
    professionals: [
      {
        id: "660e8400-e29b-41d4-a716-446655440003",
        organization_id: "11111111-1111-4111-8111-111111111111",
        name: "Maria Lima",
        specialty: "Diarista Profissional • Emite NFS-e",
        avatar_color: "#15A6A0",
        work_start_hour: 8,
        work_end_hour: 18,
        active: true,
        created_at: "2026-12-04T00:00:00.000Z",
      },
    ],
  },
};

export default async function VerticalDemoPage({
  params,
}: {
  params: Promise<{ vertical: string }>;
}) {
  const { vertical } = await params;
  const config = DEMO_VERTICALS[vertical.toLowerCase()];
  if (!config) {
    notFound();
  }

  const headerStore = await headers();
  const host = headerStore.get("host") ?? "localhost:3010";
  const proto = headerStore.get("x-forwarded-proto") ?? "http";
  const origin = `${proto}://${host}`;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": config.category,
    name: config.displayName,
    description: config.description,
    url: `${origin}/demo/${vertical}`,
    openingHours: config.openingHours,
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <BookingAppShell
        slug={config.slug}
        displayName={config.displayName}
        shortName={config.shortName}
        description={config.description}
        address={config.address}
        openingHours={config.openingHours}
        brandPrimary={config.brandPrimary}
        themePreset={config.themePreset}
        businessCategory={config.category}
        professionalCredential={config.professionalCredential}
        serviceModes={config.serviceModes}
        pwaEnabled={true}
        initialServices={config.services}
        initialProfessionals={config.professionals}
      />
    </>
  );
}
