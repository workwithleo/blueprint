import { useRef, useState, type ChangeEvent } from "react";
import { Download, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { supabase } from "@/lib/supabase";
import { useTenant } from "@/features/workspaces/TenantContext";
import type { Customer } from "@/types/database";
import { parseBulkInvoiceCsv, type BulkInvoiceRow } from "@/lib/bulkInvoices";

const template =
  "invoice_number,invoice_type_code,customer_name,customer_id,buyer_reference,issue_date,due_date,currency,tax_currency,purchase_order_reference,payment_method,payment_reference,discount_total,description,item_code,unit_code,quantity,unit_price,tax_category_code,tax_rate,notes\nINV-000001,380,Example Customer,,,2026-12-14,2026-12-31,NGN,NGN,PO-0001,bank_transfer,BANK-REF,0,Consulting service,SRV-001,HUR,1,50000,S,7.5,Imported invoice\n";

export function BulkInvoiceUploadDialog({
  onUploaded,
}: { onUploaded?: () => Promise<void> | void } = {}) {
  const { activeBusiness } = useTenant();
  const fileInput = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [rows, setRows] = useState<BulkInvoiceRow[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState("");

  const reset = () => {
    setRows([]);
    setErrors([]);
    setMessage("");
    if (fileInput.current) fileInput.current.value = "";
  };

  const handleFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    setMessage("");
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".csv")) {
      setRows([]);
      setErrors(["Only .csv files are supported"]);
      return;
    }
    const result = parseBulkInvoiceCsv(await file.text());
    setRows(result.rows);
    setErrors(result.errors);
  };

  const downloadTemplate = () => {
    const url = URL.createObjectURL(new Blob([template], { type: "text/csv" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "invoice-bulk-upload-template.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  const roundMoney = (value: number) =>
    Math.round((value + Number.EPSILON) * 100) / 100;

  const upload = async () => {
    if (!activeBusiness || !rows.length) return;
    setUploading(true);
    setErrors([]);
    setMessage("");

    const { data: customerData, error: customerError } = await supabase
      .from("customers")
      .select("id,name")
      .eq("business_id", activeBusiness.id)
      .eq("status", "active");
    if (customerError) {
      setErrors([customerError.message]);
      setUploading(false);
      return;
    }

    const customers = (customerData ?? []) as Pick<Customer, "id" | "name">[];
    const uploadErrors: string[] = [];
    const groups = new Map<string, BulkInvoiceRow[]>();

    rows.forEach((row, index) => {
      const key = row.invoiceNumber || `__generated_${index}`;
      const group = groups.get(key) ?? [];
      group.push(row);
      groups.set(key, group);
    });

    let created = 0;
    for (const [requestedNumber, group] of groups) {
      const first = group[0];
      if (!first) continue;

      const customer = customers.find((item) =>
        first.customerId
          ? item.id === first.customerId
          : item.name.toLowerCase() === first.customerName.toLowerCase(),
      );
      if (!customer) {
        uploadErrors.push(
          `Invoice ${requestedNumber === "" ? "" : requestedNumber}: customer not found`,
        );
        continue;
      }

      const currencies = new Set(group.map((row) => row.currency || "NGN"));
      if (currencies.size > 1) {
        uploadErrors.push(`Invoice ${requestedNumber}: currencies must match`);
        continue;
      }

      const taxCurrencies = new Set(group.map((row) => row.taxCurrency || "NGN"));
      if (taxCurrencies.size > 1) {
        uploadErrors.push(`Invoice ${requestedNumber}: tax currencies must match`);
        continue;
      }

      const invoiceTypes = new Set(group.map((row) => row.invoiceTypeCode));
      if (invoiceTypes.size > 1) {
        uploadErrors.push(`Invoice ${requestedNumber}: invoice type codes must match`);
        continue;
      }

      const issueDates = new Set(group.map((row) => row.issueDate));
      if (issueDates.size > 1) {
        uploadErrors.push(`Invoice ${requestedNumber}: issue dates must match`);
        continue;
      }

      const dueDates = new Set(group.map((row) => row.dueDate));
      if (dueDates.size > 1) {
        uploadErrors.push(`Invoice ${requestedNumber}: due dates must match`);
        continue;
      }

      const headerDiscounts = new Set(group.map((row) => row.discountTotal));
      if (headerDiscounts.size > 1) {
        uploadErrors.push(`Invoice ${requestedNumber}: discount_total values must match`);
        continue;
      }

      const headerReferenceFields = [
        ["buyer_reference", (row: BulkInvoiceRow) => row.buyerReference],
        ["purchase_order_reference", (row: BulkInvoiceRow) => row.purchaseOrderReference],
        ["payment_method", (row: BulkInvoiceRow) => row.paymentMethod],
        ["payment_reference", (row: BulkInvoiceRow) => row.paymentReference],
      ] as const;
      const inconsistentReference = headerReferenceFields.find(
        ([, getValue]) => new Set(group.map(getValue)).size > 1,
      );
      if (inconsistentReference) {
        uploadErrors.push(`Invoice ${requestedNumber}: ${inconsistentReference[0]} values must match`);
        continue;
      }

      let invoiceNumber = requestedNumber;
      if (requestedNumber.startsWith("__generated_")) {
        const reserved = await supabase.rpc("reserve_invoice_number", {
          p_business_id: activeBusiness.id,
          p_series: "INV",
        });
        if (reserved.error || typeof reserved.data !== "string") {
          uploadErrors.push(
            reserved.error?.message ?? "Could not reserve an invoice number",
          );
          continue;
        }
        invoiceNumber = reserved.data;
      }

      const lineAmounts = group.map((row) => {
        const lineSubtotal = roundMoney(row.quantity * row.unitPrice);
        const taxAmount = roundMoney((lineSubtotal * row.taxRate) / 100);
        return {
          row,
          lineSubtotal,
          taxAmount,
          lineTotal: roundMoney(lineSubtotal + taxAmount),
        };
      });
      const subtotal = roundMoney(
        lineAmounts.reduce((sum, line) => sum + line.lineSubtotal, 0),
      );
      const taxTotal = roundMoney(
        lineAmounts.reduce((sum, line) => sum + line.taxAmount, 0),
      );
      const discountTotal = roundMoney(first.discountTotal);
      const grandTotal = roundMoney(subtotal + taxTotal - discountTotal);

      if (discountTotal > subtotal + taxTotal) {
        uploadErrors.push(`Invoice ${invoiceNumber}: discount_total cannot exceed subtotal plus tax`);
        continue;
      }

      const invoiceInsert = await supabase
        .from("invoices")
        .insert({
          business_id: activeBusiness.id,
          customer_id: customer.id,
          invoice_number: invoiceNumber,
          invoice_type_code: first.invoiceTypeCode,
          tax_currency: first.taxCurrency,
          buyer_reference: first.buyerReference || null,
          purchase_order_reference: first.purchaseOrderReference || null,
          payment_method: first.paymentMethod || null,
          payment_reference: first.paymentReference || null,
          issue_date: first.issueDate || new Date().toISOString().slice(0, 10),
          due_date: first.dueDate || null,
          currency: first.currency || "NGN",
          status: "draft",
          subtotal,
          tax_total: taxTotal,
          discount_total: discountTotal,
          grand_total: grandTotal,
          notes: first.notes || null,
        })
        .select("id")
        .single();

      if (invoiceInsert.error) {
        uploadErrors.push(
          `Invoice ${invoiceNumber}: ${invoiceInsert.error.message}`,
        );
        continue;
      }

      const itemRows = lineAmounts.map(
        ({ row, lineSubtotal, taxAmount, lineTotal }) => ({
          invoice_id: invoiceInsert.data.id,
          business_id: activeBusiness.id,
          description: row.description,
          quantity: row.quantity,
          unit_price: row.unitPrice,
          unit_code: row.unitCode,
          item_code: row.itemCode || null,
          tax_category_code: row.taxCategoryCode,
          tax_code: row.taxCategoryCode === "S" && row.taxRate
            ? `VAT-RATE-${row.taxRate}`
            : row.taxCategoryCode,
          tax_rate: row.taxRate,
          line_subtotal: lineSubtotal,
          tax_amount: taxAmount,
          line_total: lineTotal,
        }),
      );
      const itemInsert = await supabase.from("invoice_items").insert(itemRows);
      if (itemInsert.error) {
        uploadErrors.push(
          `Invoice ${invoiceNumber}: items failed - ${itemInsert.error.message}`,
        );
        await supabase
          .from("invoices")
          .delete()
          .eq("id", invoiceInsert.data.id);
        continue;
      }
      created += 1;
    }

    setUploading(false);
    setErrors(uploadErrors);
    if (created) {
      setMessage(
        `${created} invoice${created === 1 ? "" : "s"} uploaded successfully`,
      );
      await onUploaded?.();
      if (!uploadErrors.length) setRows([]);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(value) => {
        setOpen(value);
        if (!value) reset();
      }}
    >
      <DialogTrigger asChild>
        <Button variant="outline" className="gap-2">
          <Upload className="h-4 w-4" />
          Bulk upload
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Bulk upload invoices</DialogTitle>
          <DialogDescription>
            Upload a CSV. Reuse an invoice number for multiple lines; leave it
            blank to generate numbers.
          </DialogDescription>
        </DialogHeader>

        <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 p-3">
          <div className="text-xs text-slate-600">
            NRS/UBL columns: invoice number/type, customer & buyer, dates, NGN currency,
            PO/payment references, discount, item/unit/tax details
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={downloadTemplate}
          >
            <Download className="mr-2 h-4 w-4" /> Template
          </Button>
        </div>

        <input
          ref={fileInput}
          type="file"
          accept=".csv,text/csv"
          onChange={(event) => void handleFile(event)}
          className="block w-full rounded-md border border-slate-200 px-3 py-2 text-sm file:mr-3 file:border-0 file:bg-slate-100 file:px-3 file:py-1.5 file:text-sm"
        />

        {errors.length > 0 && (
          <div
            role="alert"
            className="max-h-32 overflow-y-auto rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700"
          >
            {errors.map((error) => (
              <p key={error}>{error}</p>
            ))}
          </div>
        )}
        {message && (
          <p
            role="status"
            className="rounded-md border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700"
          >
            {message}
          </p>
        )}

        {rows.length > 0 && (
          <div>
            <p className="mb-2 text-sm font-medium text-slate-700">
              {rows.length} valid line(s) ready
            </p>
            <div className="max-h-48 overflow-auto rounded-md border border-slate-200">
              <table className="w-full text-left text-xs">
                <thead className="sticky top-0 bg-slate-50">
                  <tr>
                    <th className="p-2">Invoice</th>
                    <th className="p-2">Customer</th>
                    <th className="p-2">Description</th>
                    <th className="p-2">Qty</th>
                    <th className="p-2">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.slice(0, 50).map((row) => (
                    <tr key={row.rowNumber} className="border-t">
                      <td className="p-2">
                        {row.invoiceNumber || "Generated"}
                      </td>
                      <td className="p-2">
                        {row.customerName || row.customerId}
                      </td>
                      <td className="p-2">{row.description}</td>
                      <td className="p-2">{row.quantity}</td>
                      <td className="p-2">
                        {row.currency} {row.unitPrice.toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button
            onClick={() => void upload()}
            disabled={!rows.length || uploading || !activeBusiness}
          >
            {uploading
              ? "Uploading…"
              : `Upload ${rows.length ? `${rows.length} line(s)` : ""}`}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
