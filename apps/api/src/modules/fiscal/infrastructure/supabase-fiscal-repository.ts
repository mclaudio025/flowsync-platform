import crypto from "node:crypto";
import type {
  FiscalInvoice,
  OrganizationFiscalProfile,
  UpdateFiscalProfileRequest,
} from "@flowsync/shared-types";
import type { SupabaseClients } from "../../../shared/supabase.js";
import { PlatformError } from "../../platform/domain/errors.js";
import {
  SandboxNacionalNfseProvider,
  type FiscalProvider,
} from "../domain/provider.js";
import type {
  FiscalRepository,
  IssueFiscalInvoiceCommand,
} from "../domain/repository.js";

export class SupabaseFiscalRepository implements FiscalRepository {
  private readonly clients: SupabaseClients;
  private readonly provider: FiscalProvider;

  constructor(clients: SupabaseClients, options?: { provider?: FiscalProvider }) {
    this.clients = clients;
    this.provider = options?.provider ?? new SandboxNacionalNfseProvider();
  }

  async getOrCreateProfile(
    organizationId: string,
  ): Promise<OrganizationFiscalProfile> {
    const { data: existing } = await this.clients.admin
      .from("organization_fiscal_profiles")
      .select("*")
      .eq("organization_id", organizationId)
      .maybeSingle();

    if (existing) return existing as OrganizationFiscalProfile;

    const { data: created, error } = await this.clients.admin
      .from("organization_fiscal_profiles")
      .insert({
        organization_id: organizationId,
        tax_regime: "mei",
        city_ibge_code: "2304400",
        default_nbs_code: "1.2201.11.00",
        reduction_category: "none",
        provider: "sandbox_nacional",
      })
      .select("*")
      .single();

    if (error || !created) {
      throw new PlatformError(
        500,
        "INTERNAL_ERROR",
        error?.message ?? "Erro ao inicializar perfil fiscal.",
      );
    }
    return created as OrganizationFiscalProfile;
  }

  async updateProfile(
    organizationId: string,
    input: UpdateFiscalProfileRequest,
  ): Promise<OrganizationFiscalProfile> {
    await this.getOrCreateProfile(organizationId);
    const { data, error } = await this.clients.admin
      .from("organization_fiscal_profiles")
      .update(input)
      .eq("organization_id", organizationId)
      .select("*")
      .single();

    if (error || !data) {
      throw new PlatformError(
        500,
        "INTERNAL_ERROR",
        error?.message ?? "Erro ao atualizar perfil fiscal.",
      );
    }
    return data as OrganizationFiscalProfile;
  }

  async listInvoices(organizationId: string): Promise<FiscalInvoice[]> {
    const { data } = await this.clients.admin
      .from("fiscal_invoices")
      .select("*")
      .eq("organization_id", organizationId)
      .order("created_at", { ascending: false });

    return (data ?? []) as FiscalInvoice[];
  }

  async issueInvoice(
    command: IssueFiscalInvoiceCommand,
  ): Promise<{ invoice: FiscalInvoice; idempotentReplay: boolean }> {
    if (command.bookingId) {
      const { data: existing } = await this.clients.admin
        .from("fiscal_invoices")
        .select("*")
        .eq("organization_id", command.organizationId)
        .eq("booking_id", command.bookingId)
        .not("status", "in", '("cancelled","rejected")')
        .maybeSingle();

      if (existing) {
        return {
          invoice: existing as FiscalInvoice,
          idempotentReplay: true,
        };
      }
    }

    const profile = await this.getOrCreateProfile(command.organizationId);
    if (!profile.cnpj_or_technical_cnpj) {
      throw new PlatformError(
        422,
        "VALIDATION_ERROR",
        "Configure seu CNPJ ou CNPJ Técnico na aba Fiscal / NFS-e antes de emitir notas.",
      );
    }

    const nbsCode = command.nbsCode ?? profile.default_nbs_code;
    if (!nbsCode) {
      throw new PlatformError(
        422,
        "VALIDATION_ERROR",
        "Informe o código NBS (Nomenclatura Brasileira de Serviços) obrigatório na Reforma 2027.",
      );
    }

    const { count } = await this.clients.admin
      .from("fiscal_invoices")
      .select("*", { count: "exact", head: true })
      .eq("organization_id", command.organizationId);

    const invoiceId = crypto.randomUUID();
    const providerOutput = await this.provider.issueNfse({
      profile,
      invoiceId,
      sequenceNumber: (count ?? 0) + 1,
      customerName: command.customerName,
      customerDocument: command.customerDocument,
      serviceDescription: command.serviceDescription,
      nbsCode,
      amountCents: command.amountCents,
    });

    const { data, error } = await this.clients.admin
      .from("fiscal_invoices")
      .insert({
        id: invoiceId,
        organization_id: command.organizationId,
        booking_id: command.bookingId,
        provider: profile.provider,
        status: "authorized",
        nfse_number: providerOutput.nfseNumber,
        access_key: providerOutput.accessKey,
        nbs_code: nbsCode,
        service_description: command.serviceDescription,
        customer_name: command.customerName,
        customer_document: command.customerDocument,
        amount_cents: command.amountCents,
        currency: "BRL",
        ibs_cbs_summary: providerOutput.ibsCbsSummary,
        pdf_url: providerOutput.pdfUrl,
        xml_url: providerOutput.xmlUrl,
        error_message: null,
        issued_at: providerOutput.issuedAt,
      })
      .select("*")
      .single();

    if (error || !data) {
      throw new PlatformError(
        500,
        "INTERNAL_ERROR",
        error?.message ?? "Erro ao registrar NFS-e no banco.",
      );
    }

    return { invoice: data as FiscalInvoice, idempotentReplay: false };
  }

  async cancelInvoice(
    organizationId: string,
    invoiceId: string,
  ): Promise<FiscalInvoice> {
    const { data: existing } = await this.clients.admin
      .from("fiscal_invoices")
      .select("*")
      .eq("organization_id", organizationId)
      .eq("id", invoiceId)
      .maybeSingle();

    if (!existing) {
      throw new PlatformError(
        404,
        "RESOURCE_NOT_FOUND",
        "Nota fiscal não encontrada.",
      );
    }

    if (existing.access_key) {
      await this.provider.cancelNfse(existing.access_key as string);
    }

    const { data: updated, error } = await this.clients.admin
      .from("fiscal_invoices")
      .update({ status: "cancelled" })
      .eq("organization_id", organizationId)
      .eq("id", invoiceId)
      .select("*")
      .single();

    if (error || !updated) {
      throw new PlatformError(
        500,
        "INTERNAL_ERROR",
        error?.message ?? "Erro ao cancelar nota fiscal.",
      );
    }

    return updated as FiscalInvoice;
  }
}
