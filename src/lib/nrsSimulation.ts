import type { NRSScenario } from "@/types/database";

export type NRSEnvironment = "development" | "simulation" | "official_nrs";

export interface ProviderResponse<T = unknown> {
  label: "SIMULATED";
  scenario: NRSScenario;
  status: "accepted" | "rejected" | "timeout" | "failed";
  data: T;
}

export interface NRSProvider {
  readonly providerType: "mock" | "real";
  registerTaxpayer(input: {
    name: string;
    tin: string;
    scenario: NRSScenario;
  }): Promise<
    ProviderResponse<{ taxpayerReference: string; serviceId: string | null }>
  >;
  validateInvoice(input: {
    invoiceId: string;
    scenario: NRSScenario;
  }): Promise<ProviderResponse<{ errors: string[] }>>;
  generateIRN(input: {
    invoiceNumber: string;
  }): Promise<ProviderResponse<{ irn: string; serviceId: string }>>;
  submitInvoice(input: {
    irn: string;
    scenario: NRSScenario;
  }): Promise<ProviderResponse<{ qr: string | null }>>;
  getStatus(input: {
    irn: string;
  }): Promise<ProviderResponse<{ providerStatus: string }>>;
}

export interface SigningProvider {
  sign(input: { irn: string; scenario: NRSScenario }): Promise<{
    label: "SIMULATED";
    signature: string | null;
    error: string | null;
  }>;
}

export class MockSigningProvider implements SigningProvider {
  async sign(input: { irn: string; scenario: NRSScenario }) {
    if (["signing_failed", "certificate_expired"].includes(input.scenario)) {
      return {
        label: "SIMULATED" as const,
        signature: null,
        error:
          input.scenario === "certificate_expired"
            ? "Test certificate expired"
            : "Mock signing failed",
      };
    }
    let hash = 0;
    for (const char of input.irn) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
    return {
      label: "SIMULATED" as const,
      signature: `MOCK-SIGNATURE-${hash.toString(16).padStart(8, "0")}`,
      error: null,
    };
  }
}

export class MockNRSProvider implements NRSProvider {
  readonly providerType = "mock" as const;

  async registerTaxpayer(input: {
    name: string;
    tin: string;
    scenario: NRSScenario;
  }) {
    const rejected = input.scenario === "taxpayer_registration_rejected";
    return {
      label: "SIMULATED" as const,
      scenario: input.scenario,
      status: rejected ? ("rejected" as const) : ("accepted" as const),
      data: {
        taxpayerReference: `TEST-TAX-${stableSuffix(`${input.name}-${input.tin}`)}`,
        serviceId: rejected
          ? null
          : `TEST-SVC-${stableSuffix(`${input.name}-${input.tin}`)}`,
      },
    };
  }

  async validateInvoice(input: { invoiceId: string; scenario: NRSScenario }) {
    const failed = input.scenario === "invoice_validation_failed";
    return {
      label: "SIMULATED" as const,
      scenario: input.scenario,
      status: failed ? ("rejected" as const) : ("accepted" as const),
      data: {
        errors: failed ? ["Deterministic mock invoice validation failure"] : [],
      },
    };
  }

  async generateIRN(input: { invoiceNumber: string }) {
    const irn = `TEST-IRN-${stableSuffix(input.invoiceNumber)}-${input.invoiceNumber.slice(-6)}`;
    return {
      label: "SIMULATED" as const,
      scenario: "irn_generation_success" as const,
      status: "accepted" as const,
      data: { irn, serviceId: `TEST-SVC-${stableSuffix(input.invoiceNumber)}` },
    };
  }

  async submitInvoice(input: { irn: string; scenario: NRSScenario }) {
    if (input.scenario === "submission_timeout") {
      return {
        label: "SIMULATED" as const,
        scenario: input.scenario,
        status: "timeout" as const,
        data: { qr: null },
      };
    }
    if (
      ["submission_rejected", "duplicate_submission"].includes(input.scenario)
    ) {
      return {
        label: "SIMULATED" as const,
        scenario: input.scenario,
        status: "rejected" as const,
        data: { qr: null },
      };
    }
    return {
      label: "SIMULATED" as const,
      scenario: input.scenario,
      status: "accepted" as const,
      data: { qr: `SIMULATED://NRS-QR/${encodeURIComponent(input.irn)}` },
    };
  }

  async getStatus(input: { irn: string }) {
    return {
      label: "SIMULATED" as const,
      scenario: "webhook_received" as const,
      status: "accepted" as const,
      data: { providerStatus: `SIMULATED_ACCEPTED:${input.irn}` },
    };
  }
}

export class RealNRSProvider implements NRSProvider {
  readonly providerType = "real" as const;

  private disabled(): never {
    throw new Error(
      "RealNRSProvider is disabled until official credentials, contract, approval and transmission arrangement are verified.",
    );
  }

  async registerTaxpayer(_input: {
    name: string;
    tin: string;
    scenario: NRSScenario;
  }): Promise<never> {
    return this.disabled();
  }
  async validateInvoice(_input: {
    invoiceId: string;
    scenario: NRSScenario;
  }): Promise<never> {
    return this.disabled();
  }
  async generateIRN(_input: { invoiceNumber: string }): Promise<never> {
    return this.disabled();
  }
  async submitInvoice(_input: {
    irn: string;
    scenario: NRSScenario;
  }): Promise<never> {
    return this.disabled();
  }
  async getStatus(_input: { irn: string }): Promise<never> {
    return this.disabled();
  }
}

export function reconcileTotals(
  subtotal: number,
  tax: number,
  discount: number,
  grand: number,
) {
  const expected =
    Math.round((subtotal + tax - discount + Number.EPSILON) * 100) / 100;
  const actual = Math.round((grand + Number.EPSILON) * 100) / 100;
  return { valid: expected === actual, expected, actual };
}

export function stableSuffix(value: string) {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16).padStart(8, "0").toUpperCase();
}

export interface NRSInvoiceValidationInput {
  customerId: string | null;
  invoiceNumber: string;
  currency: string;
  subtotal: number;
  tax: number;
  discount: number;
  grand: number;
  lines: Array<{ description?: string | null; quantity: number }>;
}

export function validateNRSInvoice(input: NRSInvoiceValidationInput) {
  const findings: string[] = [];
  if (!input.customerId) findings.push("Customer is required");
  if (!input.invoiceNumber.trim()) findings.push("Invoice number is required");
  if (input.currency !== "NGN") findings.push("Invoice currency must be NGN");
  if (!input.lines.length)
    findings.push("At least one invoice line is required");
  for (const line of input.lines) {
    if (!line.description?.trim())
      findings.push("Invoice line description is required");
    if (!Number.isFinite(line.quantity) || line.quantity <= 0)
      findings.push("Invoice line quantity must be positive");
  }
  const totals = reconcileTotals(
    input.subtotal,
    input.tax,
    input.discount,
    input.grand,
  );
  if (!totals.valid) findings.push("Invoice totals do not reconcile");
  return { valid: findings.length === 0, findings, totals };
}

export function generateTestIRN(businessId: string, invoiceNumber: string) {
  return `TEST-IRN-${stableSuffix(`${businessId}-${invoiceNumber}`)}-${invoiceNumber.slice(-6)}`;
}
