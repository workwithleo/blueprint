import { describe, expect, it } from "vitest";
import { parseBulkInvoiceCsv } from "./bulkInvoices";

describe("parseBulkInvoiceCsv", () => {
  it("parses invoice lines and NRS/UBL fields", () => {
    const result = parseBulkInvoiceCsv(
      'invoice_number,invoice_type_code,customer_name,issue_date,currency,tax_currency,buyer_reference,purchase_order_reference,payment_method,payment_reference,description,item_code,unit_code,quantity,unit_price,tax_category_code,tax_rate,notes\nINV-001,380,Acme,2026-12-14,NGN,NGN,BUY-1,PO-1,bank_transfer,BANK-REF,"Consulting, planning",SRV-01,HUR,2,5000,S,7.5,Imported invoice',
    );

    expect(result.errors).toEqual([]);
    expect(result.rows).toHaveLength(1);
    expect(result.rows[0]).toMatchObject({
      invoiceNumber: "INV-001",
      invoiceTypeCode: "380",
      customerName: "Acme",
      issueDate: "2026-12-14",
      currency: "NGN",
      taxCurrency: "NGN",
      description: "Consulting, planning",
      itemCode: "SRV-01",
      unitCode: "HUR",
      quantity: 2,
      unitPrice: 5000,
      taxCategoryCode: "S",
      taxRate: 7.5,
    });
  });

  it("reports invalid numeric, date, currency, and code values", () => {
    const result = parseBulkInvoiceCsv(
      "customer_id,issue_date,currency,invoice_type_code,description,quantity,unit_price,tax_category_code,tax_rate\ncustomer-1,2026-02-30,USD,999,Service,0,-25,X,-1",
    );

    expect(result.errors).toEqual([
      "Row 2: issue_date is required and must use YYYY-MM-DD",
      "Row 2: currency must be NGN for NRS invoices",
      "Row 2: unsupported invoice_type_code",
      "Row 2: invalid tax_category_code",
      "Row 2: tax_rate must be 0 or greater",
      "Row 2: quantity must be greater than 0",
      "Row 2: unit_price must be 0 or greater",
    ]);
  });

  it("requires NRS invoice and line columns", () => {
    const result = parseBulkInvoiceCsv(
      "invoice_number,description\nINV-1,Service",
    );

    expect(result.errors).toContain(
      "Missing required columns: issue_date, currency, quantity, unit_price",
    );
  });
});
