export type WorkspaceRole = "owner" | "admin" | "member";
export type BusinessRole = "owner" | "admin" | "member";
export type MembershipStatus = "invited" | "active" | "suspended";
export type CustomerType = "business" | "individual";
export type RecordStatus = "active" | "inactive";
export type CatalogueItemType = "product" | "service";
export type TaxScheme = "normal" | "vat" | "exempt";
export type TaxType = "vat" | "withholding" | "levy" | "other";
export type NRSEnvironment = "development" | "simulation" | "official_nrs";
export type NRSScenario =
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
export type NRSIntegrationSystemType =
  | "erp"
  | "accounting"
  | "pos"
  | "custom_api";
export type NRSAuthScheme = "oauth2" | "api_key" | "none";
export type NRSConnectionStatus =
  | "draft"
  | "configured"
  | "verified"
  | "disabled";
export type NRSComplianceStatus = "pending" | "passed" | "warning" | "failed";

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

export interface NRSIntegrationSettings {
  business_id: string;
  environment: NRSEnvironment;
  provider_type: "mock" | "real";
  is_official_authorized: boolean;
  official_config_verified_at: string | null;
  settings: Record<string, unknown>;
}

export interface NRSTestTaxpayer {
  id: string;
  business_id: string;
  name: string;
  tin: string;
  rc_number: string | null;
  address: string | null;
  registration_status: "pending" | "registered" | "rejected" | "SIMULATED";
  environment: NRSEnvironment;
  is_simulated: boolean;
  simulated_response: Record<string, unknown>;
  created_at: string;
}

export interface NRSTestServiceId {
  id: string;
  business_id: string;
  taxpayer_id: string;
  service_id: string;
  environment: NRSEnvironment;
  is_simulated: boolean;
  active: boolean;
  created_at: string;
}

export interface NRSSubmission {
  id: string;
  business_id: string;
  invoice_id: string | null;
  taxpayer_id: string | null;
  environment: NRSEnvironment;
  provider_type: "mock" | "real";
  scenario: NRSScenario;
  status: string;
  is_simulated: boolean;
  irn: string | null;
  service_id: string | null;
  canonical_payload: Record<string, unknown>;
  ubl_payload: Record<string, unknown>;
  validation_errors: string[];
  signed_payload: Record<string, unknown> | null;
  simulated_response: Record<string, unknown>;
  test_qr: string | null;
  attempt_count: number;
  submitted_at: string | null;
  accepted_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface NRSSubmissionAttempt {
  id: string;
  submission_id: string;
  business_id: string;
  attempt_number: number;
  phase: string;
  status: string;
  is_simulated: boolean;
  request_payload: Record<string, unknown>;
  response_payload: Record<string, unknown>;
  validation_errors: string[];
  started_at: string;
  completed_at: string | null;
}

export interface NRSAuditEvent {
  id: string;
  business_id: string;
  submission_id: string | null;
  environment: NRSEnvironment;
  provider_type: "mock" | "real";
  event_type: string;
  is_simulated: boolean;
  actor_user_id: string | null;
  details: Record<string, unknown>;
  created_at: string;
}

export interface NRSCodeMapping {
  id: string;
  business_id: string;
  source_type:
    | "tax"
    | "product"
    | "service"
    | "invoice_field"
    | "unit"
    | "currency";
  source_code: string;
  nrs_code: string;
  nrs_description: string | null;
  active: boolean;
  created_at: string;
  updated_at: string;
}

export interface NRSIntegrationConnection {
  id: string;
  business_id: string;
  name: string;
  system_type: NRSIntegrationSystemType;
  base_url: string | null;
  auth_scheme: NRSAuthScheme;
  oauth_client_id: string | null;
  oauth_secret_ref: string | null;
  tls_required: boolean;
  ndpr_enabled: boolean;
  status: NRSConnectionStatus;
  settings: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface NRSComplianceCheck {
  id: string;
  business_id: string;
  submission_id: string | null;
  invoice_id: string | null;
  check_type:
    | "schema"
    | "ubl"
    | "irn"
    | "signing"
    | "security"
    | "total"
    | "customer"
    | "tax"
    | "data_protection";
  status: NRSComplianceStatus;
  findings: string[] | Record<string, unknown>[];
  environment: NRSEnvironment;
  is_simulated: boolean;
  checked_at: string;
  created_at: string;
}
