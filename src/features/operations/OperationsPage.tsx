import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Building2, Package, ReceiptText, Trash2, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { supabase } from "@/lib/supabase";
import { useTenant } from "@/features/workspaces/TenantContext";
import type {
  Branch,
  BusinessTaxProfile,
  CatalogueItem,
  Customer,
  InvoiceNumberConfig,
  Tax,
} from "@/types/database";

const tabs = [
  "Customers",
  "Catalogue",
  "Branches",
  "Tax profile",
  "Invoice numbering",
  "Taxes",
] as const;
type Tab = (typeof tabs)[number];

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="grid gap-1.5 text-sm font-medium text-slate-700">
      {label}
      {children}
    </label>
  );
}

export function OperationsPage() {
  const { activeBusiness } = useTenant();
  const [tab, setTab] = useState<Tab>("Customers");
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [items, setItems] = useState<CatalogueItem[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [taxProfile, setTaxProfile] = useState<BusinessTaxProfile | null>(null);
  const [invoiceConfig, setInvoiceConfig] =
    useState<InvoiceNumberConfig | null>(null);
  const [taxes, setTaxes] = useState<Tax[]>([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const refresh = async () => {
    if (!activeBusiness) return;
    setLoading(true);
    setMessage(null);
    const businessId = activeBusiness.id;
    const [customerRes, itemRes, branchRes, profileRes, invoiceRes, taxRes] =
      await Promise.all([
        supabase
          .from("customers")
          .select("*")
          .eq("business_id", businessId)
          .order("name"),
        supabase
          .from("catalogue_items")
          .select("*")
          .eq("business_id", businessId)
          .order("name"),
        supabase
          .from("branches")
          .select("*")
          .eq("business_id", businessId)
          .order("name"),
        supabase
          .from("business_tax_profiles")
          .select("*")
          .eq("business_id", businessId)
          .maybeSingle(),
        supabase
          .from("invoice_number_configs")
          .select("*")
          .eq("business_id", businessId)
          .eq("active", true)
          .maybeSingle(),
        supabase
          .from("taxes")
          .select("*")
          .eq("business_id", businessId)
          .order("name"),
      ]);
    const error = [
      customerRes.error,
      itemRes.error,
      branchRes.error,
      profileRes.error,
      invoiceRes.error,
      taxRes.error,
    ].find(Boolean);
    if (error) setMessage(error.message);
    setCustomers((customerRes.data ?? []) as Customer[]);
    setItems((itemRes.data ?? []) as CatalogueItem[]);
    setBranches((branchRes.data ?? []) as Branch[]);
    setTaxProfile(profileRes.data as BusinessTaxProfile | null);
    setInvoiceConfig(invoiceRes.data as InvoiceNumberConfig | null);
    setTaxes((taxRes.data ?? []) as Tax[]);
    setLoading(false);
  };

  useEffect(() => {
    void refresh();
  }, [activeBusiness?.id]);

  const remove = async (
    table: "customers" | "catalogue_items" | "branches" | "taxes",
    id: string,
  ) => {
    const { error } = await supabase.from(table).delete().eq("id", id);
    if (error) setMessage(error.message);
    else await refresh();
  };

  if (!activeBusiness) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Business operations</CardTitle>
          <CardDescription>Select or create a business first.</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm text-slate-500">Business operations</p>
        <h1 className="mt-1 text-2xl font-semibold text-slate-950">
          {activeBusiness.display_name}
        </h1>
      </div>

      <div className="flex gap-2 overflow-x-auto rounded-lg border border-slate-200 bg-white p-1">
        {tabs.map((name) => (
          <button
            key={name}
            type="button"
            onClick={() => setTab(name)}
            className={`min-w-max rounded-md px-3 py-2 text-sm font-medium ${tab === name ? "bg-emerald-50 text-emerald-800" : "text-slate-600 hover:bg-slate-50"}`}
          >
            {name}
          </button>
        ))}
      </div>

      {message && (
        <p
          role="alert"
          className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
        >
          {message}
        </p>
      )}
      {loading && <p className="text-sm text-slate-500">Loading…</p>}

      {tab === "Customers" && (
        <CustomersSection
          businessId={activeBusiness.id}
          rows={customers}
          onRefresh={refresh}
          onRemove={(id) => remove("customers", id)}
        />
      )}
      {tab === "Catalogue" && (
        <CatalogueSection
          businessId={activeBusiness.id}
          rows={items}
          taxes={taxes}
          onRefresh={refresh}
          onRemove={(id) => remove("catalogue_items", id)}
        />
      )}
      {tab === "Branches" && (
        <BranchesSection
          businessId={activeBusiness.id}
          rows={branches}
          onRefresh={refresh}
          onRemove={(id) => remove("branches", id)}
        />
      )}
      {tab === "Tax profile" && (
        <TaxProfileSection
          businessId={activeBusiness.id}
          profile={taxProfile}
          onRefresh={refresh}
        />
      )}
      {tab === "Invoice numbering" && (
        <InvoiceNumberSection
          businessId={activeBusiness.id}
          config={invoiceConfig}
          onRefresh={refresh}
        />
      )}
      {tab === "Taxes" && (
        <TaxesSection
          businessId={activeBusiness.id}
          rows={taxes}
          onRefresh={refresh}
          onRemove={(id) => remove("taxes", id)}
        />
      )}
    </div>
  );
}

function CustomersSection({
  businessId,
  rows,
  onRefresh,
  onRemove,
}: {
  businessId: string;
  rows: Customer[];
  onRefresh: () => Promise<void>;
  onRemove: (id: string) => Promise<void>;
}) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [tin, setTin] = useState("");
  const [address, setAddress] = useState("");
  const [saving, setSaving] = useState(false);
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    const { error } = await supabase.from("customers").insert({
      business_id: businessId,
      name: name.trim(),
      email: email || null,
      phone: phone || null,
      tax_identification_number: tin || null,
      address: address || null,
    });
    setSaving(false);
    if (!error) {
      setName("");
      setEmail("");
      setPhone("");
      setTin("");
      setAddress("");
      await onRefresh();
    }
  };
  return (
    <div className="grid gap-4 lg:grid-cols-[360px_1fr]">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5 text-emerald-700" />
            Add customer
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={submit} className="grid gap-3">
            <Field label="Customer name">
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </Field>
            <Field label="Email">
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </Field>
            <Field label="Phone">
              <Input value={phone} onChange={(e) => setPhone(e.target.value)} />
            </Field>
            <Field label="Tax identification number">
              <Input value={tin} onChange={(e) => setTin(e.target.value)} />
            </Field>
            <Field label="Address">
              <Input
                value={address}
                onChange={(e) => setAddress(e.target.value)}
              />
            </Field>
            <Button disabled={saving} type="submit">
              {saving ? "Saving…" : "Add customer"}
            </Button>
          </form>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Customers</CardTitle>
          <CardDescription>{rows.length} records</CardDescription>
        </CardHeader>
        <CardContent>
          <DataList
            rows={rows.map((row) => ({
              id: row.id,
              title: row.name,
              detail:
                [row.email, row.phone, row.tax_identification_number]
                  .filter(Boolean)
                  .join(" · ") || "No contact details",
            }))}
            onRemove={onRemove}
          />
        </CardContent>
      </Card>
    </div>
  );
}

function CatalogueSection({
  businessId,
  rows,
  taxes,
  onRefresh,
  onRemove,
}: {
  businessId: string;
  rows: CatalogueItem[];
  taxes: Tax[];
  onRefresh: () => Promise<void>;
  onRemove: (id: string) => Promise<void>;
}) {
  const [name, setName] = useState("");
  const [sku, setSku] = useState("");
  const [price, setPrice] = useState("0");
  const [type, setType] = useState<"product" | "service">("product");
  const [taxCode, setTaxCode] = useState("");
  const [saving, setSaving] = useState(false);
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    const { error } = await supabase.from("catalogue_items").insert({
      business_id: businessId,
      item_type: type,
      name: name.trim(),
      sku: sku || null,
      unit_price: Number(price),
      currency: "NGN",
      tax_code: taxCode || null,
    });
    setSaving(false);
    if (!error) {
      setName("");
      setSku("");
      setPrice("0");
      await onRefresh();
    }
  };
  return (
    <div className="grid gap-4 lg:grid-cols-[360px_1fr]">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Package className="h-5 w-5 text-emerald-700" />
            Add catalogue item
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={submit} className="grid gap-3">
            <Field label="Name">
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </Field>
            <Field label="Type">
              <select
                className="h-10 rounded-md border border-slate-200 px-3"
                value={type}
                onChange={(e) =>
                  setType(e.target.value as "product" | "service")
                }
              >
                <option value="product">Product</option>
                <option value="service">Service</option>
              </select>
            </Field>
            <Field label="SKU">
              <Input value={sku} onChange={(e) => setSku(e.target.value)} />
            </Field>
            <Field label="Unit price (NGN)">
              <Input
                type="number"
                min="0"
                step="0.01"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
              />
            </Field>
            <Field label="Tax">
              <select
                className="h-10 rounded-md border border-slate-200 px-3"
                value={taxCode}
                onChange={(e) => setTaxCode(e.target.value)}
              >
                <option value="">No tax code</option>
                {taxes.map((tax) => (
                  <option key={tax.id} value={tax.code}>
                    {tax.name} ({tax.rate}%)
                  </option>
                ))}
              </select>
            </Field>
            <Button disabled={saving} type="submit">
              {saving ? "Saving…" : "Add item"}
            </Button>
          </form>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Catalogue</CardTitle>
          <CardDescription>{rows.length} records</CardDescription>
        </CardHeader>
        <CardContent>
          <DataList
            rows={rows.map((row) => ({
              id: row.id,
              title: row.name,
              detail: `${row.item_type} · NGN ${Number(row.unit_price).toLocaleString()}${row.sku ? ` · ${row.sku}` : ""}`,
            }))}
            onRemove={onRemove}
          />
        </CardContent>
      </Card>
    </div>
  );
}

function BranchesSection({
  businessId,
  rows,
  onRefresh,
  onRemove,
}: {
  businessId: string;
  rows: Branch[];
  onRefresh: () => Promise<void>;
  onRemove: (id: string) => Promise<void>;
}) {
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [address, setAddress] = useState("");
  const [phone, setPhone] = useState("");
  const [saving, setSaving] = useState(false);
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    const { error } = await supabase.from("branches").insert({
      business_id: businessId,
      name: name.trim(),
      code: code || null,
      address: address || null,
      phone: phone || null,
      is_head_office: rows.length === 0,
    });
    setSaving(false);
    if (!error) {
      setName("");
      setCode("");
      setAddress("");
      setPhone("");
      await onRefresh();
    }
  };
  return (
    <div className="grid gap-4 lg:grid-cols-[360px_1fr]">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Building2 className="h-5 w-5 text-emerald-700" />
            Add branch
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={submit} className="grid gap-3">
            <Field label="Branch name">
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </Field>
            <Field label="Branch code">
              <Input value={code} onChange={(e) => setCode(e.target.value)} />
            </Field>
            <Field label="Address">
              <Input
                value={address}
                onChange={(e) => setAddress(e.target.value)}
              />
            </Field>
            <Field label="Phone">
              <Input value={phone} onChange={(e) => setPhone(e.target.value)} />
            </Field>
            <Button disabled={saving} type="submit">
              {saving ? "Saving…" : "Add branch"}
            </Button>
          </form>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Branches</CardTitle>
          <CardDescription>{rows.length} locations</CardDescription>
        </CardHeader>
        <CardContent>
          <DataList
            rows={rows.map((row) => ({
              id: row.id,
              title: row.name,
              detail: [
                row.code,
                row.address,
                row.is_head_office ? "Head office" : null,
              ]
                .filter(Boolean)
                .join(" · "),
            }))}
            onRemove={onRemove}
          />
        </CardContent>
      </Card>
    </div>
  );
}

function TaxProfileSection({
  businessId,
  profile,
  onRefresh,
}: {
  businessId: string;
  profile: BusinessTaxProfile | null;
  onRefresh: () => Promise<void>;
}) {
  const [vatRegistered, setVatRegistered] = useState(
    profile?.vat_registered ?? false,
  );
  const [taxScheme, setTaxScheme] = useState(profile?.tax_scheme ?? "normal");
  const [tin, setTin] = useState(profile?.tin ?? "");
  const [taxOffice, setTaxOffice] = useState(profile?.tax_office ?? "");
  const [address, setAddress] = useState(profile?.legal_address ?? "");
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    setVatRegistered(profile?.vat_registered ?? false);
    setTaxScheme(profile?.tax_scheme ?? "normal");
    setTin(profile?.tin ?? "");
    setTaxOffice(profile?.tax_office ?? "");
    setAddress(profile?.legal_address ?? "");
  }, [profile]);
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    const { error } = await supabase.from("business_tax_profiles").upsert({
      business_id: businessId,
      vat_registered: vatRegistered,
      tax_scheme: taxScheme,
      tin: tin || null,
      tax_office: taxOffice || null,
      legal_address: address || null,
    });
    setSaving(false);
    if (!error) await onRefresh();
  };
  return (
    <Card className="max-w-3xl">
      <CardHeader>
        <CardTitle>Business tax profile</CardTitle>
        <CardDescription>
          Used as the foundation for tax-compliant invoices.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
          <Field label="Tax scheme">
            <select
              className="h-10 rounded-md border border-slate-200 px-3"
              value={taxScheme}
              onChange={(e) =>
                setTaxScheme(e.target.value as "normal" | "vat" | "exempt")
              }
            >
              <option value="normal">Normal</option>
              <option value="vat">VAT registered</option>
              <option value="exempt">Tax exempt</option>
            </select>
          </Field>
          <label className="flex h-10 items-center gap-2 text-sm font-medium sm:mt-5.5">
            <input
              type="checkbox"
              checked={vatRegistered}
              onChange={(e) => setVatRegistered(e.target.checked)}
            />
            VAT registered
          </label>
          <Field label="Tax identification number">
            <Input value={tin} onChange={(e) => setTin(e.target.value)} />
          </Field>
          <Field label="Tax office">
            <Input
              value={taxOffice}
              onChange={(e) => setTaxOffice(e.target.value)}
            />
          </Field>
          <Field label="Legal tax address">
            <Input
              value={address}
              onChange={(e) => setAddress(e.target.value)}
            />
          </Field>
          <div className="flex items-end">
            <Button disabled={saving} type="submit">
              {saving ? "Saving…" : "Save tax profile"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

function InvoiceNumberSection({
  businessId,
  config,
  onRefresh,
}: {
  businessId: string;
  config: InvoiceNumberConfig | null;
  onRefresh: () => Promise<void>;
}) {
  const [prefix, setPrefix] = useState(config?.prefix ?? "INV-");
  const [padding, setPadding] = useState(String(config?.padding ?? 6));
  const [nextNumber, setNextNumber] = useState(
    String(config?.next_number ?? 1),
  );
  const [yearReset, setYearReset] = useState(config?.year_reset ?? false);
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    setPrefix(config?.prefix ?? "INV-");
    setPadding(String(config?.padding ?? 6));
    setNextNumber(String(config?.next_number ?? 1));
    setYearReset(config?.year_reset ?? false);
  }, [config]);
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    const { error } = await supabase.from("invoice_number_configs").upsert({
      id: config?.id,
      business_id: businessId,
      series: config?.series ?? "INV",
      prefix: prefix.trim() || "INV-",
      padding: Number(padding),
      next_number: Number(nextNumber),
      year_reset: yearReset,
      active: true,
    });
    setSaving(false);
    if (!error) await onRefresh();
  };
  return (
    <Card className="max-w-3xl">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <ReceiptText className="h-5 w-5 text-emerald-700" />
          Invoice numbering
        </CardTitle>
        <CardDescription>
          Configure numbering before invoices are enabled.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
          <Field label="Number prefix">
            <Input
              value={prefix}
              onChange={(e) => setPrefix(e.target.value)}
              required
            />
          </Field>
          <Field label="Digit padding">
            <Input
              type="number"
              min="1"
              max="12"
              value={padding}
              onChange={(e) => setPadding(e.target.value)}
              required
            />
          </Field>
          <Field label="Next number">
            <Input
              type="number"
              min="1"
              value={nextNumber}
              onChange={(e) => setNextNumber(e.target.value)}
              required
            />
          </Field>
          <Field label="Yearly reset">
            <label className="flex h-10 items-center gap-2 text-sm font-medium sm:mt-5.5">
              <input
                type="checkbox"
                checked={yearReset}
                onChange={(e) => setYearReset(e.target.checked)}
              />
              Reset every year
            </label>
          </Field>
          <div className="flex items-end">
            <Button disabled={saving} type="submit">
              {saving ? "Saving…" : "Save configuration"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

function TaxesSection({
  businessId,
  rows,
  onRefresh,
  onRemove,
}: {
  businessId: string;
  rows: Tax[];
  onRefresh: () => Promise<void>;
  onRemove: (id: string) => Promise<void>;
}) {
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [rate, setRate] = useState("0");
  const [type, setType] = useState<"vat" | "withholding" | "levy" | "other">(
    "vat",
  );
  const [saving, setSaving] = useState(false);
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    const { error } = await supabase.from("taxes").insert({
      business_id: businessId,
      name: name.trim(),
      code: code.trim().toUpperCase(),
      tax_type: type,
      rate: Number(rate),
    });
    setSaving(false);
    if (!error) {
      setName("");
      setCode("");
      setRate("0");
      await onRefresh();
    }
  };
  return (
    <div className="grid gap-4 lg:grid-cols-[360px_1fr]">
      <Card>
        <CardHeader>
          <CardTitle>Add tax</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={submit} className="grid gap-3">
            <Field label="Tax name">
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </Field>
            <Field label="Tax code">
              <Input
                value={code}
                onChange={(e) => setCode(e.target.value)}
                required
              />
            </Field>
            <Field label="Tax type">
              <select
                className="h-10 rounded-md border border-slate-200 px-3"
                value={type}
                onChange={(e) => setType(e.target.value as typeof type)}
              >
                <option value="vat">VAT</option>
                <option value="withholding">Withholding</option>
                <option value="levy">Levies</option>
                <option value="other">Other</option>
              </select>
            </Field>
            <Field label="Rate (%)">
              <Input
                type="number"
                min="0"
                max="100"
                step="0.0001"
                value={rate}
                onChange={(e) => setRate(e.target.value)}
                required
              />
            </Field>
            <Button disabled={saving} type="submit">
              {saving ? "Saving…" : "Add tax"}
            </Button>
          </form>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Tax configuration</CardTitle>
          <CardDescription>{rows.length} taxes</CardDescription>
        </CardHeader>
        <CardContent>
          <DataList
            rows={rows.map((row) => ({
              id: row.id,
              title: row.name,
              detail: `${row.code} · ${row.tax_type} · ${row.rate}%`,
            }))}
            onRemove={onRemove}
          />
        </CardContent>
      </Card>
    </div>
  );
}

function DataList({
  rows,
  onRemove,
}: {
  rows: { id: string; title: string; detail: string }[];
  onRemove: (id: string) => Promise<void>;
}) {
  if (!rows.length)
    return (
      <p className="rounded-md border border-dashed border-slate-200 p-6 text-center text-sm text-slate-500">
        No records yet
      </p>
    );
  return (
    <div className="divide-y divide-slate-100">
      {rows.map((row) => (
        <div key={row.id} className="flex items-center gap-3 py-3">
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-slate-900">
              {row.title}
            </p>
            <p className="truncate text-xs text-slate-500">{row.detail}</p>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={`Remove ${row.title}`}
            onClick={() => void onRemove(row.id)}
          >
            <Trash2 className="h-4 w-4 text-slate-400" />
          </Button>
        </div>
      ))}
    </div>
  );
}
