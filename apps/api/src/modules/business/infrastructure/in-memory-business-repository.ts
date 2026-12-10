import crypto from "node:crypto";
import type {
  BookingRecord,
  BookingSource,
  CreateBookingRequest,
  CreateCustomerRequest,
  CreateProfessionalRequest,
  CreateServiceRequest,
  Customer,
  Professional,
  ServiceItem,
  TimeSlot,
  UpdateServiceRequest,
} from "@flowsync/shared-types";
import {
  DEMO_ORG_ID,
  PETSHOP_DEMO_ORG_ID,
} from "../../agent-gateway/store.js";
import { PlatformError } from "../../platform/domain/errors.js";
import type { BusinessRepository } from "../domain/repository.js";

function timeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return (h ?? 0) * 60 + (m ?? 0);
}

function minutesToTime(totalMinutes: number): string {
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

function toIsoDateTime(date: string, hhmm: string): string {
  return `${date}T${hhmm}:00.000Z`;
}

function todayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

const ACTIVE_BOOKING_STATUSES = new Set([
  "pending",
  "awaiting_confirmation",
  "confirmed",
]);

export class InMemoryBusinessRepository implements BusinessRepository {
  private readonly services = new Map<string, ServiceItem>();
  private readonly professionals = new Map<string, Professional>();
  private readonly customers = new Map<string, Customer>();
  private readonly bookings = new Map<string, BookingRecord>();

  constructor(options?: { seedDemo?: boolean }) {
    if (options?.seedDemo !== false) {
      this.seedDemoBusiness();
    }
  }

  private seedDemoBusiness(): void {
    const now = new Date().toISOString();
    const today = todayIsoDate();

    const demoServices: ServiceItem[] = [
      {
        id: "550e8400-e29b-41d4-a716-446655440010",
        organization_id: DEMO_ORG_ID,
        name: "Corte Masculino Clássico",
        category: "Corte",
        description: "Corte na tesoura ou máquina com lavagem e finalização.",
        duration_minutes: 40,
        price_cents: 5000,
        currency: "BRL",
        requires_deposit: false,
        deposit_cents: null,
        active: true,
        created_at: now,
      },
      {
        id: "550e8400-e29b-41d4-a716-446655440011",
        organization_id: DEMO_ORG_ID,
        name: "Corte + Barba Premium",
        category: "Combo",
        description: "Degradê navalhado + barba terapia com toalha quente e óleo.",
        duration_minutes: 60,
        price_cents: 8500,
        currency: "BRL",
        requires_deposit: true,
        deposit_cents: 2500,
        active: true,
        created_at: now,
      },
      {
        id: "550e8400-e29b-41d4-a716-446655440012",
        organization_id: DEMO_ORG_ID,
        name: "Barba Terapia",
        category: "Barba",
        description: "Alinhamento preciso na navalha com vapor de ozônio e balm.",
        duration_minutes: 30,
        price_cents: 4000,
        currency: "BRL",
        requires_deposit: false,
        deposit_cents: null,
        active: true,
        created_at: now,
      },
      {
        id: "550e8400-e29b-41d4-a716-446655440013",
        organization_id: DEMO_ORG_ID,
        name: "Degradê Navalhado",
        category: "Corte",
        description: "Fade preciso com acabamento limpo e pomada modeladora.",
        duration_minutes: 45,
        price_cents: 5500,
        currency: "BRL",
        requires_deposit: false,
        deposit_cents: null,
        active: true,
        created_at: now,
      },
      {
        id: "550e8400-e29b-41d4-a716-446655440014",
        organization_id: DEMO_ORG_ID,
        name: "Hidratação & Visagismo",
        category: "Cuidados",
        description: "Tratamento capilar restaurador com consultoria de estilo.",
        duration_minutes: 50,
        price_cents: 7000,
        currency: "BRL",
        requires_deposit: false,
        deposit_cents: null,
        active: true,
        created_at: now,
      },
    ];
    for (const s of demoServices) this.services.set(s.id, s);

    const demoProfessionals: Professional[] = [
      {
        id: "660e8400-e29b-41d4-a716-446655440001",
        organization_id: DEMO_ORG_ID,
        name: "Rafael Costa",
        specialty: "Master Barber • Corte & Barba",
        avatar_color: "#C99746",
        work_start_hour: 8,
        work_end_hour: 19,
        active: true,
        created_at: now,
      },
      {
        id: "660e8400-e29b-41d4-a716-446655440002",
        organization_id: DEMO_ORG_ID,
        name: "Lucas Mendes",
        specialty: "Especialista em Degradê & Navalha",
        avatar_color: "#3157D5",
        work_start_hour: 8,
        work_end_hour: 19,
        active: true,
        created_at: now,
      },
      {
        id: "660e8400-e29b-41d4-a716-446655440003",
        organization_id: DEMO_ORG_ID,
        name: "Carla Nogueira",
        specialty: "Visagismo & Terapia Capilar",
        avatar_color: "#15A6A0",
        work_start_hour: 9,
        work_end_hour: 18,
        active: true,
        created_at: now,
      },
    ];
    for (const p of demoProfessionals) this.professionals.set(p.id, p);

    const demoCustomers: Customer[] = [
      {
        id: "770e8400-e29b-41d4-a716-446655440001",
        organization_id: DEMO_ORG_ID,
        full_name: "Thiago Almeida",
        phone: "+5585998112233",
        email: "thiago@email.com",
        notes: "Prefere degradê baixo na lateral",
        total_bookings: 3,
        created_at: now,
      },
      {
        id: "770e8400-e29b-41d4-a716-446655440002",
        organization_id: DEMO_ORG_ID,
        full_name: "Bruno Ferreira",
        phone: "+5585997223344",
        email: null,
        notes: "Cliente via Meta Muse",
        total_bookings: 1,
        created_at: now,
      },
      {
        id: "770e8400-e29b-41d4-a716-446655440003",
        organization_id: DEMO_ORG_ID,
        full_name: "Mariana Rocha",
        phone: "+5585996334455",
        email: "mariana@email.com",
        notes: null,
        total_bookings: 2,
        created_at: now,
      },
      {
        id: "770e8400-e29b-41d4-a716-446655440004",
        organization_id: DEMO_ORG_ID,
        full_name: "Gabriel Lima",
        phone: "+5585995445566",
        email: null,
        notes: null,
        total_bookings: 4,
        created_at: now,
      },
    ];
    for (const c of demoCustomers) this.customers.set(c.id, c);

    const demoBookings: BookingRecord[] = [
      {
        id: "880e8400-e29b-41d4-a716-446655440001",
        organization_id: DEMO_ORG_ID,
        service_id: demoServices[0]!.id,
        service_name: demoServices[0]!.name,
        professional_id: demoProfessionals[0]!.id,
        professional_name: demoProfessionals[0]!.name,
        customer_id: demoCustomers[0]!.id,
        customer_name: demoCustomers[0]!.full_name,
        customer_phone: demoCustomers[0]!.phone,
        date: today,
        start_time: "09:00",
        end_time: "09:40",
        starts_at: toIsoDateTime(today, "09:00"),
        ends_at: toIsoDateTime(today, "09:40"),
        price_cents: demoServices[0]!.price_cents,
        status: "confirmed",
        source: "pwa",
        payment_method: "pay_on_site",
        notes: null,
        created_at: now,
      },
      {
        id: "880e8400-e29b-41d4-a716-446655440002",
        organization_id: DEMO_ORG_ID,
        service_id: demoServices[1]!.id,
        service_name: demoServices[1]!.name,
        professional_id: demoProfessionals[0]!.id,
        professional_name: demoProfessionals[0]!.name,
        customer_id: demoCustomers[1]!.id,
        customer_name: demoCustomers[1]!.full_name,
        customer_phone: demoCustomers[1]!.phone,
        date: today,
        start_time: "11:00",
        end_time: "12:00",
        starts_at: toIsoDateTime(today, "11:00"),
        ends_at: toIsoDateTime(today, "12:00"),
        price_cents: demoServices[1]!.price_cents,
        status: "confirmed",
        source: "agent",
        payment_method: "pix_psp",
        notes: "Agendado via Meta Muse",
        created_at: now,
      },
      {
        id: "880e8400-e29b-41d4-a716-446655440003",
        organization_id: DEMO_ORG_ID,
        service_id: demoServices[3]!.id,
        service_name: demoServices[3]!.name,
        professional_id: demoProfessionals[1]!.id,
        professional_name: demoProfessionals[1]!.name,
        customer_id: demoCustomers[3]!.id,
        customer_name: demoCustomers[3]!.full_name,
        customer_phone: demoCustomers[3]!.phone,
        date: today,
        start_time: "10:00",
        end_time: "10:45",
        starts_at: toIsoDateTime(today, "10:00"),
        ends_at: toIsoDateTime(today, "10:45"),
        price_cents: demoServices[3]!.price_cents,
        status: "confirmed",
        source: "admin",
        payment_method: "pay_on_site",
        notes: null,
        created_at: now,
      },
      {
        id: "880e8400-e29b-41d4-a716-446655440004",
        organization_id: DEMO_ORG_ID,
        service_id: demoServices[4]!.id,
        service_name: demoServices[4]!.name,
        professional_id: demoProfessionals[2]!.id,
        professional_name: demoProfessionals[2]!.name,
        customer_id: demoCustomers[2]!.id,
        customer_name: demoCustomers[2]!.full_name,
        customer_phone: demoCustomers[2]!.phone,
        date: today,
        start_time: "14:00",
        end_time: "14:50",
        starts_at: toIsoDateTime(today, "14:00"),
        ends_at: toIsoDateTime(today, "14:50"),
        price_cents: demoServices[4]!.price_cents,
        status: "confirmed",
        source: "pwa",
        payment_method: "card_psp",
        notes: null,
        created_at: now,
      },
    ];
    for (const b of demoBookings) this.bookings.set(b.id, b);

    // PetCare Banho & Tosa Demo Seed (Multi-Tenant Vertical #2)
    const petServices: ServiceItem[] = [
      {
        id: "550e8400-e29b-41d4-a716-446655440101",
        organization_id: PETSHOP_DEMO_ORG_ID,
        name: "Banho Completo (Porte P)",
        category: "Banho",
        description: "Shampoo hipoalergênico, secagem silenciosa, escovação e perfume suave.",
        duration_minutes: 50,
        price_cents: 6500,
        currency: "BRL",
        requires_deposit: false,
        deposit_cents: null,
        active: true,
        created_at: now,
      },
      {
        id: "550e8400-e29b-41d4-a716-446655440102",
        organization_id: PETSHOP_DEMO_ORG_ID,
        name: "Banho + Tosa Higiênica",
        category: "Combo",
        description: "Banho relaxante + tosa higiênica, corte de unhas e limpeza de ouvidos.",
        duration_minutes: 60,
        price_cents: 9500,
        currency: "BRL",
        requires_deposit: true,
        deposit_cents: 2500,
        active: true,
        created_at: now,
      },
      {
        id: "550e8400-e29b-41d4-a716-446655440103",
        organization_id: PETSHOP_DEMO_ORG_ID,
        name: "Tosa na Tesoura (Bebê)",
        category: "Tosa",
        description: "Acabamento artesanal na tesoura respeitando o padrão da raça.",
        duration_minutes: 75,
        price_cents: 13000,
        currency: "BRL",
        requires_deposit: true,
        deposit_cents: 3000,
        active: true,
        created_at: now,
      },
      {
        id: "550e8400-e29b-41d4-a716-446655440104",
        organization_id: PETSHOP_DEMO_ORG_ID,
        name: "Hidratação & Desembolo",
        category: "Cuidados",
        description: "Máscara nutritiva para pelos longos com redução de nós e brilho.",
        duration_minutes: 45,
        price_cents: 5500,
        currency: "BRL",
        requires_deposit: false,
        deposit_cents: null,
        active: true,
        created_at: now,
      },
      {
        id: "550e8400-e29b-41d4-a716-446655440105",
        organization_id: PETSHOP_DEMO_ORG_ID,
        name: "Corte de Unhas + Ouvidos",
        category: "Cuidados",
        description: "Atendimento rápido e delicado sem estresse para cães e gatos.",
        duration_minutes: 25,
        price_cents: 3500,
        currency: "BRL",
        requires_deposit: false,
        deposit_cents: null,
        active: true,
        created_at: now,
      },
    ];
    for (const s of petServices) this.services.set(s.id, s);

    const petPros: Professional[] = [
      {
        id: "660e8400-e29b-41d4-a716-446655440101",
        organization_id: PETSHOP_DEMO_ORG_ID,
        name: "Amanda Souza",
        specialty: "Groomer Sênior • Tosa na Tesoura",
        avatar_color: "#15A6A0",
        work_start_hour: 8,
        work_end_hour: 18,
        active: true,
        created_at: now,
      },
      {
        id: "660e8400-e29b-41d4-a716-446655440102",
        organization_id: PETSHOP_DEMO_ORG_ID,
        name: "Bruno Alves",
        specialty: "Banho Terapêutico & Porte Grande",
        avatar_color: "#E07A38",
        work_start_hour: 8,
        work_end_hour: 18,
        active: true,
        created_at: now,
      },
      {
        id: "660e8400-e29b-41d4-a716-446655440103",
        organization_id: PETSHOP_DEMO_ORG_ID,
        name: "Dra. Júlia Melo",
        specialty: "Consultas & Bem-Estar Pet",
        avatar_color: "#3157D5",
        work_start_hour: 9,
        work_end_hour: 17,
        active: true,
        created_at: now,
      },
    ];
    for (const p of petPros) this.professionals.set(p.id, p);

    const petCustomers: Customer[] = [
      {
        id: "770e8400-e29b-41d4-a716-446655440101",
        organization_id: PETSHOP_DEMO_ORG_ID,
        full_name: "Fernanda Castro",
        phone: "+5585988110022",
        email: "fernanda@email.com",
        notes: "Pet: Mel (Shih-tzu • Porte P)",
        total_bookings: 5,
        created_at: now,
      },
      {
        id: "770e8400-e29b-41d4-a716-446655440102",
        organization_id: PETSHOP_DEMO_ORG_ID,
        full_name: "Ricardo Vasconcelos",
        phone: "+5585987223311",
        email: null,
        notes: "Pet: Thor (Golden Retriever • Porte G)",
        total_bookings: 2,
        created_at: now,
      },
    ];
    for (const c of petCustomers) this.customers.set(c.id, c);

    const petBookings: BookingRecord[] = [
      {
        id: "880e8400-e29b-41d4-a716-446655440101",
        organization_id: PETSHOP_DEMO_ORG_ID,
        service_id: petServices[1]!.id,
        service_name: petServices[1]!.name,
        professional_id: petPros[0]!.id,
        professional_name: petPros[0]!.name,
        customer_id: petCustomers[0]!.id,
        customer_name: "Fernanda Castro (Pet: Mel)",
        customer_phone: petCustomers[0]!.phone,
        date: today,
        start_time: "09:00",
        end_time: "10:00",
        starts_at: toIsoDateTime(today, "09:00"),
        ends_at: toIsoDateTime(today, "10:00"),
        price_cents: petServices[1]!.price_cents,
        status: "confirmed",
        source: "agent",
        payment_method: "pix_psp",
        notes: "Pet: Mel • Shih-tzu • Porte P (via Meta Muse)",
        created_at: now,
      },
      {
        id: "880e8400-e29b-41d4-a716-446655440102",
        organization_id: PETSHOP_DEMO_ORG_ID,
        service_id: petServices[0]!.id,
        service_name: petServices[0]!.name,
        professional_id: petPros[1]!.id,
        professional_name: petPros[1]!.name,
        customer_id: petCustomers[1]!.id,
        customer_name: "Ricardo Vasconcelos (Pet: Thor)",
        customer_phone: petCustomers[1]!.phone,
        date: today,
        start_time: "11:00",
        end_time: "11:50",
        starts_at: toIsoDateTime(today, "11:00"),
        ends_at: toIsoDateTime(today, "11:50"),
        price_cents: petServices[0]!.price_cents,
        status: "confirmed",
        source: "pwa",
        payment_method: "pay_on_site",
        notes: "Pet: Thor • Golden Retriever • Porte G",
        created_at: now,
      },
    ];
    for (const b of petBookings) this.bookings.set(b.id, b);
  }

  async listServices(
    organizationId: string,
    onlyActive = false,
  ): Promise<ServiceItem[]> {
    const out: ServiceItem[] = [];
    for (const s of this.services.values()) {
      if (s.organization_id !== organizationId) continue;
      if (onlyActive && !s.active) continue;
      out.push(s);
    }
    return out;
  }

  async getService(
    organizationId: string,
    serviceId: string,
  ): Promise<ServiceItem | undefined> {
    const s = this.services.get(serviceId);
    if (!s || s.organization_id !== organizationId) return undefined;
    return s;
  }

  async createService(
    organizationId: string,
    input: CreateServiceRequest,
  ): Promise<ServiceItem> {
    const item: ServiceItem = {
      id: crypto.randomUUID(),
      organization_id: organizationId,
      name: input.name,
      category: input.category,
      description: input.description ?? null,
      duration_minutes: input.duration_minutes,
      price_cents: input.price_cents,
      currency: "BRL",
      requires_deposit: input.requires_deposit,
      deposit_cents: input.requires_deposit ? (input.deposit_cents ?? null) : null,
      active: true,
      created_at: new Date().toISOString(),
    };
    this.services.set(item.id, item);
    return item;
  }

  async updateService(
    organizationId: string,
    serviceId: string,
    input: UpdateServiceRequest,
  ): Promise<ServiceItem> {
    const existing = this.services.get(serviceId);
    if (!existing || existing.organization_id !== organizationId) {
      throw new PlatformError(404, "RESOURCE_NOT_FOUND", "Serviço não encontrado.");
    }
    const updated: ServiceItem = {
      ...existing,
      ...input,
      organization_id: organizationId,
    };
    this.services.set(serviceId, updated);
    return updated;
  }

  async listProfessionals(
    organizationId: string,
    onlyActive = false,
  ): Promise<Professional[]> {
    const out: Professional[] = [];
    for (const p of this.professionals.values()) {
      if (p.organization_id !== organizationId) continue;
      if (onlyActive && !p.active) continue;
      out.push(p);
    }
    return out;
  }

  async createProfessional(
    organizationId: string,
    input: CreateProfessionalRequest,
  ): Promise<Professional> {
    if (input.work_end_hour <= input.work_start_hour) {
      throw new PlatformError(
        422,
        "VALIDATION_ERROR",
        "Horário final deve ser maior que o horário inicial.",
      );
    }
    const pro: Professional = {
      id: crypto.randomUUID(),
      organization_id: organizationId,
      name: input.name,
      specialty: input.specialty,
      avatar_color: input.avatar_color,
      work_start_hour: input.work_start_hour,
      work_end_hour: input.work_end_hour,
      active: true,
      created_at: new Date().toISOString(),
    };
    this.professionals.set(pro.id, pro);
    return pro;
  }

  async listCustomers(organizationId: string): Promise<Customer[]> {
    const out: Customer[] = [];
    for (const c of this.customers.values()) {
      if (c.organization_id === organizationId) out.push(c);
    }
    return out.sort((a, b) => b.created_at.localeCompare(a.created_at));
  }

  async createCustomer(
    organizationId: string,
    input: CreateCustomerRequest,
  ): Promise<Customer> {
    const customer: Customer = {
      id: crypto.randomUUID(),
      organization_id: organizationId,
      full_name: input.full_name,
      phone: input.phone,
      email: input.email ?? null,
      notes: input.notes ?? null,
      total_bookings: 0,
      created_at: new Date().toISOString(),
    };
    this.customers.set(customer.id, customer);
    return customer;
  }

  private hasOverlap(
    organizationId: string,
    professionalId: string,
    date: string,
    startMin: number,
    endMin: number,
  ): boolean {
    for (const b of this.bookings.values()) {
      if (b.organization_id !== organizationId) continue;
      if (b.professional_id !== professionalId) continue;
      if (b.date !== date) continue;
      if (!ACTIVE_BOOKING_STATUSES.has(b.status)) continue;

      const bStart = timeToMinutes(b.start_time);
      const bEnd = timeToMinutes(b.end_time);
      if (startMin < bEnd && endMin > bStart) {
        return true;
      }
    }
    return false;
  }

  async getAvailability(input: {
    organizationId: string;
    date: string;
    serviceId: string;
    professionalId?: string;
  }): Promise<TimeSlot[]> {
    const service = await this.getService(input.organizationId, input.serviceId);
    if (!service || !service.active) {
      throw new PlatformError(404, "RESOURCE_NOT_FOUND", "Serviço não encontrado.");
    }

    const activePros = await this.listProfessionals(input.organizationId, true);
    const targetPros = input.professionalId
      ? activePros.filter((p) => p.id === input.professionalId)
      : activePros;

    const slots: TimeSlot[] = [];
    const stepMinutes = 30;

    for (const pro of targetPros) {
      const startLimit = pro.work_start_hour * 60;
      const endLimit = pro.work_end_hour * 60;

      for (
        let minute = startLimit;
        minute + service.duration_minutes <= endLimit;
        minute += stepMinutes
      ) {
        const endMinute = minute + service.duration_minutes;
        const busy = this.hasOverlap(
          input.organizationId,
          pro.id,
          input.date,
          minute,
          endMinute,
        );
        const startStr = minutesToTime(minute);
        const endStr = minutesToTime(endMinute);
        slots.push({
          time: startStr,
          starts_at: toIsoDateTime(input.date, startStr),
          ends_at: toIsoDateTime(input.date, endStr),
          professional_id: pro.id,
          professional_name: pro.name,
          available: !busy,
        });
      }
    }

    return slots;
  }

  async listBookings(
    organizationId: string,
    date?: string,
  ): Promise<BookingRecord[]> {
    const out: BookingRecord[] = [];
    for (const b of this.bookings.values()) {
      if (b.organization_id !== organizationId) continue;
      if (date && b.date !== date) continue;
      out.push(b);
    }
    return out.sort((a, b) => a.starts_at.localeCompare(b.starts_at));
  }

  async createBooking(
    organizationId: string,
    input: CreateBookingRequest,
    source: BookingSource,
  ): Promise<BookingRecord> {
    const service = await this.getService(organizationId, input.service_id);
    if (!service || !service.active) {
      throw new PlatformError(404, "RESOURCE_NOT_FOUND", "Serviço não encontrado.");
    }

    const activePros = await this.listProfessionals(organizationId, true);
    if (activePros.length === 0) {
      throw new PlatformError(
        409,
        "SLOT_UNAVAILABLE",
        "Nenhum profissional ativo cadastrado para este estabelecimento.",
      );
    }

    const startMin = timeToMinutes(input.start_time);
    const endMin = startMin + service.duration_minutes;

    let selectedPro: Professional | undefined;
    if (input.professional_id) {
      selectedPro = activePros.find((p) => p.id === input.professional_id);
      if (!selectedPro) {
        throw new PlatformError(
          404,
          "RESOURCE_NOT_FOUND",
          "Profissional selecionado não encontrado.",
        );
      }
      if (
        startMin < selectedPro.work_start_hour * 60 ||
        endMin > selectedPro.work_end_hour * 60 ||
        this.hasOverlap(organizationId, selectedPro.id, input.date, startMin, endMin)
      ) {
        throw new PlatformError(
          409,
          "SLOT_UNAVAILABLE",
          "O horário solicitado não está mais disponível para este profissional.",
        );
      }
    } else {
      selectedPro = activePros.find(
        (p) =>
          startMin >= p.work_start_hour * 60 &&
          endMin <= p.work_end_hour * 60 &&
          !this.hasOverlap(organizationId, p.id, input.date, startMin, endMin),
      );
      if (!selectedPro) {
        throw new PlatformError(
          409,
          "SLOT_UNAVAILABLE",
          "Nenhum profissional disponível neste horário.",
        );
      }
    }

    // Upsert customer by normalized phone within this tenant
    const normalizedPhone = input.customer_phone.replace(/\s+/g, "");
    let customer: Customer | undefined;
    for (const c of this.customers.values()) {
      if (
        c.organization_id === organizationId &&
        c.phone.replace(/\s+/g, "") === normalizedPhone
      ) {
        customer = c;
        break;
      }
    }
    if (!customer) {
      customer = await this.createCustomer(organizationId, {
        full_name: input.customer_name,
        phone: normalizedPhone,
      });
    }
    customer.total_bookings += 1;

    const endTime = minutesToTime(endMin);
    const requiresDeposit = Boolean(
      service.requires_deposit && service.deposit_cents && source !== "admin",
    );

    const booking: BookingRecord = {
      id: crypto.randomUUID(),
      organization_id: organizationId,
      service_id: service.id,
      service_name: service.name,
      professional_id: selectedPro.id,
      professional_name: selectedPro.name,
      customer_id: customer.id,
      customer_name: customer.full_name,
      customer_phone: customer.phone,
      date: input.date,
      start_time: input.start_time,
      end_time: endTime,
      starts_at: toIsoDateTime(input.date, input.start_time),
      ends_at: toIsoDateTime(input.date, endTime),
      price_cents: service.price_cents,
      status: requiresDeposit ? "awaiting_confirmation" : "confirmed",
      source,
      payment_method: input.payment_method,
      notes: input.notes ?? null,
      created_at: new Date().toISOString(),
    };

    this.bookings.set(booking.id, booking);
    return booking;
  }

  async cancelBooking(
    organizationId: string,
    bookingId: string,
  ): Promise<BookingRecord> {
    const existing = this.bookings.get(bookingId);
    if (!existing || existing.organization_id !== organizationId) {
      throw new PlatformError(404, "RESOURCE_NOT_FOUND", "Agendamento não encontrado.");
    }
    existing.status = "cancelled";
    return existing;
  }
}
