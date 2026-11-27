# Vettd

A B2B services marketplace: buyers find development, marketing, design, IT and other firms ranked by checked client reviews; firms manage their profile, projects, reviews and leads.

Built with **Next.js 16** (App Router), **Tailwind CSS 4**, **Supabase** (Postgres, Auth, row-level security) and, optionally, the **Claude API**.

All firms, reviews and people in the seed data are fictional.

## How it's organised

See **[docs/flows.md](docs/flows.md)** for the system map and the six main journeys (also as a PDF in `docs/`). In short: one account can buy and sell, buyers use `/dashboard/buyer`, firms use `/dashboard`, and everyone has one inbox at `/messages`.

## Features

- **Directory** with filters, a published ranking formula, labelled sponsored slots (paying never changes a score), a leaders matrix and side-by-side compare
- **Firm profiles** with service-line splits, packages, portfolio, industries, client sizes and reviews
- **Buyers:** post a project and get matched firms, shortlist, quote requests with message threads, a buyer dashboard and a unified inbox
- **Firms:** a 5-step listing wizard, a full profile editor, Projects (each creates a portfolio item and a review request, from a document, a URL or by hand), reviews, project invitations (incoming / in progress / archived), leads with CSV export, analytics, audience insights, AI visibility, marketing collateral, team and billing
- **Admins:** review moderation, new-listing approval and sponsorship management
- **AI (optional):** assistant, SmartMatch, review summaries, review by chat and case-study extraction; rule-based fallbacks when no key is set

## Run locally

Requires Node 22+ and Docker (for local Supabase).

```bash
npm ci
npx supabase start          # starts Postgres, Auth and the API locally
npx supabase db reset       # applies supabase/migrations and loads seed.sql + seed_more.sql
cp .env.example .env.local  # then paste the URL and keys printed by `supabase start`
npm run dev
```

Open http://localhost:3000.

## Deploy to Vercel

### 1. Create a hosted Supabase project

1. Create a project at [supabase.com](https://supabase.com).
2. Link this repo to it and push the schema:

   ```bash
   npx supabase login
   npx supabase link --project-ref <your-project-ref>
   npx supabase db push                      # applies everything in supabase/migrations
   ```

3. Optional demo data: run `supabase/seed.sql`, then `supabase/seed_more.sql`, in the Supabase SQL editor.
4. In **Authentication → URL Configuration**, set the Site URL to your Vercel domain (for example `https://your-app.vercel.app`) and add it to the redirect URLs.

### 2. Import the repo in Vercel

1. In Vercel, choose **Add New → Project** and import this GitHub repository. The framework is detected as Next.js; `vercel.json` sets the install and build commands.
2. Add these **Environment Variables** (all environments), from Supabase **Project Settings → API**:

   | Name | Value |
   |---|---|
   | `NEXT_PUBLIC_SUPABASE_URL` | Project URL |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | `anon` public key |
   | `SUPABASE_SERVICE_ROLE_KEY` | `service_role` key (server only) |
   | `ANTHROPIC_API_KEY` | Optional, from console.anthropic.com |

3. Deploy. Every push to `main` deploys again; pull requests get preview URLs.

### 3. Make an admin

Sign up on the deployed site, then in the Supabase SQL editor:

```sql
update profiles set role = 'admin' where id = (select id from auth.users where email = 'you@example.com');
```

## Project layout

```
src/app/(site)      marketing home page (static HTML from the design kit in public/assets)
src/app/(app)       the application: directory, profiles, dashboards, admin
src/app/(wizard)    the focused "List your firm" wizard
src/app/api         assistant, review interview and project extraction endpoints
src/components      UI components
src/lib             Supabase clients, queries, AI helpers, extraction
supabase/           config, migrations and seed data
scripts/            seed generators (python scripts/gen_seed.py, gen_seed_more.py)
```

## Notes

- Project images are stored as small resized JPEG data URLs until file storage (Supabase Storage) is added.
- `.env.local` is git-ignored; never commit real keys.
