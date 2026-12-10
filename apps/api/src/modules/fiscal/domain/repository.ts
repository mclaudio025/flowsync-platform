import type {
  FiscalInvoice,
  OrganizationFiscalProfile,
  UpdateFiscalProfileRequest,
} from "@flowsync/shared-types";

export interface IssueFiscalInvoiceCommand {
  organizationId: string;
  bookingId: string | null;
  customerName: string;
  customerDocument: string | null;
  serviceDescription: string;
  nbsCode?: string;
  amountCents: number;
}

export interface FiscalRepository {
  getOrCreateProfile(organizationId: string): Promise<OrganizationFiscalProfile>;
  updateProfile(
    organizationId: string,
    input: UpdateFiscalProfileRequest,
  ): Promise<OrganizationFiscalProfile>;
  listInvoices(organizationId: string): Promise<FiscalInvoice[]>;
  issueInvoice(
    command: IssueFiscalInvoiceCommand,
  ): Promise<{ invoice: FiscalInvoice; idempotentReplay: boolean }>;
  cancelInvoice(
    organizationId: string,
    invoiceId: string,
  ): Promise<FiscalInvoice>;
}
