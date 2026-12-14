import { describe, expect, it } from "vitest";
import {
  MockNRSProvider,
  MockSigningProvider,
  RealNRSProvider,
  reconcileTotals,
  validateNRSInvoice,
  generateTestIRN,
} from "./nrsSimulation";

describe("Mock NRS provider", () => {
  it("returns deterministic taxpayer registration and test Service ID", async () => {
    const provider = new MockNRSProvider();
    const first = await provider.registerTaxpayer({
      name: "Test",
      tin: "TIN-1",
      scenario: "taxpayer_registration_success",
    });
    const second = await provider.registerTaxpayer({
      name: "Test",
      tin: "TIN-1",
      scenario: "taxpayer_registration_success",
    });
    expect(first).toEqual(second);
    expect(first.data.serviceId).toMatch(/^TEST-SVC-/);
  });

  it("rejects invalid invoice scenarios deterministically", async () => {
    const provider = new MockNRSProvider();
    const result = await provider.validateInvoice({
      invoiceId: "invoice-1",
      scenario: "invoice_validation_failed",
    });
    expect(result.status).toBe("rejected");
    expect(result.data.errors).not.toHaveLength(0);
  });

  it("protects duplicate submissions", async () => {
    const provider = new MockNRSProvider();
    const result = await provider.submitInvoice({
      irn: "TEST-IRN-1",
      scenario: "duplicate_submission",
    });
    expect(result.status).toBe("rejected");
  });

  it("handles timeout and retry as separate deterministic outcomes", async () => {
    const provider = new MockNRSProvider();
    const timeout = await provider.submitInvoice({
      irn: "TEST-IRN-2",
      scenario: "submission_timeout",
    });
    const retry = await provider.submitInvoice({
      irn: "TEST-IRN-2",
      scenario: "retry_success",
    });
    expect(timeout.status).toBe("timeout");
    expect(retry.status).toBe("accepted");
  });

  it("generates clearly labelled test QR and IRN", async () => {
    const provider = new MockNRSProvider();
    const irn = await provider.generateIRN({
      invoiceNumber: "TEST-INV-000001",
    });
    const submission = await provider.submitInvoice({
      irn: irn.data.irn,
      scenario: "submission_accepted",
    });
    expect(irn.data.irn).toMatch(/^TEST-IRN-/);
    expect(submission.data.qr).toContain("SIMULATED://NRS-QR/");
  });

  it("detects tax and monetary reconciliation errors", () => {
    expect(reconcileTotals(100000, 7500, 0, 107500)).toEqual({
      valid: true,
      expected: 107500,
      actual: 107500,
    });
    expect(reconcileTotals(100000, 7500, 0, 108000).valid).toBe(false);
  });

  it("validates NRS invoice compliance", async () => {
    const provider = new MockNRSProvider();
    const valid = await provider.validateInvoice({
      invoiceId: "invoice-1",
      scenario: "invoice_validation_success",
    });
    const invalid = await provider.validateInvoice({
      invoiceId: "invoice-2",
      scenario: "invoice_validation_failed",
    });
    expect(valid.status).toBe("accepted");
    expect(invalid.status).toBe("rejected");
    expect(invalid.data.errors).not.toHaveLength(0);
  });

  it("validates required invoice fields and NGN totals", () => {
    const valid = validateNRSInvoice({
      customerId: "customer-1",
      invoiceNumber: "INV-000001",
      currency: "NGN",
      subtotal: 100000,
      tax: 7500,
      discount: 0,
      grand: 107500,
      lines: [{ description: "Engineering service", quantity: 1 }],
    });
    expect(valid.valid).toBe(true);

    const invalid = validateNRSInvoice({
      customerId: null,
      invoiceNumber: "",
      currency: "USD",
      subtotal: 100000,
      tax: 7500,
      discount: 0,
      grand: 108000,
      lines: [{ description: "", quantity: 0 }],
    });
    expect(invalid.valid).toBe(false);
    expect(invalid.findings.length).toBeGreaterThanOrEqual(5);
  });

  it("generates deterministic test IRNs", () => {
    const first = generateTestIRN("business-1", "TEST-INV-000001");
    const second = generateTestIRN("business-1", "TEST-INV-000001");
    expect(first).toBe(second);
    expect(first).toMatch(/^TEST-IRN-[A-Z0-9]+-000001$/);
  });

  it("uses test-only signing and detects signing failures", async () => {
    const signing = new MockSigningProvider();
    const success = await signing.sign({
      irn: "TEST-IRN-1",
      scenario: "signing_success",
    });
    const failure = await signing.sign({
      irn: "TEST-IRN-1",
      scenario: "signing_failed",
    });
    const expired = await signing.sign({
      irn: "TEST-IRN-1",
      scenario: "certificate_expired",
    });
    expect(success.signature).toMatch(/^MOCK-SIGNATURE-/);
    expect(failure.error).toBe("Mock signing failed");
    expect(expired.error).toBe("Test certificate expired");
  });

  it("blocks the real provider", async () => {
    const provider = new RealNRSProvider();
    await expect(
      provider.submitInvoice({ irn: "x", scenario: "submission_accepted" }),
    ).rejects.toThrow("disabled");
  });
});
