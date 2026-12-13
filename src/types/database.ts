export type WorkspaceRole = "owner" | "admin" | "member";
export type BusinessRole = "owner" | "admin" | "member";
export type MembershipStatus = "invited" | "active" | "suspended";
export type CustomerType = "business" | "individual";
export type RecordStatus = "active" | "inactive";
export type CatalogueItemType = "product" | "service";
export type TaxScheme = "normal" | "vat" | "exempt";
export type TaxType = "vat" | "withholding" | "levy" | "other";

export interface Profile {
  id: string;
  full_name: string | null;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface Workspace {
  id: string;
  name: string;
  slug: string | null;
  owner_id: string;
  created_at: string;
  updated_at: string;
}

export interface WorkspaceMember {
  workspace_id: string;
  user_id: string;
  role: WorkspaceRole;
  status: MembershipStatus;
  invited_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface Business {
  id: string;
  workspace_id: string;
  legal_name: string;
  display_name: string;
  registration_number: string | null;
  tax_identification_number: string | null;
  address: string | null;
  contact_email: string | null;
  contact_phone: string | null;
  country: string;
  currency: string;
  status: "active" | "suspended" | "inactive";
  created_at: string;
  updated_at: string;
}

export interface BusinessMember {
  business_id: string;
  user_id: string;
  role: BusinessRole;
  status: MembershipStatus;
  invited_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface Customer {
  id: string;
  business_id: string;
  customer_type: CustomerType;
  name: string;
  email: string | null;
  phone: string | null;
  tax_identification_number: string | null;
  address: string | null;
  country: string;
  status: RecordStatus;
  created_at: string;
  updated_at: string;
}

export interface CatalogueItem {
  id: string;
  business_id: string;
  item_type: CatalogueItemType;
  name: string;
  description: string | null;
  sku: string | null;
  unit: string;
  unit_price: number;
  currency: string;
  tax_code: string | null;
  taxable: boolean;
  status: RecordStatus;
  created_at: string;
  updated_at: string;
}

export interface Branch {
  id: string;
  business_id: string;
  name: string;
  code: string | null;
  address: string | null;
  email: string | null;
  phone: string | null;
  country: string;
  is_head_office: boolean;
  status: RecordStatus;
  created_at: string;
  updated_at: string;
}

export interface BusinessTaxProfile {
  business_id: string;
  vat_registered: boolean;
  tax_scheme: TaxScheme;
  tax_office: string | null;
  tin: string | null;
  rc_number: string | null;
  legal_address: string | null;
  tax_registration_date: string | null;
  created_at: string;
  updated_at: string;
}

export interface InvoiceNumberConfig {
  id: string;
  business_id: string;
  series: string;
  prefix: string;
  padding: number;
  next_number: number;
  year_reset: boolean;
  reset_year: number | null;
  active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Tax {
  id: string;
  business_id: string;
  name: string;
  code: string;
  tax_type: TaxType;
  rate: number;
  description: string | null;
  active: boolean;
  created_at: string;
  updated_at: string;
}
