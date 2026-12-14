import { useCallback, useEffect, useState } from "react";
import { FileText, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useTenant } from "@/features/workspaces/TenantContext";
import { supabase } from "@/lib/supabase";
import { BulkInvoiceUploadDialog } from "./BulkInvoiceUploadDialog";

interface InvoiceRow {
  id: string;
  invoice_number: string;
  issue_date: string;
  due_date: string | null;
  currency: string;
  invoice_type_code: string;
  tax_currency: string;
  status: string;
  grand_total: number;
  customer: { name: string } | null;
}

export function InvoicesPage() {
  const { activeBusiness } = useTenant();
  const [invoices, setInvoices] = useState<InvoiceRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    if (!activeBusiness) return;
    setLoading(true);
    setError("");
    const { data, error: queryError } = await supabase
      .from("invoices")
      .select(
        "id,invoice_number,issue_date,due_date,currency,invoice_type_code,tax_currency,status,grand_total,customer:customers(name)",
      )
      .eq("business_id", activeBusiness.id)
      .order("created_at", { ascending: false });
    if (queryError) setError(queryError.message);
    setInvoices((data ?? []) as unknown as InvoiceRow[]);
    setLoading(false);
  }, [activeBusiness]);

  useEffect(() => {
    void load();
  }, [load]);

  if (!activeBusiness) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Invoices</CardTitle>
          <CardDescription>Select or create a business first.</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm text-slate-500">
            {activeBusiness.display_name}
          </p>
          <h1 className="mt-1 text-2xl font-semibold text-slate-950">
            Invoices
          </h1>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={() => void load()}
            disabled={loading}
          >
            <RefreshCw
              className={`mr-2 h-4 w-4 ${loading ? "animate-spin" : ""}`}
            />{" "}
            Refresh
          </Button>
          <BulkInvoiceUploadDialog onUploaded={load} />
        </div>
      </div>

      {error && (
        <p
          role="alert"
          className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700"
        >
          {error}
        </p>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Invoice register</CardTitle>
          <CardDescription>
            Draft and processed invoices for this business
          </CardDescription>
        </CardHeader>
        <CardContent>
          {!invoices.length ? (
            <div className="flex min-h-64 flex-col items-center justify-center text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400">
                <FileText className="h-6 w-6" />
              </div>
              <p className="mt-4 font-medium text-slate-900">No invoices yet</p>
              <p className="mt-1 text-sm text-slate-500">
                Upload a CSV to create your first invoices.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b text-xs uppercase text-slate-500">
                  <tr>
                    <th className="p-3">Invoice</th>
                    <th className="p-3">Type</th>
                    <th className="p-3">Customer</th>
                    <th className="p-3">Issue date</th>
                    <th className="p-3">Status</th>
                    <th className="p-3">Tax currency</th>
                    <th className="p-3 text-right">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {invoices.map((invoice) => (
                    <tr key={invoice.id} className="border-b last:border-0">
                      <td className="p-3 font-medium">
                        {invoice.invoice_number}
                      </td>
                      <td className="p-3">{invoice.invoice_type_code}</td>
                      <td className="p-3">{invoice.customer?.name ?? "—"}</td>
                      <td className="p-3">{invoice.issue_date}</td>
                      <td className="p-3 capitalize">{invoice.status}</td>
                      <td className="p-3">{invoice.tax_currency}</td>
                      <td className="p-3 text-right font-medium">
                        {invoice.currency}{" "}
                        {Number(invoice.grand_total).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
