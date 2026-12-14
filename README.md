# Link e-Invoice

Link e-Invoice is a Nigerian SME e-invoicing and tax-compliance application foundation built with React, Vite, TypeScript, Tailwind CSS, shadcn/ui, and Supabase.

## Milestone 1 scope

This milestone establishes:

- Supabase email/password authentication and persistent sessions
- User profiles
- Workspaces and workspace memberships
- Independent businesses under workspaces
- Independent business memberships
- Row Level Security tenant isolation
- Sign-in, sign-up, application shell, workspace selection, business selection, and creation flows

Invoice creation and NRS submission are intentionally not implemented in this milestone.

## Milestone 2 scope

Milestone 2 adds the business operations foundation:

- Customer management
- Product and service catalogue
- Branch management
- Business tax profile
- Invoice numbering configuration
- Tax configuration and validation foundations
- Tenant-scoped RLS for all operational records
- Automatic default tax profile, Nigerian VAT tax, and invoice numbering seed records

The database migration is in `supabase/migrations/20261213100000_milestone2_business_operations.sql`.

## Local setup

1. Install dependencies:

   ```sh
   npm install
   ```

2. Copy the environment template:

   ```sh
   cp .env.example .env
   ```

3. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in `.env`. Use only the public Supabase anon key in frontend code.

4. Start the local application:

   ```sh
   npm run dev
   ```

5. Start Supabase locally, if Docker is available:

   ```sh
   npx supabase start
   npx supabase db reset
   ```

The database migration is in `supabase/migrations/20261207080000_milestone1_tenant_architecture.sql`.

## Commands

- `npm run dev` — start Vite
- `npm run typecheck` — strict TypeScript checking
- `npm run build` — production build
- `npm run lint` — lint source files
- `npm test` — run Vitest unit/component tests
- `npm run test:watch` — run tests in watch mode
- `npx supabase test db` — run pgTAP RLS tests

## Tenant security model

A workspace owns businesses, but workspace membership does not automatically grant business access. Business access is granted only through `business_members`.

The database enables RLS on profiles, workspaces, workspace memberships, businesses, and business memberships. SECURITY DEFINER helper functions are narrowly scoped to membership checks, use an empty `search_path`, and execute only for authenticated users.

Security-sensitive decisions are enforced by Supabase RLS policies. React permissions are presentation-only and must not be treated as authorization.

## Environment and secrets

Never put a Supabase service-role key or NRS/private signing credential in frontend environment variables or source code. `.env` and local Supabase state are excluded by `.gitignore`.

## User documentation

See [USER_GUIDE.md](USER_GUIDE.md) for instructions on account setup, workspaces, businesses, business operations, invoice configuration, NRS simulation, switching tenants, and troubleshooting.
