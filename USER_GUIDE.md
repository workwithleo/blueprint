# Link e-Invoice User Guide

This guide explains how to create an account and use the platform to organise workspaces, businesses, customers, catalogue items, branches, taxes, invoice settings, and NRS simulations.

## 1. Sign in or create an account

1. Open the Link e-Invoice application.
2. If you do not have an account, choose **Create an account**.
3. Enter your full name, email address, and a password of at least 8 characters.
4. Select **Create account**.
5. If email confirmation is enabled for the system, open the confirmation email before signing in.
6. On the sign-in page, enter your email address and password, then select **Sign in**.

You remain signed in across refreshes until you explicitly sign out or the authentication session expires.

## 2. Set up a workspace

A workspace represents an organisation and can contain one or more independent businesses.

After your first sign-in:

1. On the Dashboard, select **Create workspace**.
2. Enter a workspace name, such as `Acme Holdings`.
3. Select **Create workspace**.

You can also select **Create workspace** in the application sidebar. Use the **Workspace** selector to switch between workspaces you can access.

## 3. Add a business

1. Select or create the workspace that should contain the business.
2. Select **Create business** on the Dashboard or in the sidebar.
3. Complete the business form:
   - Legal business name
   - Display name
   - RC or registration number
   - Tax identification number
   - Business address
   - Contact email
   - Contact phone
4. Select **Create business**.

The country is set to Nigeria and the currency to NGN. Use the **Business** selector to switch between businesses inside the active workspace.

> Your active workspace and business selections are remembered in the browser.

## 4. Use the Dashboard

The Dashboard shows:

- The active workspace and business
- Invoice counts and draft placeholders
- The number of businesses in the workspace
- Recent invoice activity
- Setup progress
- A shortcut to the NRS simulation

Actual invoice creation and reporting are not available in the current platform version. The **Invoices** and **Reports** navigation items currently open the Dashboard.

## 5. Manage business operations

Open **Operations** from the sidebar or mobile navigation. The active business determines which records you can view or change.

### Customers

Add customers with:

- Customer name
- Email
- Phone
- Tax identification number
- Address

Added customers appear in the customer list. Use the trash button beside a record to remove it.

### Catalogue

Add products or services with:

- Name
- Type: Product or Service
- SKU
- Unit price in NGN
- Optional tax code

Each catalogue item belongs to the active business. Use the trash button beside a record to remove it.

### Branches

Add branch locations with:

- Branch name
- Branch code
- Address
- Phone

The first branch added to a business is automatically marked as the head office.

### Tax profile

Set the business tax profile by choosing:

- Tax scheme: Normal, VAT registered, or Tax exempt
- VAT registration status
- Tax identification number
- Tax office
- Legal tax address

Select **Save tax profile** after making changes.

### Invoice numbering

Configure the invoice sequence before operational invoice processing is enabled:

- Number prefix, such as `INV-`
- Digit padding, such as 6
- Next number, such as 1
- Whether the sequence resets every year

Select **Save configuration** to store the settings.

For example, a prefix of `INV-`, padding of 6, and next number of 1 would produce values beginning with `INV-000001`.

### Taxes

Create tax definitions with:

- Tax name
- Tax code
- Tax type: VAT, Withholding, Levy, or Other
- Rate as a percentage

A basic Nigerian VAT tax may be seeded automatically. You can add other tax definitions as required and remove entries with the trash button.

## 6. Run an NRS simulation

Open **NRS** from the sidebar or mobile navigation.

This page is a deterministic engineering test environment. It does not submit data to the official NRS and must not be used as proof of official NRS registration or approval.

Before running a simulation:

1. Select an active business.
2. Add at least one active customer in **Operations**.
3. Choose a scenario.
4. Select a customer and enter a test invoice amount in NGN.

### Create a test invoice

Select **Create test invoice** to create a simulated invoice. The selected invoice ID appears in the Scenario Simulator.

### Run a scenario

Select **Run Simulation** to test one of the available outcomes, including:

- Taxpayer registration success or rejection
- Invoice validation success or failure
- IRN generation
- Signing success or failure
- Expired certificate
- Submission accepted or rejected
- Submission timeout
- Duplicate submission
- Webhook received
- Retry success

### Register a test taxpayer

In **Test Taxpayer**:

1. Enter a test taxpayer name.
2. Enter a test TIN.
3. Select **Register test taxpayer**.

The system creates a simulated registration record and, for a successful registration, a test Service ID.

### Review results

Use the following sections to review activity:

- Dashboard counters show registered taxpayers and submission outcomes.
- **Recent Audit Events** shows business-scoped simulation events.
- **Invoice Test History** shows submission status, IRN, attempts, and timestamps.
- **View** on a submission opens additional details.
- **Retry** is available for eligible submissions.

Development and Simulation environment buttons both remain inside the mock environment. The official NRS provider is disabled.

## 7. Switch between workspaces or businesses

Use the selectors in the left sidebar on desktop:

1. Select a workspace.
2. Select a business belonging to that workspace.
3. Verify that the active business name appears at the top of Operations or NRS pages.

The workspace and business selectors are not shown in the current mobile layout. Use a desktop or wider browser window to switch between workspaces and businesses.

Changing a workspace resets the business selection. Records in Operations and NRS are isolated to the active business.

## 8. Configure technical & compliance capabilities

Open **NRS** and use **Technical & Compliance Capabilities** to prepare the engineering integration foundation:

- Select ERP, accounting, POS, or custom API integration.
- Enter an HTTPS base URL and OAuth 2.0 Client ID.
- Enter only a vault or KMS secret reference, never the OAuth client secret itself.
- Save source-to-NRS code mappings for tax, product, service, invoice fields, units, or currencies.
- Run a schema compliance check for a selected test invoice.
- Review UBL-style payload, test IRN, test JAdES signing metadata, validation findings, and audit events.

These controls support an integration and compliance foundation only. UBL/JAdES payloads and signatures are simulated and must not be treated as official NRS submissions or legally valid signatures. Official provider credentials, certificates, and transmission approval remain disabled until separately verified.

## 9. Sign out

Select **Sign out** at the bottom of the desktop sidebar. To return, sign in with the same email address and password.

## 10. Troubleshooting

### No workspace appears

Create a workspace from the Dashboard or sidebar.

### Create business is disabled

Select or create a workspace first.

### No customers are available for NRS simulation

Open **Operations**, add a customer under the active business, then return to **NRS**.

### An operation fails or no records appear

- Confirm that the correct workspace and business are selected.
- Confirm that you are signed in.
- Refresh the page.
- Check that the Supabase URL and public anon key are configured correctly.
- Check browser or application error messages.

### Email confirmation is required

If account creation does not sign you in immediately, open the confirmation email and complete confirmation before signing in.

## 11. Security reminders

- Keep your password private.
- Use the public Supabase anon key in frontend configuration only.
- Do not place a Supabase service-role key or official NRS signing credentials in `.env`, frontend source code, or browser-visible configuration.
- Do not assume that a simulation outcome is an official NRS approval.
