-- NRS/UBL invoice header and line fields required for compliant document modelling.
alter table public.invoices
  add column if not exists invoice_type_code text not null default '380'
    check (invoice_type_code in ('380','381','384','388','389')),
  add column if not exists tax_currency text not null default 'NGN'
    check (tax_currency in ('NGN')),
  add column if not exists purchase_order_reference text,
  add column if not exists buyer_reference text,
  add column if not exists payment_method text,
  add column if not exists payment_reference text;

alter table public.invoice_items
  add column if not exists unit_code text not null default 'C62',
  add column if not exists item_code text,
  add column if not exists tax_category_code text not null default 'S'
    check (tax_category_code in ('S','Z','E','G','O'));

comment on column public.invoices.invoice_type_code is 'UBL document type code: 380 invoice, 381 credit note, 384 corrected invoice, 388 tax invoice, 389 self-billed invoice.';
comment on column public.invoice_items.unit_code is 'UN/ECE Rec 20 or UN/CEFACT unit code; C62 is the general unit/code for items.';
comment on column public.invoice_items.tax_category_code is 'NRS/UBL tax category: S standard rated, Z zero rated, E exempt, G goods, O outside scope.';
