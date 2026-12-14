export interface BulkInvoiceRow {
  rowNumber: number;
  invoiceNumber: string;
  invoiceTypeCode: string;
  customerName: string;
  customerId: string;
  buyerReference: string;
  issueDate: string;
  dueDate: string;
  currency: string;
  taxCurrency: string;
  purchaseOrderReference: string;
  paymentMethod: string;
  paymentReference: string;
  discountTotal: number;
  description: string;
  itemCode: string;
  unitCode: string;
  quantity: number;
  unitPrice: number;
  taxCategoryCode: string;
  taxRate: number;
  notes: string;
}

export interface BulkInvoiceParseResult {
  rows: BulkInvoiceRow[];
  errors: string[];
}

function parseCsvLine(line: string): string[] {
  const values: string[] = [];
  let value = "";
  let quoted = false;

  for (let index = 0; index < line.length; index += 1) {
    const character = line[index];
    if (character === '"') {
      if (quoted && line[index + 1] === '"') {
        value += '"';
        index += 1;
      } else {
        quoted = !quoted;
      }
    } else if (character === "," && !quoted) {
      values.push(value.trim());
      value = "";
    } else {
      value += character;
    }
  }
  values.push(value.trim());
  return values;
}

function validDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year ?? 0, (month ?? 1) - 1, day ?? 1));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === (month ?? 1) - 1 &&
    date.getUTCDate() === day
  );
}

export function parseBulkInvoiceCsv(text: string): BulkInvoiceParseResult {
  const lines = text
    .replace(/^\uFEFF/, "")
    .split(/\r?\n/)
    .filter((line) => line.trim());
  if (!lines.length) return { rows: [], errors: ["The CSV file is empty"] };

  const headers = parseCsvLine(lines[0] ?? "").map((header) =>
    header.toLowerCase().trim().replace(/[ -]+/g, "_"),
  );
  const requiredHeaders = [
    "issue_date",
    "currency",
    "description",
    "quantity",
    "unit_price",
  ];
  const missingHeaders = requiredHeaders.filter(
    (header) => !headers.includes(header),
  );
  if (missingHeaders.length) {
    return {
      rows: [],
      errors: [`Missing required columns: ${missingHeaders.join(", ")}`],
    };
  }
  if (!headers.includes("customer_name") && !headers.includes("customer_id")) {
    return {
      rows: [],
      errors: ["Missing required column: customer_name or customer_id"],
    };
  }

  const rows: BulkInvoiceRow[] = [];
  const errors: string[] = [];

  for (let index = 1; index < lines.length; index += 1) {
    const values = parseCsvLine(lines[index] ?? "");
    const data = Object.fromEntries(
      headers.map((header, columnIndex) => [header, values[columnIndex] ?? ""]),
    );
    const rowNumber = index + 1;

    const quantity = Number(data.quantity);
    const unitPrice = Number(data.unit_price);
    const taxRate = data.tax_rate ? Number(data.tax_rate) : 0;
    const discountTotal = data.discount_total ? Number(data.discount_total) : 0;
    const invoiceTypeCode = data.invoice_type_code?.trim() || "380";
    const currency = data.currency?.trim().toUpperCase() || "NGN";
    const taxCurrency = data.tax_currency?.trim().toUpperCase() || "NGN";
    const taxCategoryCode = data.tax_category_code?.trim().toUpperCase() || "S";
    const unitCode = data.unit_code?.trim().toUpperCase() || "C62";

    if (!data.customer_name?.trim() && !data.customer_id?.trim())
      errors.push(`Row ${rowNumber}: customer_name or customer_id is required`);
    if (!validDate(data.issue_date ?? ""))
      errors.push(
        `Row ${rowNumber}: issue_date is required and must use YYYY-MM-DD`,
      );
    if (data.due_date && !validDate(data.due_date))
      errors.push(`Row ${rowNumber}: due_date must use YYYY-MM-DD`);
    if (data.issue_date && data.due_date && data.due_date < data.issue_date)
      errors.push(`Row ${rowNumber}: due_date cannot be before issue_date`);
    if (currency !== "NGN")
      errors.push(`Row ${rowNumber}: currency must be NGN for NRS invoices`);
    if (taxCurrency !== "NGN")
      errors.push(`Row ${rowNumber}: tax_currency must be NGN`);
    if (!["380", "381", "384", "388", "389"].includes(invoiceTypeCode))
      errors.push(`Row ${rowNumber}: unsupported invoice_type_code`);
    if (!["S", "Z", "E", "G", "O"].includes(taxCategoryCode))
      errors.push(`Row ${rowNumber}: invalid tax_category_code`);
    if (!unitCode) errors.push(`Row ${rowNumber}: unit_code is required`);
    if (!Number.isFinite(taxRate) || taxRate < 0)
      errors.push(`Row ${rowNumber}: tax_rate must be 0 or greater`);
    if (taxRate > 100)
      errors.push(`Row ${rowNumber}: tax_rate cannot exceed 100`);
    if (!data.description?.trim())
      errors.push(`Row ${rowNumber}: description is required`);
    if (!Number.isFinite(quantity) || quantity <= 0)
      errors.push(`Row ${rowNumber}: quantity must be greater than 0`);
    if (!Number.isFinite(unitPrice) || unitPrice < 0)
      errors.push(`Row ${rowNumber}: unit_price must be 0 or greater`);
    if (!Number.isFinite(discountTotal) || discountTotal < 0)
      errors.push(`Row ${rowNumber}: discount_total must be 0 or greater`);

    rows.push({
      rowNumber,
      invoiceNumber: data.invoice_number?.trim() ?? "",
      invoiceTypeCode,
      customerName: data.customer_name?.trim() ?? "",
      customerId: data.customer_id?.trim() ?? "",
      buyerReference: data.buyer_reference?.trim() ?? "",
      issueDate: data.issue_date?.trim() ?? "",
      dueDate: data.due_date?.trim() ?? "",
      currency,
      taxCurrency,
      purchaseOrderReference: data.purchase_order_reference?.trim() ?? "",
      paymentMethod: data.payment_method?.trim() ?? "",
      paymentReference: data.payment_reference?.trim() ?? "",
      discountTotal,
      description: data.description?.trim() ?? "",
      itemCode: data.item_code?.trim() ?? "",
      unitCode,
      quantity,
      unitPrice,
      taxCategoryCode,
      taxRate,
      notes: data.notes?.trim() ?? "",
    });
  }

  return { rows: errors.length ? [] : rows, errors };
}
