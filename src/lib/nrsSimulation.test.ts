import { describe, expect, it } from "vitest";
import {
  MockNRSProvider,
  MockSigningProvider,
  RealNRSProvider,
  reconcileTotals,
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
