import crypto from "node:crypto";
import type {
  FiscalProviderName,
  FiscalReductionCategory,
  IbsCbsSummary,
  OrganizationFiscalProfile,
  TaxRegime,
} from "@flowsync/shared-types";

export interface IssueNfseProviderInput {
  profile: OrganizationFiscalProfile;
  invoiceId: string;
  sequenceNumber: number;
  customerName: string;
  customerDocument: string | null;
  serviceDescription: string;
  nbsCode: string;
  amountCents: number;
}

export interface IssueNfseProviderOutput {
  nfseNumber: string;
  accessKey: string;
  pdfUrl: string;
  xmlUrl: string;
  ibsCbsSummary: IbsCbsSummary;
  issuedAt: string;
}

/**
 * Decoupled Fiscal Provider interface (ADR-017).
 * Allows plugging Nuvem Fiscal, Focus NFe, PlugNotas, or official ADN Nacional API
 * without changing Business Core or Admin UI.
 */
export interface FiscalProvider {
  readonly providerName: FiscalProviderName;
  issueNfse(input: IssueNfseProviderInput): Promise<IssueNfseProviderOutput>;
  cancelNfse(accessKey: string): Promise<void>;
}

/**
 * Calculates 2027 Reforma Tributária (LC 214/2025) transition estimates for NFS-e Padrão Nacional.
 * Reference baseline for 2027 transition: CBS 8.8% + IBS test 0.1%, with sectoral reductions.
 */
export function calculateIbsCbs2027(
  amountCents: number,
  taxRegime: TaxRegime,
  reductionCategory: FiscalReductionCategory,
): IbsCbsSummary {
  if (taxRegime === "mei" || taxRegime === "simples_nacional") {
    return {
      tax_regime: taxRegime,
      reduction_percent: 0,
      cbs_rate_percent: 0,
      ibs_rate_percent: 0,
      estimated_cbs_cents: 0,
      estimated_ibs_cents: 0,
      note:
        taxRegime === "mei"
          ? "MEI: tributação unificada no DAS-MEI com emissão obrigatória na NFS-e Padrão Nacional e código NBS."
          : "Simples Nacional (DAS): IBS/CBS recolhidos por dentro do DAS com classificação NBS obrigatória em 2027.",
    };
  }

  const reductionPercent =
    reductionCategory === "health_60"
      ? 60
      : reductionCategory === "regulated_profession_30"
        ? 30
        : 0;

  const multiplier = (100 - reductionPercent) / 100;
  const cbsRate = Number((8.8 * multiplier).toFixed(2));
  const ibsRate = Number((0.1 * multiplier).toFixed(2));

  const estimatedCbsCents = Math.round((amountCents * cbsRate) / 100);
  const estimatedIbsCents = Math.round((amountCents * ibsRate) / 100);

  const note =
    reductionCategory === "health_60"
      ? "Redução setorial de 60% aplicada (Anexo III LC 214/2025 — Serviços de Saúde) sobre alíquotas de transição 2027."
      : reductionCategory === "regulated_profession_30"
        ? "Redução setorial de 30% aplicada (Profissão Regulamentada LC 214/2025) sobre alíquotas de transição 2027."
        : taxRegime === "pf_cnpj_tecnico"
          ? "Profissional Liberal (CNPJ Técnico vinculado ao CPF): apuração regular IBS/CBS na NFS-e Padrão Nacional."
          : "Apuração regular de IBS/CBS fora do DAS (transição 2027) com geração de crédito para tomadores PJ.";

  return {
    tax_regime: taxRegime,
    reduction_percent: reductionPercent,
    cbs_rate_percent: cbsRate,
    ibs_rate_percent: ibsRate,
    estimated_cbs_cents: estimatedCbsCents,
    estimated_ibs_cents: estimatedIbsCents,
    note,
  };
}

export class SandboxNacionalNfseProvider implements FiscalProvider {
  readonly providerName: FiscalProviderName = "sandbox_nacional";

  async issueNfse(
    input: IssueNfseProviderInput,
  ): Promise<IssueNfseProviderOutput> {
    const ibge = (input.profile.city_ibge_code ?? "2304400")
      .replace(/\D/g, "")
      .padStart(7, "0")
      .slice(0, 7);
    const cnpjDigits = (input.profile.cnpj_or_technical_cnpj ?? "00000000000191")
      .replace(/\D/g, "")
      .padStart(14, "0")
      .slice(0, 14);
    const seqStr = String(input.sequenceNumber).padStart(9, "0");
    const randomSuffix = crypto
      .createHash("sha256")
      .update(`${input.invoiceId}:${seqStr}`)
      .digest("hex")
      .replace(/[^0-9]/g, "")
      .padEnd(14, "7")
      .slice(0, 14);

    // 50-digit Padrão Nacional access key format (sandbox simulation)
    const accessKey = `NFSE${ibge}22${cnpjDigits}${seqStr}${randomSuffix}`.slice(
      0,
      50,
    );
    const nfseNumber = `2027${String(input.sequenceNumber).padStart(6, "0")}`;
    const ibsCbsSummary = calculateIbsCbs2027(
      input.amountCents,
      input.profile.tax_regime,
      input.profile.reduction_category,
    );

    return {
      nfseNumber,
      accessKey,
      pdfUrl: `https://nfse-sandbox.flowsync.local/danfse/${accessKey}.pdf`,
      xmlUrl: `https://nfse-sandbox.flowsync.local/xml/${accessKey}.xml`,
      ibsCbsSummary,
      issuedAt: new Date().toISOString(),
    };
  }

  async cancelNfse(_accessKey: string): Promise<void> {
    // Sandbox cancellation is synchronous and always succeeds.
  }
}
