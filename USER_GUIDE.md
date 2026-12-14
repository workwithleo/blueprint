# Link e-Invoice User Guide

This guide explains how to create an account and use the platform to organise workspaces, businesses, customers, catalogue items, branches, taxes, invoice settings, and NRS simulations.

## Navigation at a glance

Use this map to move around the platform:

| Area | Purpose | Where to find it |
|---|---|---|
| Dashboard | Review the active workspace and business, setup progress, invoice placeholders, and recent activity | **Dashboard** in the desktop sidebar or bottom mobile navigation |
| Invoices | Opens the Dashboard in the current version | **Invoices** in navigation |
| Reports | Opens the Dashboard in the current version | **Reports** in navigation |
| Operations | Add and manage customers, catalogue items, branches, tax profiles, numbering settings, and taxes | **Operations** in navigation |
| NRS | Run simulated NRS scenarios and prepare the integration/compliance foundation | **NRS** in navigation |
| Workspace | Select or create a workspace | Workspace selector and **Create workspace** in the desktop sidebar |
| Business | Select a business in the active workspace | Business selector in the desktop sidebar |
| Settings | The control is currently not connected to a settings page | Desktop sidebar |
| Sign out | End the current signed-in session | Bottom of the desktop sidebar |

The desktop sidebar contains workspace and business selectors. On smaller screens, use the bottom navigation for Dashboard, Operations, NRS, and the placeholder Invoices and Reports links.

## Recommended first-time workflow

1. Create an account and sign in.
2. Create a workspace.
3. Create one business in that workspace.
4. Open **Operations** and complete Customers, Catalogue, Branches, Tax profile, Invoice numbering, and Taxes.
5. Return to the Dashboard and confirm the active business.
6. Open **NRS** to test integration scenarios or prepare the Technical & Compliance foundation.

A new business is configured separately. Switching workspaces or businesses does not copy customers, catalogue items, branches, taxes, or NRS results between them.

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

### How to use the Dashboard

1. Check the workspace name above the greeting and the business name in the greeting itself.
2. Use the setup card links to open **Business operations** or **Test NRS integration**.
3. Use **Run NRS simulation** to open the NRS page directly.
4. The invoice counters are summaries only. They do not create or edit invoices in this version.
5. Use the **View all** control beside Recent invoices only if invoice management becomes available; it is a placeholder in the current product.

## 5. Manage business operations

Open **Operations** from the sidebar or mobile navigation. The active business determines which records you can view or change.

At the top of Operations, select one of these tabs:

- **Customers** — maintain customer records
- **Catalogue** — maintain products and services
- **Branches** — maintain locations
- **Tax profile** — maintain the business tax profile
- **Invoice numbering** — maintain the invoice sequence
- **Taxes** — maintain tax definitions

Scroll the tab bar horizontally if all options do not fit on screen. After saving or adding a record, the relevant list refreshes automatically. To remove a record, use the trash control beside that record. Refresh or switch tabs if a saved value does not appear immediately.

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

1. Scroll to **Technical & Compliance Capabilities**.
2. Under **Integration connection**, enter a connection name and choose ERP, Accounting software, POS system, or Custom API.
3. Enter an HTTPS webhook or API base URL, OAuth 2.0 Client ID, and a vault or KMS secret reference.
4. Select **Save connection**. A saved connection appears below the form; do not enter the actual OAuth secret in this field.
5. Under **Schema mapping & validation**, choose a mapping type: local tax code, product code, service code, invoice field, unit, or currency.
6. Enter the local source code and the corresponding NRS/UBL code, then select **Save code mapping**.
7. Create or select a test invoice in the Scenario Simulator.
8. Select **Run schema compliance check**. Results appear with the check type, status, findings, and check time.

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
