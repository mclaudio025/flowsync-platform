import crypto from "node:crypto";
import type {
  FiscalInvoice,
  OrganizationFiscalProfile,
  UpdateFiscalProfileRequest,
} from "@flowsync/shared-types";
import {
  DEMO_ORG_ID,
  PETSHOP_DEMO_ORG_ID,
} from "../../agent-gateway/store.js";
import { PlatformError } from "../../platform/domain/errors.js";
import {
  SandboxNacionalNfseProvider,
  type FiscalProvider,
} from "../domain/provider.js";
import type {
  FiscalRepository,
  IssueFiscalInvoiceCommand,
} from "../domain/repository.js";

export type { IssueFiscalInvoiceCommand };

export class InMemoryFiscalRepository implements FiscalRepository {
  private readonly profiles = new Map<string, OrganizationFiscalProfile>();
  private readonly invoices = new Map<string, FiscalInvoice>();
  private readonly sequenceByOrg = new Map<string, number>();
  private readonly provider: FiscalProvider;

  constructor(options?: { provider?: FiscalProvider; seedDemo?: boolean }) {
    this.provider = options?.provider ?? new SandboxNacionalNfseProvider();
    if (options?.seedDemo !== false) {
      this.seedDemoProfiles();
    }
  }

  private seedDemoProfiles(): void {
    const now = new Date().toISOString();

    this.profiles.set(DEMO_ORG_ID, {
      organization_id: DEMO_ORG_ID,
      tax_regime: "simples_nacional",
      cnpj_or_technical_cnpj: "42.185.902/0001-34",
      municipal_registration: "448210-9",
      city_ibge_code: "2304400",
      default_cnae: "9602-5/01",
      default_nbs_code: "1.2201.11.00",
      reduction_category: "none",
      provider: "sandbox_nacional",
      auto_issue_on_complete: false,
      certificate_configured: true,
      updated_at: now,
    });

    this.profiles.set(PETSHOP_DEMO_ORG_ID, {
      organization_id: PETSHOP_DEMO_ORG_ID,
      tax_regime: "mei",
      cnpj_or_technical_cnpj: "51.309.441/0001-82",
      municipal_registration: "519822-1",
      city_ibge_code: "2304400",
      default_cnae: "9609-2/08",
      default_nbs_code: "1.2205.11.00",
      reduction_category: "none",
      provider: "sandbox_nacional",
      auto_issue_on_complete: false,
      certificate_configured: true,
      updated_at: now,
    });
  }

  async getOrCreateProfile(
    organizationId: string,
  ): Promise<OrganizationFiscalProfile> {
    const existing = this.profiles.get(organizationId);
    if (existing) return existing;

    const created: OrganizationFiscalProfile = {
      organization_id: organizationId,
      tax_regime: "mei",
      cnpj_or_technical_cnpj: null,
      municipal_registration: null,
      city_ibge_code: "2304400",
      default_cnae: null,
      default_nbs_code: "1.2201.11.00",
      reduction_category: "none",
      provider: "sandbox_nacional",
      auto_issue_on_complete: false,
      certificate_configured: false,
      updated_at: new Date().toISOString(),
    };
    this.profiles.set(organizationId, created);
    return created;
  }

  async updateProfile(
    organizationId: string,
    input: UpdateFiscalProfileRequest,
  ): Promise<OrganizationFiscalProfile> {
    const current = await this.getOrCreateProfile(organizationId);
    const updated: OrganizationFiscalProfile = {
      ...current,
      ...input,
      organization_id: organizationId,
      updated_at: new Date().toISOString(),
    };
    this.profiles.set(organizationId, updated);
    return updated;
  }

  async listInvoices(organizationId: string): Promise<FiscalInvoice[]> {
    const out: FiscalInvoice[] = [];
    for (const inv of this.invoices.values()) {
      if (inv.organization_id === organizationId) out.push(inv);
    }
    return out.sort((a, b) => b.created_at.localeCompare(a.created_at));
  }

  async findActiveInvoiceByBooking(
    organizationId: string,
    bookingId: string,
  ): Promise<FiscalInvoice | undefined> {
    for (const inv of this.invoices.values()) {
      if (
        inv.organization_id === organizationId &&
        inv.booking_id === bookingId &&
        inv.status !== "cancelled" &&
        inv.status !== "rejected"
      ) {
        return inv;
      }
    }
    return undefined;
  }

  async issueInvoice(
    command: IssueFiscalInvoiceCommand,
  ): Promise<{ invoice: FiscalInvoice; idempotentReplay: boolean }> {
    // Idempotency guard: never issue duplicate NFS-e for the same booking
    if (command.bookingId) {
      const existing = await this.findActiveInvoiceByBooking(
        command.organizationId,
        command.bookingId,
      );
      if (existing) {
        return { invoice: existing, idempotentReplay: true };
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

    const nextSeq = (this.sequenceByOrg.get(command.organizationId) ?? 0) + 1;
    this.sequenceByOrg.set(command.organizationId, nextSeq);

    const invoiceId = crypto.randomUUID();
    const providerOutput = await this.provider.issueNfse({
      profile,
      invoiceId,
      sequenceNumber: nextSeq,
      customerName: command.customerName,
      customerDocument: command.customerDocument,
      serviceDescription: command.serviceDescription,
      nbsCode,
      amountCents: command.amountCents,
    });

    const invoice: FiscalInvoice = {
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
      created_at: new Date().toISOString(),
    };

    this.invoices.set(invoice.id, invoice);
    return { invoice, idempotentReplay: false };
  }

  async cancelInvoice(
    organizationId: string,
    invoiceId: string,
  ): Promise<FiscalInvoice> {
    const existing = this.invoices.get(invoiceId);
    if (!existing || existing.organization_id !== organizationId) {
      throw new PlatformError(
        404,
        "RESOURCE_NOT_FOUND",
        "Nota fiscal não encontrada.",
      );
    }
    if (existing.access_key) {
      await this.provider.cancelNfse(existing.access_key);
    }
    existing.status = "cancelled";
    return existing;
  }
}
