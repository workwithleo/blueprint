import { useCallback, useEffect, useState } from "react";
import { FlaskConical, RefreshCw, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useTenant } from "@/features/workspaces/TenantContext";
import { supabase } from "@/lib/supabase";
import type {
  Customer,
  NRSAuditEvent,
  NRSComplianceCheck,
  NRSIntegrationConnection,
  NRSCodeMapping,
  NRSIntegrationSettings,
  NRSScenario,
  NRSSubmission,
  NRSTestServiceId,
  NRSTestTaxpayer,
} from "@/types/database";

const scenarios: NRSScenario[] = [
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

export function NRSSimulationPage() {
  const { activeBusiness } = useTenant();
  const [settings, setSettings] = useState<NRSIntegrationSettings | null>(null);
  const [taxpayers, setTaxpayers] = useState<NRSTestTaxpayer[]>([]);
  const [services, setServices] = useState<NRSTestServiceId[]>([]);
  const [submissions, setSubmissions] = useState<NRSSubmission[]>([]);
  const [auditEvents, setAuditEvents] = useState<NRSAuditEvent[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [connections, setConnections] = useState<NRSIntegrationConnection[]>(
    [],
  );
  const [mappings, setMappings] = useState<NRSCodeMapping[]>([]);
  const [complianceChecks, setComplianceChecks] = useState<
    NRSComplianceCheck[]
  >([]);
  const [selectedSubmission, setSelectedSubmission] =
    useState<NRSSubmission | null>(null);
  const [scenario, setScenario] = useState<NRSScenario>("submission_accepted");
  const [customerId, setCustomerId] = useState("");
  const [amount, setAmount] = useState("100000");
  const [taxpayerName, setTaxpayerName] = useState("Test Engineering Taxpayer");
  const [taxpayerTin, setTaxpayerTin] = useState("TEST-TIN-0001");
  const [invoiceId, setInvoiceId] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [connectionName, setConnectionName] = useState("");
  const [connectionType, setConnectionType] = useState<
    "erp" | "accounting" | "pos" | "custom_api"
  >("erp");
  const [baseUrl, setBaseUrl] = useState("");
  const [clientId, setClientId] = useState("");
  const [secretRef, setSecretRef] = useState("");
  const [mappingSourceType, setMappingSourceType] = useState<
    "tax" | "product" | "service" | "invoice_field" | "unit" | "currency"
  >("tax");
  const [mappingSourceCode, setMappingSourceCode] = useState("VAT-NG-7.5");
  const [mappingNrsCode, setMappingNrsCode] = useState("NRS-VAT-STANDARD");

  const load = useCallback(async () => {
    if (!activeBusiness) return;
    const [
      settingsRes,
      taxpayerRes,
      serviceRes,
      submissionRes,
      auditRes,
      customerRes,
      connectionRes,
      mappingRes,
      complianceRes,
    ] = await Promise.all([
      supabase
        .from("nrs_integration_settings")
        .select("*")
        .eq("business_id", activeBusiness.id)
        .maybeSingle(),
      supabase
        .from("nrs_test_taxpayers")
        .select("*")
        .eq("business_id", activeBusiness.id)
        .order("created_at", { ascending: false }),
      supabase
        .from("nrs_test_service_ids")
        .select("*")
        .eq("business_id", activeBusiness.id)
        .order("created_at", { ascending: false }),
      supabase
        .from("nrs_submissions")
        .select("*")
        .eq("business_id", activeBusiness.id)
        .order("created_at", { ascending: false })
        .limit(100),
      supabase
        .from("nrs_audit_events")
        .select("*")
        .eq("business_id", activeBusiness.id)
        .order("created_at", { ascending: false })
        .limit(25),
      supabase
        .from("customers")
        .select("*")
        .eq("business_id", activeBusiness.id)
        .eq("status", "active"),
      supabase
        .from("nrs_integration_connections")
        .select("*")
        .eq("business_id", activeBusiness.id)
        .order("created_at", { ascending: false }),
      supabase
        .from("nrs_code_mappings")
        .select("*")
        .eq("business_id", activeBusiness.id)
        .order("created_at", { ascending: false }),
      supabase
        .from("nrs_compliance_checks")
        .select("*")
        .eq("business_id", activeBusiness.id)
        .order("created_at", { ascending: false }),
    ]);
    setSettings(settingsRes.data as NRSIntegrationSettings | null);
    setTaxpayers((taxpayerRes.data ?? []) as NRSTestTaxpayer[]);
    setServices((serviceRes.data ?? []) as NRSTestServiceId[]);
    setSubmissions((submissionRes.data ?? []) as NRSSubmission[]);
    setAuditEvents((auditRes.data ?? []) as NRSAuditEvent[]);
    const rows = (customerRes.data ?? []) as Customer[];
    setCustomers(rows);
    if (!customerId && rows[0]) setCustomerId(rows[0].id);
    setConnections((connectionRes.data ?? []) as NRSIntegrationConnection[]);
    setMappings((mappingRes.data ?? []) as NRSCodeMapping[]);
    setComplianceChecks((complianceRes.data ?? []) as NRSComplianceCheck[]);
  }, [activeBusiness, customerId]);

  useEffect(() => {
    void load();
  }, [load]);

  async function invoke(action: string, extra: Record<string, unknown> = {}) {
    if (!activeBusiness) return;
    setBusy(true);
    setMessage("");
    const { data: sessionData } = await supabase.auth.getSession();
    const accessToken = sessionData.session?.access_token;
    if (!accessToken) {
      setBusy(false);
      setMessage("Authentication required");
      return null;
    }

    const response = await fetch(
      `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/nrs-simulation`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
          apikey: import.meta.env.VITE_SUPABASE_ANON_KEY,
        },
        body: JSON.stringify({
          action,
          business_id: activeBusiness.id,
          ...extra,
        }),
      },
    );

    const payload = (await response.json().catch(() => null)) as {
      label?: string;
      error?: string;
      invoice?: { id?: string };
      submission_id?: string;
      status?: string;
      irn?: string;
      retry_count?: number;
      [key: string]: unknown;
    } | null;
    setBusy(false);

    if (!response.ok) {
      setMessage(
        payload?.error ?? `NRS simulation request failed (${response.status})`,
      );
      return null;
    }

    const data = payload;

    setMessage(
      data?.label
        ? `${data.label}: operation completed`
        : "Operation completed",
    );
    await load();
    return data;
  }

  async function registerTaxpayer() {
    await invoke("register_taxpayer", {
      name: taxpayerName,
      tin: taxpayerTin,
      scenario:
        scenario === "taxpayer_registration_rejected"
          ? "taxpayer_registration_rejected"
          : "taxpayer_registration_success",
    });
  }

  async function createTestInvoice() {
    if (!customerId) {
      setMessage("Add or select a customer first");
      return;
    }
    const data = await invoke("create_test_invoice", {
      customer_id: customerId,
      amount: Number(amount),
      description: "Simulated engineering service",
    });
    if (data?.invoice?.id) setInvoiceId(data.invoice.id as string);
  }

  async function runSimulation() {
    let targetInvoiceId = invoiceId;
    if (!targetInvoiceId) {
      if (!customerId) {
        setMessage("Add or select a customer first");
        return;
      }
      setBusy(true);
      const created = await invoke("create_test_invoice", {
        customer_id: customerId,
        amount: Number(amount),
        description: "Simulated engineering service",
      });
      targetInvoiceId = (created?.invoice?.id as string | undefined) ?? "";
      if (!targetInvoiceId) return;
      setInvoiceId(targetInvoiceId);
    }
    await invoke("run_simulation", { invoice_id: targetInvoiceId, scenario });
  }

  async function setEnvironment(environment: "development" | "simulation") {
    await invoke("set_environment", { environment });
  }

  async function retrySubmission(submissionId: string) {
    await invoke("retry_submission", { submission_id: submissionId });
  }

  async function saveConnection() {
    await invoke("save_integration_connection", {
      name: connectionName,
      system_type: connectionType,
      base_url: baseUrl,
      auth_scheme: "oauth2",
      oauth_client_id: clientId,
      oauth_secret_ref: secretRef,
      tls_required: true,
      ndpr_enabled: true,
    });
  }

  async function saveMapping() {
    await invoke("save_code_mapping", {
      source_type: mappingSourceType,
      source_code: mappingSourceCode,
      nrs_code: mappingNrsCode,
      nrs_description: "Business-to-NRS compliance mapping",
    });
  }

  async function runComplianceCheck() {
    if (!invoiceId) {
      setMessage(
        "Create or select a test invoice before running a compliance check",
      );
      return;
    }
    await invoke("run_compliance_check", { invoice_id: invoiceId });
  }

  const accepted = submissions.filter(
    (row) => row.status === "accepted",
  ).length;
  const rejected = submissions.filter(
    (row) => row.status === "rejected",
  ).length;
  const failed = submissions.filter((row) =>
    ["failed", "timeout"].includes(row.status),
  ).length;
  const validated = submissions.filter((row) => row.status !== "queued").length;

  if (!activeBusiness) {
    return (
      <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-amber-900">
        Select a business to open the NRS simulation environment.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="sticky top-0 z-30 -mx-4 -mt-4 flex items-center justify-between border-b border-amber-300 bg-amber-100 px-4 py-2 text-amber-950 md:-mx-8 md:-mt-8 md:px-8">
        <div className="flex items-center gap-2 font-bold">
          <FlaskConical className="h-4 w-4" /> SIMULATION MODE
        </div>
        <span className="text-xs">
          Engineering test only — not connected to or approved by NRS
        </span>
      </div>

      {message && (
        <div className="rounded-md border border-slate-200 bg-white p-3 text-sm">
          {message}
        </div>
      )}

      <div>
        <p className="text-sm font-medium text-emerald-700">
          NRS System Integrator Simulation
        </p>
        <h1 className="mt-1 text-2xl font-bold">Simulation Dashboard</h1>
        <p className="mt-1 text-sm text-slate-500">
          Deterministic testing for {activeBusiness.display_name}
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          ["Environment", settings?.environment ?? "simulation"],
          [
            "Registered test taxpayers",
            taxpayers.filter((row) => row.registration_status === "registered")
              .length,
          ],
          ["Test Service IDs", services.filter((row) => row.active).length],
          ["Invoices validated", validated],
          ["Simulated accepted", accepted],
          ["Simulated rejected", rejected],
          ["Submission failures", failed],
          ["Certificate test status", "Valid / expired scenarios available"],
        ].map(([label, value]) => (
          <Card key={String(label)}>
            <CardHeader className="pb-2">
              <CardDescription>{label}</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-xl font-semibold">{value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Scenario Simulator</CardTitle>
            <CardDescription>
              Run a deterministic mock NRS pipeline. No official transmission
              occurs.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-3 md:grid-cols-2">
              <label className="text-sm font-medium">
                Scenario
                <select
                  className="mt-1 h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-sm"
                  value={scenario}
                  onChange={(event) =>
                    setScenario(event.target.value as NRSScenario)
                  }
                >
                  {scenarios.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-sm font-medium">
                Customer
                <select
                  className="mt-1 h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-sm"
                  value={customerId}
                  onChange={(event) => setCustomerId(event.target.value)}
                >
                  <option value="">Select customer</option>
                  {customers.map((customer) => (
                    <option key={customer.id} value={customer.id}>
                      {customer.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-sm font-medium">
                Test invoice amount (NGN)
                <Input
                  type="number"
                  min="0"
                  value={amount}
                  onChange={(event) => setAmount(event.target.value)}
                />
              </label>
              {invoiceId && (
                <label className="text-sm font-medium">
                  Selected test invoice
                  <Input
                    value={invoiceId}
                    onChange={(event) => setInvoiceId(event.target.value)}
                  />
                </label>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                onClick={() => void createTestInvoice()}
                disabled={busy || !customerId}
              >
                <RefreshCw className="mr-2 h-4 w-4" />
                Create test invoice
              </Button>
              <Button onClick={() => void runSimulation()} disabled={busy}>
                <FlaskConical className="mr-2 h-4 w-4" />
                Run Simulation
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Integration Settings</CardTitle>
            <CardDescription>
              Official mode is deliberately unavailable.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="rounded-md bg-slate-50 p-3 text-sm">
              <strong>Provider:</strong> MockNRSProvider
            </div>
            <div className="rounded-md border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
              <ShieldCheck className="mr-1 inline h-4 w-4" />
              RealNRSProvider is disabled until official configuration and
              approval are verified.
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => void setEnvironment("development")}
              >
                Development
              </Button>
              <Button
                size="sm"
                onClick={() => void setEnvironment("simulation")}
              >
                Simulation
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Test Taxpayer</CardTitle>
            <CardDescription>
              Create or register a simulated taxpayer and receive a test Service
              ID.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <Input
              placeholder="Test taxpayer name"
              value={taxpayerName}
              onChange={(event) => setTaxpayerName(event.target.value)}
            />
            <Input
              placeholder="Test TIN"
              value={taxpayerTin}
              onChange={(event) => setTaxpayerTin(event.target.value)}
            />
            <Button
              variant="outline"
              onClick={() => void registerTaxpayer()}
              disabled={busy}
            >
              Register test taxpayer
            </Button>
            <div className="space-y-2 pt-2">
              {taxpayers.map((taxpayer) => (
                <div
                  key={taxpayer.id}
                  className="flex items-center justify-between rounded-md border border-slate-200 p-3 text-sm"
                >
                  <div>
                    <p className="font-medium">{taxpayer.name}</p>
                    <p className="text-xs text-slate-500">
                      {taxpayer.tin} · {taxpayer.registration_status} ·
                      SIMULATED
                    </p>
                  </div>
                  <span className="text-xs text-slate-500">
                    {services.find(
                      (service) => service.taxpayer_id === taxpayer.id,
                    )?.service_id ?? "No test Service ID"}
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent Audit Events</CardTitle>
            <CardDescription>
              Business-scoped simulation audit trail.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="max-h-64 space-y-2 overflow-y-auto">
              {auditEvents.map((event) => (
                <div
                  key={event.id}
                  className="rounded-md border border-slate-200 p-3 text-xs"
                >
                  <span className="font-medium">{event.event_type}</span>
                  <p className="mt-1 text-slate-500">
                    {new Date(event.created_at).toLocaleString()} · SIMULATED
                  </p>
                </div>
              ))}
              {auditEvents.length === 0 && (
                <p className="text-sm text-slate-500">No audit events yet.</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Invoice Test History</CardTitle>
          <CardDescription>
            Submission outcomes and complete simulation payload references.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b text-xs text-slate-500">
                  <th className="py-2">Scenario</th>
                  <th>Status</th>
                  <th>IRN</th>
                  <th>Attempts</th>
                  <th>Time</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {submissions.map((submission) => (
                  <tr key={submission.id} className="border-b last:border-0">
                    <td className="py-3 pr-3">{submission.scenario}</td>
                    <td>
                      <span className="rounded-full bg-slate-100 px-2 py-1 text-xs">
                        {submission.status}
                      </span>
                    </td>
                    <td className="pr-3 font-mono text-xs">
                      {submission.irn ?? "—"}
                    </td>
                    <td>{submission.attempt_count}</td>
                    <td className="text-xs text-slate-500">
                      {new Date(submission.created_at).toLocaleString()}
                    </td>
                    <td className="space-x-2 py-2 text-right">
                      {submission.status === "timeout" && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => void retrySubmission(submission.id)}
                        >
                          Retry
                        </Button>
                      )}
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setSelectedSubmission(submission)}
                      >
                        Details
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {submissions.length === 0 && (
              <p className="py-6 text-sm text-slate-500">
                No simulated submissions yet.
              </p>
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Technical &amp; Compliance Capabilities</CardTitle>
          <CardDescription>
            ERP/POS integration configuration, NRS code mapping, schema checks,
            test signing metadata, and NDPR controls. Official transmission
            remains disabled.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-6 lg:grid-cols-2">
          <div className="space-y-3">
            <p className="text-sm font-semibold">Integration connection</p>
            <Input
              placeholder="Connection name"
              value={connectionName}
              onChange={(event) => setConnectionName(event.target.value)}
            />
            <select
              className="h-10 w-full rounded-md border border-slate-200 px-3 text-sm"
              value={connectionType}
              onChange={(event) =>
                setConnectionType(event.target.value as typeof connectionType)
              }
            >
              <option value="erp">ERP</option>
              <option value="accounting">Accounting software</option>
              <option value="pos">POS system</option>
              <option value="custom_api">Custom API</option>
            </select>
            <Input
              placeholder="HTTPS webhook or API base URL"
              value={baseUrl}
              onChange={(event) => setBaseUrl(event.target.value)}
            />
            <Input
              placeholder="OAuth 2.0 Client ID"
              value={clientId}
              onChange={(event) => setClientId(event.target.value)}
            />
            <Input
              placeholder="Vault/KMS secret reference (not the secret)"
              value={secretRef}
              onChange={(event) => setSecretRef(event.target.value)}
            />
            <p className="text-xs text-slate-500">
              TLS 1.2+, encryption at rest, OAuth 2.0, and NDPR controls are
              required. Client secrets must remain in a server-side vault or
              KMS.
            </p>
            <Button
              variant="outline"
              onClick={() => void saveConnection()}
              disabled={busy || !connectionName}
            >
              Save connection
            </Button>
            <div className="space-y-2">
              {connections.map((connection) => (
                <div
                  key={connection.id}
                  className="rounded-md border border-slate-200 p-3 text-xs"
                >
                  <p className="font-medium">{connection.name}</p>
                  <p className="mt-1 text-slate-500">
                    {connection.system_type} · OAuth 2.0 · {connection.status} ·
                    TLS · NDPR
                  </p>
                  {connection.oauth_secret_ref && (
                    <p className="mt-1 truncate text-slate-500">
                      Secret ref: {connection.oauth_secret_ref}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <p className="text-sm font-semibold">
              Schema mapping &amp; validation
            </p>
            <select
              className="h-10 w-full rounded-md border border-slate-200 px-3 text-sm"
              value={mappingSourceType}
              onChange={(event) =>
                setMappingSourceType(
                  event.target.value as typeof mappingSourceType,
                )
              }
            >
              <option value="tax">Local tax code</option>
              <option value="product">Product code</option>
              <option value="service">Service code</option>
              <option value="invoice_field">Invoice field</option>
              <option value="unit">Unit</option>
              <option value="currency">Currency</option>
            </select>
            <div className="grid grid-cols-2 gap-2">
              <Input
                placeholder="Local source code"
                value={mappingSourceCode}
                onChange={(event) => setMappingSourceCode(event.target.value)}
              />
              <Input
                placeholder="NRS/UBL code"
                value={mappingNrsCode}
                onChange={(event) => setMappingNrsCode(event.target.value)}
              />
            </div>
            <Button
              variant="outline"
              onClick={() => void saveMapping()}
              disabled={busy}
            >
              Save code mapping
            </Button>
            <div className="max-h-24 space-y-1 overflow-y-auto">
              {mappings.map((mapping) => (
                <p
                  key={mapping.id}
                  className="rounded-md bg-slate-50 px-3 py-2 text-xs"
                >
                  <span className="font-medium">{mapping.source_code}</span> →{" "}
                  {mapping.nrs_code}
                </p>
              ))}
            </div>
            <Button
              onClick={() => void runComplianceCheck()}
              disabled={busy || !invoiceId}
            >
              Run schema compliance check
            </Button>
            <div className="max-h-32 space-y-2 overflow-y-auto">
              {complianceChecks.map((check) => (
                <div
                  key={check.id}
                  className="flex items-start justify-between rounded-md border border-slate-200 p-3 text-xs"
                >
                  <div>
                    <p className="font-medium">
                      {check.check_type}: {check.status}
                    </p>
                    {check.findings.length === 0 && (
                      <p className="mt-1 text-slate-500">No findings</p>
                    )}
                  </div>
                  <span className="text-slate-400">
                    {new Date(check.checked_at).toLocaleTimeString()}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      <Dialog
        open={Boolean(selectedSubmission)}
        onOpenChange={(open) => !open && setSelectedSubmission(null)}
      >
        <DialogContent className="max-h-[80vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Submission Details · SIMULATED</DialogTitle>
            <DialogDescription>
              Test payloads and response metadata. Nothing here is an official
              NRS response.
            </DialogDescription>
          </DialogHeader>
          {selectedSubmission && (
            <pre className="overflow-x-auto rounded-md bg-slate-950 p-4 text-xs text-slate-100">
              {JSON.stringify(selectedSubmission, null, 2)}
            </pre>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
