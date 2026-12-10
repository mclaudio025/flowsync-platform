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
import type { SupabaseClients } from "../../../shared/supabase.js";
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

function extractHHMM(isoString: string): string {
  const d = new Date(isoString);
  return `${String(d.getUTCHours()).padStart(2, "0")}:${String(d.getUTCMinutes()).padStart(2, "0")}`;
}

const ACTIVE_STATUSES = ["pending", "awaiting_confirmation", "confirmed"];

export class SupabaseBusinessRepository implements BusinessRepository {
  private readonly clients: SupabaseClients;

  constructor(clients: SupabaseClients) {
    this.clients = clients;
  }

  async listServices(
    organizationId: string,
    onlyActive = false,
  ): Promise<ServiceItem[]> {
    let query = this.clients.admin
      .from("services")
      .select("*")
      .eq("organization_id", organizationId)
      .order("created_at", { ascending: true });

    if (onlyActive) {
      query = query.eq("active", true);
    }

    const { data } = await query;
    return (data ?? []) as ServiceItem[];
  }

  async getService(
    organizationId: string,
    serviceId: string,
  ): Promise<ServiceItem | undefined> {
    const { data } = await this.clients.admin
      .from("services")
      .select("*")
      .eq("organization_id", organizationId)
      .eq("id", serviceId)
      .maybeSingle();

    return (data as ServiceItem | null) ?? undefined;
  }

  async createService(
    organizationId: string,
    input: CreateServiceRequest,
  ): Promise<ServiceItem> {
    const { data, error } = await this.clients.admin
      .from("services")
      .insert({
        organization_id: organizationId,
        name: input.name,
        category: input.category,
        description: input.description ?? null,
        duration_minutes: input.duration_minutes,
        price_cents: input.price_cents,
        currency: "BRL",
        requires_deposit: input.requires_deposit,
        deposit_cents: input.requires_deposit
          ? (input.deposit_cents ?? null)
          : null,
        active: true,
      })
      .select("*")
      .single();

    if (error || !data) {
      throw new PlatformError(
        500,
        "INTERNAL_ERROR",
        error?.message ?? "Erro ao criar serviço.",
      );
    }
    return data as ServiceItem;
  }

  async updateService(
    organizationId: string,
    serviceId: string,
    input: UpdateServiceRequest,
  ): Promise<ServiceItem> {
    const { data, error } = await this.clients.admin
      .from("services")
      .update(input)
      .eq("organization_id", organizationId)
      .eq("id", serviceId)
      .select("*")
      .single();

    if (error || !data) {
      throw new PlatformError(
        404,
        "RESOURCE_NOT_FOUND",
        error?.message ?? "Serviço não encontrado.",
      );
    }
    return data as ServiceItem;
  }

  async listProfessionals(
    organizationId: string,
    onlyActive = false,
  ): Promise<Professional[]> {
    let query = this.clients.admin
      .from("professionals")
      .select("*")
      .eq("organization_id", organizationId)
      .order("created_at", { ascending: true });

    if (onlyActive) {
      query = query.eq("active", true);
    }

    const { data } = await query;
    return (data ?? []) as Professional[];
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

    const { data, error } = await this.clients.admin
      .from("professionals")
      .insert({
        organization_id: organizationId,
        name: input.name,
        specialty: input.specialty,
        avatar_color: input.avatar_color,
        work_start_hour: input.work_start_hour,
        work_end_hour: input.work_end_hour,
        active: true,
      })
      .select("*")
      .single();

    if (error || !data) {
      throw new PlatformError(
        500,
        "INTERNAL_ERROR",
        error?.message ?? "Erro ao cadastrar profissional.",
      );
    }
    return data as Professional;
  }

  async listCustomers(organizationId: string): Promise<Customer[]> {
    const [{ data: customers }, { data: bookings }] = await Promise.all([
      this.clients.admin
        .from("customers")
        .select("*")
        .eq("organization_id", organizationId)
        .order("created_at", { ascending: false }),
      this.clients.admin
        .from("bookings")
        .select("customer_id")
        .eq("organization_id", organizationId),
    ]);

    const counts = new Map<string, number>();
    for (const b of bookings ?? []) {
      const cid = b.customer_id as string;
      counts.set(cid, (counts.get(cid) ?? 0) + 1);
    }

    return (customers ?? []).map((c) => ({
      id: c.id as string,
      organization_id: c.organization_id as string,
      full_name: c.full_name as string,
      phone: c.phone as string,
      email: (c.email as string | null) ?? null,
      notes: (c.notes as string | null) ?? null,
      total_bookings: counts.get(c.id as string) ?? 0,
      created_at: c.created_at as string,
    }));
  }

  async createCustomer(
    organizationId: string,
    input: CreateCustomerRequest,
  ): Promise<Customer> {
    const phone = input.phone.replace(/\s+/g, "");
    const { data, error } = await this.clients.admin
      .from("customers")
      .upsert(
        {
          organization_id: organizationId,
          full_name: input.full_name,
          phone,
          email: input.email ?? null,
          notes: input.notes ?? null,
        },
        { onConflict: "organization_id,phone" },
      )
      .select("*")
      .single();

    if (error || !data) {
      throw new PlatformError(
        500,
        "INTERNAL_ERROR",
        error?.message ?? "Erro ao cadastrar cliente.",
      );
    }

    return {
      id: data.id as string,
      organization_id: data.organization_id as string,
      full_name: data.full_name as string,
      phone: data.phone as string,
      email: (data.email as string | null) ?? null,
      notes: (data.notes as string | null) ?? null,
      total_bookings: 0,
      created_at: data.created_at as string,
    };
  }

  private async getActiveBookingsForDate(
    organizationId: string,
    date: string,
  ): Promise<Array<{ professional_id: string; startMin: number; endMin: number }>> {
    const { data } = await this.clients.admin
      .from("bookings")
      .select("professional_id, starts_at, ends_at")
      .eq("organization_id", organizationId)
      .eq("booking_date", date)
      .in("status", ACTIVE_STATUSES);

    return (data ?? []).map((row) => ({
      professional_id: row.professional_id as string,
      startMin: timeToMinutes(extractHHMM(row.starts_at as string)),
      endMin: timeToMinutes(extractHHMM(row.ends_at as string)),
    }));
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

    const [activePros, activeBookings] = await Promise.all([
      this.listProfessionals(input.organizationId, true),
      this.getActiveBookingsForDate(input.organizationId, input.date),
    ]);

    const targetPros = input.professionalId
      ? activePros.filter((p) => p.id === input.professionalId)
      : activePros;

    const slots: TimeSlot[] = [];
    const stepMinutes = 30;

    for (const pro of targetPros) {
      const proBookings = activeBookings.filter(
        (b) => b.professional_id === pro.id,
      );
      const startLimit = pro.work_start_hour * 60;
      const endLimit = pro.work_end_hour * 60;

      for (
        let minute = startLimit;
        minute + service.duration_minutes <= endLimit;
        minute += stepMinutes
      ) {
        const endMinute = minute + service.duration_minutes;
        const busy = proBookings.some(
          (b) => minute < b.endMin && endMinute > b.startMin,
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
    let query = this.clients.admin
      .from("bookings")
      .select(
        "*, services(name), professionals(name), customers(full_name, phone)",
      )
      .eq("organization_id", organizationId)
      .order("starts_at", { ascending: true });

    if (date) {
      query = query.eq("booking_date", date);
    }

    const { data } = await query;
    return (data ?? []).map((row) => this.mapBookingRow(row));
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

    const [activePros, dayBookings] = await Promise.all([
      this.listProfessionals(organizationId, true),
      this.getActiveBookingsForDate(organizationId, input.date),
    ]);

    if (activePros.length === 0) {
      throw new PlatformError(
        409,
        "SLOT_UNAVAILABLE",
        "Nenhum profissional ativo cadastrado para este estabelecimento.",
      );
    }

    const startMin = timeToMinutes(input.start_time);
    const endMin = startMin + service.duration_minutes;

    const isFree = (pro: Professional) =>
      startMin >= pro.work_start_hour * 60 &&
      endMin <= pro.work_end_hour * 60 &&
      !dayBookings.some(
        (b) =>
          b.professional_id === pro.id &&
          startMin < b.endMin &&
          endMin > b.startMin,
      );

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
      if (!isFree(selectedPro)) {
        throw new PlatformError(
          409,
          "SLOT_UNAVAILABLE",
          "O horário solicitado não está mais disponível para este profissional.",
        );
      }
    } else {
      selectedPro = activePros.find(isFree);
      if (!selectedPro) {
        throw new PlatformError(
          409,
          "SLOT_UNAVAILABLE",
          "Nenhum profissional disponível neste horário.",
        );
      }
    }

    const customer = await this.createCustomer(organizationId, {
      full_name: input.customer_name,
      phone: input.customer_phone,
    });

    const endTime = minutesToTime(endMin);
    const requiresDeposit = Boolean(
      service.requires_deposit && service.deposit_cents && source !== "admin",
    );

    const { data, error } = await this.clients.admin
      .from("bookings")
      .insert({
        organization_id: organizationId,
        service_id: service.id,
        professional_id: selectedPro.id,
        customer_id: customer.id,
        booking_date: input.date,
        starts_at: toIsoDateTime(input.date, input.start_time),
        ends_at: toIsoDateTime(input.date, endTime),
        price_cents: service.price_cents,
        status: requiresDeposit ? "awaiting_confirmation" : "confirmed",
        source,
        payment_method: input.payment_method,
        notes: input.notes ?? null,
      })
      .select(
        "*, services(name), professionals(name), customers(full_name, phone)",
      )
      .single();

    if (error || !data) {
      throw new PlatformError(
        500,
        "INTERNAL_ERROR",
        error?.message ?? "Erro ao gravar agendamento.",
      );
    }

    return this.mapBookingRow(data);
  }

  async cancelBooking(
    organizationId: string,
    bookingId: string,
  ): Promise<BookingRecord> {
    const { data, error } = await this.clients.admin
      .from("bookings")
      .update({ status: "cancelled" })
      .eq("organization_id", organizationId)
      .eq("id", bookingId)
      .select(
        "*, services(name), professionals(name), customers(full_name, phone)",
      )
      .single();

    if (error || !data) {
      throw new PlatformError(
        404,
        "RESOURCE_NOT_FOUND",
        "Agendamento não encontrado.",
      );
    }
    return this.mapBookingRow(data);
  }

  private mapBookingRow(row: Record<string, unknown>): BookingRecord {
    const svc = row.services as { name?: string } | null;
    const pro = row.professionals as { name?: string } | null;
    const cust = row.customers as { full_name?: string; phone?: string } | null;
    const startsAt = row.starts_at as string;
    const endsAt = row.ends_at as string;

    return {
      id: row.id as string,
      organization_id: row.organization_id as string,
      service_id: row.service_id as string,
      service_name: svc?.name ?? "Serviço",
      professional_id: row.professional_id as string,
      professional_name: pro?.name ?? "Profissional",
      customer_id: row.customer_id as string,
      customer_name: cust?.full_name ?? "Cliente",
      customer_phone: cust?.phone ?? "",
      date: row.booking_date as string,
      start_time: extractHHMM(startsAt),
      end_time: extractHHMM(endsAt),
      starts_at: startsAt,
      ends_at: endsAt,
      price_cents: row.price_cents as number,
      status: row.status as BookingRecord["status"],
      source: row.source as BookingRecord["source"],
      payment_method: row.payment_method as BookingRecord["payment_method"],
      notes: (row.notes as string | null) ?? null,
      created_at: row.created_at as string,
    };
  }
}
