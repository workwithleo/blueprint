import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

type Environment = "development" | "simulation" | "official_nrs";
type Scenario =
  | "taxpayer_registration_success"
  | "taxpayer_registration_rejected"
  | "invoice_validation_success"
  | "invoice_validation_failed"
  | "irn_generation_success"
  | "signing_success"
  | "signing_failed"
  | "certificate_expired"
  | "submission_accepted"
  | "submission_rejected"
  | "submission_timeout"
  | "duplicate_submission"
  | "webhook_received"
  | "retry_success";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

function hashId(value: string) {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16).padStart(8, "0").toUpperCase();
}

function roundMoney(value: number) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS")
    return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const url = Deno.env.get("SUPABASE_URL") ?? "";
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY") ?? "";
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  if (!url || !anonKey || !serviceKey)
    return json({ error: "Server configuration missing" }, 500);

  const authHeader = req.headers.get("Authorization") ?? "";
  if (!authHeader.startsWith("Bearer "))
    return json({ error: "Authentication required" }, 401);

  const userClient = createClient(url, anonKey, {
    global: { headers: { Authorization: authHeader } },
  });
  const { data: auth, error: authError } = await userClient.auth.getUser();
  if (authError || !auth?.user)
    return json({ error: "Authentication required" }, 401);

  const admin = createClient(url, serviceKey);
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return json({ error: "Invalid JSON" }, 400);
  }

  const action = String(body.action ?? "");
  const businessId = String(body.business_id ?? "");
  if (!businessId) return json({ error: "business_id is required" }, 400);

  const { data: member, error: memberError } = await admin
    .from("business_members")
    .select("role,status")
    .eq("business_id", businessId)
    .eq("user_id", auth.user.id)
    .eq("status", "active")
    .maybeSingle();
  if (memberError) return json({ error: "Membership lookup failed" }, 500);
  if (!member || !["owner", "admin"].includes(member.role)) {
    return json({ error: "Not authorized to manage this business" }, 403);
  }

  const { data: settings } = await admin
    .from("nrs_integration_settings")
    .select("*")
    .eq("business_id", businessId)
    .maybeSingle();
  const environment = (settings?.environment ?? "simulation") as Environment;
  if (environment === "official_nrs") {
    if (
      !settings?.is_official_authorized ||
      settings.provider_type !== "real"
    ) {
      return json(
        {
          error:
            "Official NRS mode is blocked until configuration is verified and authorised",
        },
        409,
      );
    }
  }

  async function audit(
    submissionId: string | null,
    eventType: string,
    details: Record<string, unknown>,
  ) {
    await admin.from("nrs_audit_events").insert({
      business_id: businessId,
      submission_id: submissionId,
      environment,
      provider_type: environment === "official_nrs" ? "real" : "mock",
      event_type: eventType,
      is_simulated: environment !== "official_nrs",
      actor_user_id: auth.user.id,
      details: {
        label: environment === "official_nrs" ? "OFFICIAL" : "SIMULATED",
        ...details,
      },
    });
  }

  if (action === "register_taxpayer") {
    if (environment === "official_nrs")
      return json(
        {
          error:
            "Official taxpayer registration is not available in this simulation",
        },
        409,
      );
    const name = String(body.name ?? "").trim();
    const tin = String(body.tin ?? "").trim();
    const scenario = (body.scenario ??
      "taxpayer_registration_success") as Scenario;
    if (name.length < 1 || tin.length < 3)
      return json({ error: "Name and TIN are required" }, 400);

    const accepted = scenario !== "taxpayer_registration_rejected";
    const simulatedResponse = {
      label: "SIMULATED",
      outcome: accepted ? "registered" : "rejected",
      message: accepted
        ? "Test taxpayer registered in the mock NRS environment"
        : "Test registration rejected deterministically",
      taxpayerReference: `TEST-TAX-${hashId(`${businessId}-${tin}`)}`,
    };
    const { data: taxpayer, error } = await admin
      .from("nrs_test_taxpayers")
      .insert({
        business_id: businessId,
        name,
        tin,
        rc_number: body.rc_number ? String(body.rc_number) : null,
        address: body.address ? String(body.address) : null,
        registration_status: accepted ? "registered" : "rejected",
        environment,
        is_simulated: true,
        simulated_response: simulatedResponse,
      })
      .select("*")
      .single();
    if (error) return json({ error: error.message }, 400);

    let serviceId: string | null = null;
    if (accepted) {
      serviceId = `TEST-SVC-${hashId(`${businessId}-${tin}`)}`;
      await admin.from("nrs_test_service_ids").insert({
        business_id: businessId,
        taxpayer_id: taxpayer.id,
        service_id: serviceId,
        environment,
        is_simulated: true,
      });
    }
    await audit(
      null,
      `mock.taxpayer_registration.${accepted ? "success" : "rejected"}`,
      { scenario, taxpayer_id: taxpayer.id, service_id: serviceId },
    );
    return json({
      ...taxpayer,
      test_service_id: serviceId,
      label: "SIMULATED",
    });
  }

  if (action === "create_test_invoice") {
    if (environment === "official_nrs")
      return json(
        { error: "Test invoices cannot be created in official mode" },
        409,
      );
    const customerId = String(body.customer_id ?? "");
    const { data: customer } = await admin
      .from("customers")
      .select("id")
      .eq("id", customerId)
      .eq("business_id", businessId)
      .maybeSingle();
    if (!customer)
      return json({ error: "Select a valid business customer" }, 400);

    const invoiceCount = await admin
      .from("invoices")
      .select("id", { count: "exact", head: true })
      .eq("business_id", businessId);
    const count = invoiceCount.count ?? 0;
    const invoiceNumber = `TEST-INV-${String(count + 1).padStart(6, "0")}`;
    const quantity = 1;
    const unitPrice = roundMoney(Math.max(0, Number(body.amount ?? 100000)));
    const taxRate = 7.5;
    const taxAmount = roundMoney((unitPrice * taxRate) / 100);
    const grandTotal = roundMoney(unitPrice + taxAmount);

    const { data: invoice, error: invoiceError } = await admin
      .from("invoices")
      .insert({
        business_id: businessId,
        customer_id: customerId,
        invoice_number: invoiceNumber,
        currency: "NGN",
        subtotal: unitPrice,
        tax_total: taxAmount,
        discount_total: 0,
        grand_total: grandTotal,
        notes:
          "Engineering simulation invoice - not for official NRS submission",
      })
      .select("*")
      .single();
    if (invoiceError) return json({ error: invoiceError.message }, 400);

    const { error: itemError } = await admin.from("invoice_items").insert({
      invoice_id: invoice.id,
      business_id: businessId,
      description: String(body.description ?? "Simulated engineering service"),
      quantity,
      unit_price: unitPrice,
      tax_code: "VAT-NG-7.5",
      tax_rate: taxRate,
      line_subtotal: unitPrice,
      tax_amount: taxAmount,
      line_total: grandTotal,
    });
    if (itemError) return json({ error: itemError.message }, 400);
    await audit(null, "invoice.test_created", {
      label: "SIMULATED",
      invoice_id: invoice.id,
      invoice_number: invoiceNumber,
    });
    return json({ label: "SIMULATED", invoice });
  }

  if (action === "run_simulation") {
    if (environment === "official_nrs")
      return json({ error: "Official transmission is blocked" }, 409);
    const invoiceId = String(body.invoice_id ?? "");
    const scenario = String(
      body.scenario ?? "invoice_validation_success",
    ) as Scenario;
    const allowed: Scenario[] = [
      "taxpayer_registration_success",
      "taxpayer_registration_rejected",
      "invoice_validation_success",
      "invoice_validation_failed",
      "irn_generation_success",
      "signing_success",
      "signing_failed",
      "certificate_expired",
      "submission_accepted",
      "submission_rejected",
      "submission_timeout",
      "duplicate_submission",
      "webhook_received",
      "retry_success",
    ];
    if (!allowed.includes(scenario))
      return json({ error: "Unknown simulation scenario" }, 400);

    const { data: invoice } = await admin
      .from("invoices")
      .select("*, customers(*), invoice_items(*)")
      .eq("id", invoiceId)
      .eq("business_id", businessId)
      .maybeSingle();
    if (!invoice)
      return json({ error: "Invoice not found for this business" }, 404);

    const { data: taxpayer } = await admin
      .from("nrs_test_taxpayers")
      .select("*")
      .eq("business_id", businessId)
      .eq("environment", environment)
      .eq("registration_status", "registered")
      .limit(1)
      .maybeSingle();
    const { data: service } = taxpayer
      ? await admin
          .from("nrs_test_service_ids")
          .select("*")
          .eq("business_id", businessId)
          .eq("taxpayer_id", taxpayer.id)
          .eq("active", true)
          .limit(1)
          .maybeSingle()
      : { data: null };

    const existing = await admin
      .from("nrs_submissions")
      .select("id")
      .eq("business_id", businessId)
      .eq("invoice_id", invoiceId)
      .eq("status", "accepted")
      .limit(1)
      .maybeSingle();

    const validationErrors: string[] = [];
    if (!taxpayer)
      validationErrors.push("A registered test taxpayer is required");
    if (!service) validationErrors.push("A test Service ID is required");
    if (!invoice.customer_id) validationErrors.push("Customer is required");
    if (!invoice.invoice_number?.trim())
      validationErrors.push("Invoice number is required");
    if (!["380", "381", "384", "388", "389"].includes(invoice.invoice_type_code ?? "380"))
      validationErrors.push("Unsupported UBL invoice type code");
    if (invoice.currency !== "NGN")
      validationErrors.push("Invoice currency must be NGN");
    if (invoice.tax_currency !== "NGN")
      validationErrors.push("Tax currency must be NGN");
    if (!invoice.issue_date)
      validationErrors.push("Issue date is required");
    if (
      Number(invoice.grand_total) !==
      roundMoney(
        Number(invoice.subtotal) +
          Number(invoice.tax_total) -
          Number(invoice.discount_total),
      )
    ) {
      validationErrors.push("Tax and monetary totals do not reconcile");
    }
    if (!invoice.invoice_items || invoice.invoice_items.length === 0)
      validationErrors.push("At least one invoice line is required");
    for (const line of invoice.invoice_items ?? []) {
      if (!String(line.description ?? "").trim())
        validationErrors.push("Invoice line description is required");
      if (Number(line.quantity) <= 0)
        validationErrors.push("Invoice line quantity must be positive");
      if (!line.unit_code)
        validationErrors.push("Invoice line unit code is required");
      if (!["S", "Z", "E", "G", "O"].includes(line.tax_category_code ?? "S"))
        validationErrors.push("Invoice line tax category code is invalid");
    }

    if (scenario === "invoice_validation_failed")
      validationErrors.push(
        "Deterministic scenario: mandatory invoice validation failed",
      );

    const canonical = {
      label: "SIMULATED",
      schema: "NRS-CANONICAL-TEST-v1",
      invoiceNumber: invoice.invoice_number,
      invoiceTypeCode: invoice.invoice_type_code ?? "380",
      issueDate: invoice.issue_date,
      dueDate: invoice.due_date,
      currency: invoice.currency,
      taxCurrency: invoice.tax_currency ?? "NGN",
      purchaseOrderReference: invoice.purchase_order_reference,
      buyerReference: invoice.buyer_reference,
      payment: {
        method: invoice.payment_method,
        reference: invoice.payment_reference,
      },
      supplier: { businessId, simulationTin: taxpayer?.tin ?? null },
      customer: {
        id: invoice.customer_id,
        name: (invoice.customers as { name?: string } | null)?.name ?? null,
        taxIdentificationNumber: (invoice.customers as { tax_identification_number?: string } | null)?.tax_identification_number ?? null,
        address: (invoice.customers as { address?: string } | null)?.address ?? null,
        country: (invoice.customers as { country?: string } | null)?.country ?? null,
      },
      totals: {
        subtotal: Number(invoice.subtotal),
        tax: Number(invoice.tax_total),
        discount: Number(invoice.discount_total),
        grand: Number(invoice.grand_total),
      },
      lines: invoice.invoice_items,
    };

    const testIrn = `TEST-IRN-${hashId(`${businessId}-${invoice.invoice_number}`)}-${String(invoice.invoice_number).slice(-6)}`;
    const testQr = `SIMULATED://NRS-QR/${encodeURIComponent(testIrn)}`;

    let status = validationErrors.length ? "rejected" : "normalized";
    let responsePayload: Record<string, unknown> = {
      label: "SIMULATED",
      scenario,
      environment,
      outcome: "pending",
    };

    const signingFailed =
      scenario === "signing_failed" || scenario === "certificate_expired";
    if (!validationErrors.length && signingFailed) {
      status = "failed";
      validationErrors.push(
        scenario === "certificate_expired"
          ? "Deterministic scenario: test signing certificate expired"
          : "Deterministic scenario: mock signing failed",
      );
    }

    if (!validationErrors.length && scenario === "submission_rejected")
      status = "rejected";
    if (!validationErrors.length && scenario === "submission_timeout")
      status = "timeout";
    if (
      !validationErrors.length &&
      scenario === "duplicate_submission" &&
      existing.data
    )
      status = "rejected";
    if (
      !validationErrors.length &&
      [
        "submission_accepted",
        "irn_generation_success",
        "signing_success",
        "retry_success",
        "invoice_validation_success",
        "webhook_received",
      ].includes(scenario)
    )
      status = "accepted";

    if (status === "accepted") {
      responsePayload = {
        label: "SIMULATED",
        scenario,
        environment,
        outcome: "accepted",
        irn: testIrn,
        message: "Mock accepted; not officially recognised by NRS",
        qr: testQr,
      };
    } else if (status === "rejected") {
      responsePayload = {
        label: "SIMULATED",
        scenario,
        environment,
        outcome: "rejected",
        errors: validationErrors,
        message: "Mock rejection; not an official NRS response",
      };
    } else if (status === "timeout") {
      responsePayload = {
        label: "SIMULATED",
        scenario,
        environment,
        outcome: "timeout",
        message: "Deterministic mock timeout; retry is available",
      };
    } else {
      responsePayload = {
        label: "SIMULATED",
        scenario,
        environment,
        outcome: "failed",
        errors: validationErrors,
        message: "Mock signing or validation failure",
      };
    }

    const { data: submission, error: submissionError } = await admin
      .from("nrs_submissions")
      .insert({
        business_id: businessId,
        invoice_id: invoiceId,
        taxpayer_id: taxpayer?.id ?? null,
        environment,
        provider_type: "mock",
        scenario,
        status,
        is_simulated: true,
        irn: validationErrors.length ? null : testIrn,
        service_id: service?.service_id ?? null,
        canonical_payload: canonical,
        ubl_payload: {
          label: "SIMULATED",
          root: "UBLInvoice",
          version: "TEST-2.1",
          id: invoice.invoice_number,
          issueDate: invoice.issue_date,
          documentCurrencyCode: invoice.currency,
          accountingSupplierParty: {
            partyIdentification: { tin: taxpayer?.tin ?? null },
          },
          accountingCustomerParty: {
            partyIdentification: {
              id: invoice.customer_id,
              tin: (invoice.customers as { tax_identification_number?: string } | null)?.tax_identification_number ?? null,
            },
            partyName: (invoice.customers as { name?: string } | null)?.name ?? null,
            postalAddress: {
              address: (invoice.customers as { address?: string } | null)?.address ?? null,
              country: (invoice.customers as { country?: string } | null)?.country ?? null,
            },
          },
          invoiceLines: (invoice.invoice_items ?? []).map(
            (line: Record<string, unknown>) => ({
              id: line.id,
              invoicedQuantity: line.quantity,
              unitCode: line.unit_code,
              lineExtensionAmount: line.line_subtotal,
              item: {
                description: line.description,
                sellersItemIdentification: line.item_code ?? line.catalogue_item_id,
              },
              tax: {
                taxScheme: "VAT-NG",
                categoryCode: line.tax_category_code,
                percent: line.tax_rate,
                taxAmount: line.tax_amount,
              },
            }),
          ),
          taxTotal: { taxAmount: Number(invoice.tax_total) },
          legalMonetaryTotal: {
            lineExtensionAmount: Number(invoice.subtotal),
            allowanceTotalAmount: Number(invoice.discount_total),
            payableAmount: Number(invoice.grand_total),
          },
          irn: testIrn,
        },
        validation_errors: validationErrors,
        signed_payload: signingFailed
          ? null
          : {
              label: "SIMULATED",
              standard: "JAdES",
              profile: "TEST-ONLY-JAdES-B-B",
              algorithm: "TEST-ONLY-SHA256",
              signature: `MOCK-SIGNATURE-${hashId(testIrn)}`,
              signedProperties: {
                signingTime: new Date().toISOString(),
                contentTimestampsIncluded: true,
                x509CertificateInfoIncluded: false,
              },
              warning:
                "Not a legal signature and not accepted for official NRS submission",
            },
        simulated_response: responsePayload,
        test_qr: status === "accepted" ? testQr : null,
        attempt_count: 1,
        submitted_at:
          status === "accepted" || status === "rejected" || status === "timeout"
            ? new Date().toISOString()
            : null,
        accepted_at: status === "accepted" ? new Date().toISOString() : null,
      })
      .select("*")
      .single();
    if (submissionError) return json({ error: submissionError.message }, 400);

    await admin.from("nrs_submission_attempts").insert({
      submission_id: submission.id,
      business_id: businessId,
      attempt_number: 1,
      phase: "full_simulation_pipeline",
      status,
      is_simulated: true,
      request_payload: canonical,
      response_payload: responsePayload,
      validation_errors: validationErrors,
      started_at: new Date().toISOString(),
      completed_at: new Date().toISOString(),
    });

    await admin
      .from("invoices")
      .update({
        status:
          status === "accepted"
            ? "accepted"
            : status === "rejected"
              ? "rejected"
              : "failed",
      })
      .eq("id", invoiceId)
      .eq("business_id", businessId);
    await audit(submission.id, `mock.submission.${status}`, {
      scenario,
      irn: submission.irn,
      test_qr: submission.test_qr,
      validation_errors: validationErrors,
    });

    if (scenario === "webhook_received") {
      await audit(submission.id, "mock.webhook.received", {
        response: responsePayload,
      });
    }

    return json({ label: "SIMULATED", submission });
  }

  if (action === "retry_submission") {
    const submissionId = String(body.submission_id ?? "");
    const { data: old } = await admin
      .from("nrs_submissions")
      .select("*")
      .eq("id", submissionId)
      .eq("business_id", businessId)
      .maybeSingle();
    if (!old) return json({ error: "Submission not found" }, 404);

    const scenario: Scenario =
      old.scenario === "submission_timeout" ? "retry_success" : "retry_success";
    const retryCount = old.attempt_count + 1;
    const responsePayload = {
      label: "SIMULATED",
      scenario,
      environment,
      outcome: "accepted",
      irn: old.irn,
      message:
        "Deterministic mock retry accepted; not officially recognised by NRS",
    };
    const { error: updateError } = await admin
      .from("nrs_submissions")
      .update({
        status: "accepted",
        scenario,
        attempt_count: retryCount,
        irn: old.irn,
        simulated_response: responsePayload,
        accepted_at: new Date().toISOString(),
      })
      .eq("id", submissionId)
      .eq("business_id", businessId);
    if (updateError) return json({ error: updateError.message }, 400);

    await admin.from("nrs_submission_attempts").insert({
      submission_id: submissionId,
      business_id: businessId,
      attempt_number: retryCount,
      phase: "mock_retry",
      status: "accepted",
      is_simulated: true,
      request_payload: old.canonical_payload,
      response_payload: responsePayload,
      validation_errors: [],
      started_at: new Date().toISOString(),
      completed_at: new Date().toISOString(),
    });
    await audit(submissionId, "mock.submission.retry_success", {
      retry_attempt: retryCount,
    });
    return json({
      label: "SIMULATED",
      submission_id: submissionId,
      status: "accepted",
      irn: old.irn,
      retry_count: retryCount,
    });
  }

  if (action === "set_environment") {
    const environmentInput = String(
      body.environment ?? "simulation",
    ) as Environment;
    if (environmentInput === "official_nrs") {
      return json(
        {
          error:
            "Official NRS mode cannot be enabled without verified credentials, contract approval and authorised transmission arrangement",
        },
        409,
      );
    }
    if (!["development", "simulation"].includes(environmentInput))
      return json({ error: "Invalid environment" }, 400);
    const { error } = await admin.from("nrs_integration_settings").upsert({
      business_id: businessId,
      environment: environmentInput,
      provider_type: "mock",
      is_official_authorized: false,
      official_config_verified_at: null,
      settings: { officialEnabled: false },
    });
    if (error) {
      return json({ error: error.message }, 400);
    }
    await audit(null, "integration.environment_changed", {
      environment: environmentInput,
    });
    return json({
      label: "SIMULATED",
      environment: environmentInput,
      provider_type: "mock",
    });
  }

  if (action === "save_integration_connection") {
    const name = String(body.name ?? "").trim();
    if (!name) return json({ error: "Integration name is required" }, 400);
    const systemType = String(body.system_type ?? "custom_api");
    const authScheme = String(body.auth_scheme ?? "oauth2");
    if (!["erp", "accounting", "pos", "custom_api"].includes(systemType))
      return json({ error: "Invalid system type" }, 400);
    if (!["oauth2", "api_key", "none"].includes(authScheme))
      return json({ error: "Invalid authentication scheme" }, 400);
    const secretRef = String(body.oauth_secret_ref ?? "").trim();
    if (secretRef.toLowerCase().startsWith("bearer "))
      return json({ error: "Never send credential values; store them in a vault or KMS" }, 400);
    const baseUrl = String(body.base_url ?? "").trim();
    if (baseUrl && !/^https:\/\//i.test(baseUrl))
      return json({ error: "Integration URLs must use HTTPS" }, 400);

    const { data: connection, error } = await admin
      .from("nrs_integration_connections")
      .insert({
        business_id: businessId,
        name,
        system_type: systemType,
        base_url: baseUrl || null,
        auth_scheme: authScheme,
        oauth_client_id: body.oauth_client_id ? String(body.oauth_client_id).trim() : null,
        oauth_secret_ref: secretRef || null,
        tls_required: body.tls_required !== false,
        ndpr_enabled: body.ndpr_enabled !== false,
        status: "configured",
        settings: { source: "technical-compliance" },
      })
      .select("*")
      .single();
    if (error) return json({ error: error.message }, 400);
    await audit(null, "integration.connection_configured", {
      connection_id: connection.id,
      system_type: systemType,
      auth_scheme: authScheme,
      secret_value_stored: false,
    });
    return json({ label: "SIMULATED", connection });
  }

  if (action === "save_code_mapping") {
    const sourceType = String(body.source_type ?? "");
    const sourceCode = String(body.source_code ?? "").trim();
    const nrsCode = String(body.nrs_code ?? "").trim();
    if (!["tax", "product", "service", "invoice_field", "unit", "currency"].includes(sourceType))
      return json({ error: "Invalid mapping source type" }, 400);
    if (!sourceCode || !nrsCode)
      return json({ error: "Source code and NRS code are required" }, 400);

    const { data: mapping, error } = await admin
      .from("nrs_code_mappings")
      .upsert({
        business_id: businessId,
        source_type: sourceType,
        source_code: sourceCode,
        nrs_code: nrsCode,
        nrs_description: body.nrs_description ? String(body.nrs_description).trim() : null,
        active: true,
      }, { onConflict: "business_id,source_type,source_code" })
      .select("*")
      .single();
    if (error) return json({ error: error.message }, 400);
    await audit(null, "schema.code_mapping_saved", {
      source_type: sourceType,
      source_code: sourceCode,
      nrs_code: nrsCode,
    });
    return json({ label: "SIMULATED", mapping });
  }

  if (action === "run_compliance_check") {
    const invoiceId = String(body.invoice_id ?? "");
    const { data: invoice } = await admin
      .from("invoices")
      .select("*, invoice_items(*)")
      .eq("id", invoiceId)
      .eq("business_id", businessId)
      .maybeSingle();
    if (!invoice)
      return json({ error: "Invoice not found for this business" }, 404);

    const findings: string[] = [];
    if (!invoice.customer_id) findings.push("Customer reference is missing");
    if (!invoice.invoice_items?.length)
      findings.push("At least one invoice line is required");
    if (Number(invoice.grand_total) !== roundMoney(Number(invoice.subtotal) + Number(invoice.tax_total) - Number(invoice.discount_total)))
      findings.push("Invoice totals do not reconcile");
    for (const line of invoice.invoice_items ?? []) {
      if (!String(line.description ?? "").trim())
        findings.push("Invoice line description is missing");
      if (Number(line.quantity) <= 0)
        findings.push("Invoice line quantity must be positive");
    }

    const status = findings.length ? "failed" : "passed";
    const { data: check, error } = await admin
      .from("nrs_compliance_checks")
      .insert({
        business_id: businessId,
        invoice_id: invoiceId,
        check_type: "schema",
        status,
        findings,
        environment,
        is_simulated: true,
      })
      .select("*")
      .single();
    if (error) return json({ error: error.message }, 400);
    await audit(null, `compliance.schema_check.${status}`, {
      invoice_id: invoiceId,
      findings,
      is_simulated: true,
    });
    return json({ label: "SIMULATED", check });
  }

  return json({ error: "Unknown action" }, 400);
});
