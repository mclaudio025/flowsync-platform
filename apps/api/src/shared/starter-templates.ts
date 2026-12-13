import type { ServiceMode, StorefrontThemePreset } from "@flowsync/shared-types";

export interface StarterServiceBlueprint {
  name: string;
  category: string;
  description: string;
  duration_minutes: number;
  price_cents: number;
}

export interface StarterTemplateBlueprint {
  key: string;
  business_category: string;
  service_mode: ServiceMode;
  specialty: string;
  brand_primary: string;
  brand_secondary: string;
  theme_preset: StorefrontThemePreset;
  description_suffix: string;
  services: StarterServiceBlueprint[];
}

const TEMPLATES: Record<string, StarterTemplateBlueprint> = {
  diarista: {
    key: "diarista",
    business_category: "ProfessionalService",
    service_mode: "both",
    specialty: "Diarista & Organização Residencial",
    brand_primary: "#15A6A0",
    brand_secondary: "#3157D5",
    theme_preset: "classic_light",
    description_suffix:
      "Limpeza residencial, faxina completa e organização com agendamento rápido pelo celular e atendimento por bairro.",
    services: [
      {
        name: "Diária Padrão (4h)",
        category: "Limpeza",
        description: "Limpeza geral de manutenção para apartamentos e casas.",
        duration_minutes: 240,
        price_cents: 15000,
      },
      {
        name: "Faxina Completa (8h)",
        category: "Limpeza Pesada",
        description: "Limpeza detalhada de cozinha, banheiros, vidros e cômodos.",
        duration_minutes: 480,
        price_cents: 24000,
      },
      {
        name: "Passadoria & Organização",
        category: "Organização",
        description: "Roupas passadas e guarda-roupas organizados no capricho.",
        duration_minutes: 180,
        price_cents: 11000,
      },
    ],
  },
  eletricista: {
    key: "eletricista",
    business_category: "ProfessionalService",
    service_mode: "both",
    specialty: "Eletricista & Manutenção Residencial",
    brand_primary: "#3157D5",
    brand_secondary: "#15A6A0",
    theme_preset: "modern_blue",
    description_suffix:
      "Instalações elétricas, manutenção preventiva e reparos rápidos com orçamento no WhatsApp e agendamento de visita.",
    services: [
      {
        name: "Visita Técnica & Orçamento",
        category: "Diagnóstico",
        description: "Avaliação elétrica no local com diagnóstico e orçamento.",
        duration_minutes: 60,
        price_cents: 8000,
      },
      {
        name: "Troca de Chuveiro ou Tomadas",
        category: "Reparo",
        description: "Instalação segura com revisão de fiação e disjuntor.",
        duration_minutes: 60,
        price_cents: 12000,
      },
      {
        name: "Instalação de Ventilador / Luminárias",
        category: "Instalação",
        description: "Montagem e ligação elétrica completa com teste de carga.",
        duration_minutes: 90,
        price_cents: 18000,
      },
    ],
  },
  barbearia: {
    key: "barbearia",
    business_category: "HairSalon",
    service_mode: "booking",
    specialty: "Barbeiro Especialista",
    brand_primary: "#C99746",
    brand_secondary: "#15A6A0",
    theme_preset: "dark_luxury",
    description_suffix:
      "Cortes masculinos, degradê navalhado e barba terapia com agendamento instantâneo pelo celular ou Meta Muse.",
    services: [
      {
        name: "Corte Masculino",
        category: "Corte",
        description: "Corte na tesoura ou máquina com acabamento na navalha.",
        duration_minutes: 40,
        price_cents: 4500,
      },
      {
        name: "Barba Terapia",
        category: "Barba",
        description: "Alinhamento preciso com toalha quente e óleo hidratante.",
        duration_minutes: 30,
        price_cents: 3500,
      },
      {
        name: "Combo Corte + Barba",
        category: "Combo",
        description: "Serviço completo de corte + barba com finalização.",
        duration_minutes: 60,
        price_cents: 7500,
      },
    ],
  },
  salao: {
    key: "salao",
    business_category: "HairSalon",
    service_mode: "booking",
    specialty: "Cabeleireira & Hair Stylist",
    brand_primary: "#9E7735",
    brand_secondary: "#15A6A0",
    theme_preset: "classic_light",
    description_suffix:
      "Cortes femininos, escova, hidratação e coloração com agendamento online 24h pelo celular ou Meta Muse.",
    services: [
      {
        name: "Corte Feminino + Escova",
        category: "Corte",
        description: "Lavagem nutritiva, corte personalizado e escova modelada.",
        duration_minutes: 60,
        price_cents: 11000,
      },
      {
        name: "Escova Modelada",
        category: "Finalização",
        description: "Escova lisa ou modelada com proteção térmica.",
        duration_minutes: 45,
        price_cents: 7000,
      },
      {
        name: "Hidratação Profunda",
        category: "Tratamento",
        description: "Tratamento capilar restaurador com brilho intenso.",
        duration_minutes: 50,
        price_cents: 9500,
      },
    ],
  },
  manicure: {
    key: "manicure",
    business_category: "BeautySalon",
    service_mode: "booking",
    specialty: "Manicure & Nail Designer",
    brand_primary: "#B54C78",
    brand_secondary: "#15A6A0",
    theme_preset: "classic_light",
    description_suffix:
      "Manicure, pedicure, esmaltação em gel e alongamento com agendamento direto pelo app.",
    services: [
      {
        name: "Mão e Pé Completo",
        category: "Tradicional",
        description: "Cutilagem, esmaltação e hidratação completa.",
        duration_minutes: 60,
        price_cents: 6500,
      },
      {
        name: "Esmaltação em Gel",
        category: "Gel",
        description: "Alta durabilidade e brilho impecável com cabine LED.",
        duration_minutes: 60,
        price_cents: 8500,
      },
      {
        name: "Alongamento em Fibra",
        category: "Alongamento",
        description: "Alongamento natural resistente com acabamento fino.",
        duration_minutes: 120,
        price_cents: 16000,
      },
    ],
  },
  petshop: {
    key: "petshop",
    business_category: "PetStore",
    service_mode: "booking",
    specialty: "Banho, Tosa & Bem-Estar Pet",
    brand_primary: "#15A6A0",
    brand_secondary: "#E07A38",
    theme_preset: "classic_light",
    description_suffix:
      "Banho, tosa higiênica e tosa na tesoura com cuidado carinhoso e agendamento instantâneo.",
    services: [
      {
        name: "Banho Porte Pequeno",
        category: "Banho",
        description: "Banho com shampoo neutro, secagem, corte de unhas e limpeza de ouvidos.",
        duration_minutes: 50,
        price_cents: 5500,
      },
      {
        name: "Banho + Tosa Higiênica",
        category: "Banho e Tosa",
        description: "Banho completo + tosa higiênica nas patas e região íntima.",
        duration_minutes: 75,
        price_cents: 8500,
      },
      {
        name: "Tosa Completa na Tesoura",
        category: "Tosa",
        description: "Banho hidratante e modelagem personalizada na tesoura.",
        duration_minutes: 90,
        price_cents: 12000,
      },
    ],
  },
  psicologo: {
    key: "psicologo",
    business_category: "MedicalBusiness",
    service_mode: "booking",
    specialty: "Psicologia Clínica • Presencial e Online",
    brand_primary: "#2B6CB0",
    brand_secondary: "#15A6A0",
    theme_preset: "classic_light",
    description_suffix:
      "Atendimento psicológico presencial e online com agendamento sigiloso pelo celular.",
    services: [
      {
        name: "Sessão de Psicoterapia (50 min)",
        category: "Consulta",
        description: "Atendimento individual presencial ou por videochamada.",
        duration_minutes: 50,
        price_cents: 18000,
      },
      {
        name: "Primeira Consulta de Avaliação",
        category: "Avaliação",
        description: "Acolhimento inicial e definição do plano terapêutico.",
        duration_minutes: 50,
        price_cents: 16000,
      },
      {
        name: "Terapia de Casal",
        category: "Casal",
        description: "Sessão conjunta focada em comunicação e vínculo.",
        duration_minutes: 60,
        price_cents: 24000,
      },
    ],
  },
  advogado: {
    key: "advogado",
    business_category: "LegalService",
    service_mode: "booking",
    specialty: "Advocacia & Consultoria Jurídica",
    brand_primary: "#1E3A5F",
    brand_secondary: "#C99746",
    theme_preset: "classic_light",
    description_suffix:
      "Consultas jurídicas presenciais e online com agendamento rápido pelo celular.",
    services: [
      {
        name: "Consulta Jurídica Inicial",
        category: "Consultoria",
        description: "Análise do caso e orientação estratégica completa.",
        duration_minutes: 60,
        price_cents: 25000,
      },
      {
        name: "Análise de Contrato",
        category: "Contratos",
        description: "Revisão de cláusulas, riscos e recomendações.",
        duration_minutes: 60,
        price_cents: 35000,
      },
      {
        name: "Orientação Preventiva Online",
        category: "Online",
        description: "Atendimento por vídeo para dúvidas pontuais.",
        duration_minutes: 40,
        price_cents: 20000,
      },
    ],
  },
  eletronica: {
    key: "eletronica",
    business_category: "ElectronicsRepair",
    service_mode: "both",
    specialty: "Assistência Técnica & Eletrônica",
    brand_primary: "#0EA5E9",
    brand_secondary: "#15A6A0",
    theme_preset: "dark_luxury",
    description_suffix:
      "Conserto de TVs, celulares, notebooks, placas eletrônicas e eletrodomésticos com diagnóstico rápido e garantia.",
    services: [
      {
        name: "Diagnóstico & Orçamento em Bancada",
        category: "Diagnóstico",
        description: "Avaliação técnica completa do aparelho com orçamento transparente.",
        duration_minutes: 40,
        price_cents: 5000,
      },
      {
        name: "Reparo de TV / Som / Micro-ondas",
        category: "Eletrônica",
        description: "Troca de componentes, fonte ou LEDs com garantia de serviço.",
        duration_minutes: 90,
        price_cents: 18000,
      },
      {
        name: "Manutenção de Celular ou Notebook",
        category: "Informática",
        description: "Troca de tela, bateria, conector de carga e limpeza interna.",
        duration_minutes: 60,
        price_cents: 15000,
      },
    ],
  },
  pedreiro: {
    key: "pedreiro",
    business_category: "HomeAndConstructionBusiness",
    service_mode: "quote",
    specialty: "Pedreiro • Reformas e Construção",
    brand_primary: "#EA580C",
    brand_secondary: "#15A6A0",
    theme_preset: "dark_luxury",
    description_suffix:
      "Reformas residenciais, assentamento de pisos e porcelanato, reboco, muros e pequenos reparos no seu bairro.",
    services: [
      {
        name: "Visita Técnica para Orçamento",
        category: "Orçamento",
        description: "Medição no local e levantamento de material e mão de obra.",
        duration_minutes: 60,
        price_cents: 0,
      },
      {
        name: "Diária de Pedreiro (Pequenos Reparos)",
        category: "Reforma",
        description: "Serviços de alvenaria, reboco, contrapiso e acabamentos.",
        duration_minutes: 480,
        price_cents: 25000,
      },
      {
        name: "Assentamento de Piso / Revestimento",
        category: "Acabamento",
        description: "Instalação nivelada de cerâmica, porcelanato ou azulejo.",
        duration_minutes: 480,
        price_cents: 32000,
      },
    ],
  },
  marceneiro: {
    key: "marceneiro",
    business_category: "HomeAndConstructionBusiness",
    service_mode: "quote",
    specialty: "Marceneiro • Móveis Planejados e Reparos",
    brand_primary: "#B45309",
    brand_secondary: "#15A6A0",
    theme_preset: "dark_luxury",
    description_suffix:
      "Móveis planejados sob medida, montagem, ajuste de portas, gavetas e restauração em madeira e MDF.",
    services: [
      {
        name: "Visita para Medição e Orçamento",
        category: "Planejados",
        description: "Medição no ambiente para projeto de móveis sob medida.",
        duration_minutes: 60,
        price_cents: 0,
      },
      {
        name: "Reparo de Portas, Dobradiças e Corrediças",
        category: "Manutenção",
        description: "Regulagem e troca de ferragens em armários e guarda-roupas.",
        duration_minutes: 90,
        price_cents: 14000,
      },
      {
        name: "Montagem / Adaptação de Móveis",
        category: "Montagem",
        description: "Montagem profissional com nivelamento e acabamento limpo.",
        duration_minutes: 120,
        price_cents: 18000,
      },
    ],
  },
  ar_condicionado: {
    key: "ar_condicionado",
    business_category: "HVACBusiness",
    service_mode: "both",
    specialty: "Técnico em Ar-Condicionado e Refrigeração",
    brand_primary: "#06B6D4",
    brand_secondary: "#3157D5",
    theme_preset: "modern_blue",
    description_suffix:
      "Instalação, higienização completa, carga de gás e manutenção de ar-condicionado split no seu bairro.",
    services: [
      {
        name: "Higienização Completa de Split",
        category: "Limpeza",
        description: "Lavagem de filtros, turbina e bandeja com bactericida.",
        duration_minutes: 60,
        price_cents: 15000,
      },
      {
        name: "Visita Técnica & Diagnóstico",
        category: "Manutenção",
        description: "Verificação de gás, placa, capacitor e vazamentos.",
        duration_minutes: 60,
        price_cents: 8000,
      },
      {
        name: "Instalação de Ar-Condicionado Split",
        category: "Instalação",
        description: "Instalação padrão com vácuo e teste de rendimento.",
        duration_minutes: 180,
        price_cents: 45000,
      },
    ],
  },
  pintor: {
    key: "pintor",
    business_category: "HousePainter",
    service_mode: "quote",
    specialty: "Pintor Residencial e Comercial",
    brand_primary: "#10B981",
    brand_secondary: "#3157D5",
    theme_preset: "classic_light",
    description_suffix:
      "Pintura interna e externa, massa corrida, textura, verniz e acabamento limpo sem sujeira.",
    services: [
      {
        name: "Visita para Orçamento de Pintura",
        category: "Orçamento",
        description: "Avaliação de metragem, parede e lista de tintas.",
        duration_minutes: 45,
        price_cents: 0,
      },
      {
        name: "Pintura de Cômodo (Quarto/Sala)",
        category: "Pintura",
        description: "Proteção de piso/móveis, correção e duas demãos.",
        duration_minutes: 360,
        price_cents: 28000,
      },
      {
        name: "Aplicação de Massa Corrida & Acabamento",
        category: "Acabamento",
        description: "Nivelamento liso de paredes com lixamento técnico.",
        duration_minutes: 480,
        price_cents: 35000,
      },
    ],
  },
  autonomo: {
    key: "autonomo",
    business_category: "ProfessionalService",
    service_mode: "both",
    specialty: "Prestador de Serviços Profissionais",
    brand_primary: "#3157D5",
    brand_secondary: "#15A6A0",
    theme_preset: "modern_blue",
    description_suffix:
      "Atendimento profissional no seu bairro com orçamento rápido no WhatsApp e agendamento pelo celular.",
    services: [
      {
        name: "Visita Técnica / Avaliação",
        category: "Avaliação",
        description: "Visita no local para levantamento e orçamento.",
        duration_minutes: 60,
        price_cents: 8000,
      },
      {
        name: "Atendimento Padrão",
        category: "Serviço",
        description: "Execução do serviço principal agendado.",
        duration_minutes: 60,
        price_cents: 12000,
      },
      {
        name: "Serviço Completo",
        category: "Completo",
        description: "Atendimento estendido com acabamento completo.",
        duration_minutes: 120,
        price_cents: 20000,
      },
    ],
  },
};

export function resolveStarterTemplate(
  templateKey?: string,
  businessCategory?: string,
): StarterTemplateBlueprint {
  const cleanKey = templateKey?.trim().toLowerCase();
  if (cleanKey && TEMPLATES[cleanKey]) {
    return TEMPLATES[cleanKey]!;
  }
  switch (businessCategory) {
    case "PetStore":
      return TEMPLATES.petshop!;
    case "BeautySalon":
      return TEMPLATES.manicure!;
    case "MedicalBusiness":
      return TEMPLATES.psicologo!;
    case "LegalService":
      return TEMPLATES.advogado!;
    case "ProfessionalService":
      return TEMPLATES.autonomo!;
    default:
      return TEMPLATES.barbearia!;
  }
}
