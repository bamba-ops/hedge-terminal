# Architecture & Tech Stack

## Verified Dependencies (`package.json`)
- **Framework**: Next.js `16.2.6` (App Router, Server Components, Server Actions)
- **UI Runtime**: React `19.2.4`, TypeScript `5`
- **Styling**: Tailwind CSS `v4` (`@tailwindcss/postcss`), `next-themes`, `lucide-react`
- **Charts**: `recharts` `^3.8.1`
- **Forms & Validation**: `react-hook-form` `^7.77.0`, `zod` `^4.4.3`
- **State**: `zustand` `^5.0.14`
- **Database & Auth**: `@supabase/supabase-js` `^2.106.2` + `@supabase/ssr` (to install for V2 Auth)

## V2 Routes & Access Matrix
| Route | Admin | User (`trader_id` scoped) |
| :--- | :--- | :--- |
| `/login` | Public | Public |
| `/` (Overview) | Economic Calendar + Full Analytics & KPIs (All/Per-Trader) | Personal Performance Dashboard (Read-only) |
| `/challenges` | All Traders + Full CRUD (`Eval` + `F1`–`F15` + `Payout`) | Own `trader_id` only (Read-only) |
| `/payouts` | All Traders + Full CRUD | Own `trader_id` only (Read-only) |
| `/daily` | Mon–Fri Daily Ledger | **Blocked** (hidden in nav + server redirect) |
| `/settings` | Users & Access CRUD + Traders CRUD | Change own password |

## Next.js 16 Conventions (Verified in `node_modules/next/dist/docs/`)
- **Proxy instead of Middleware**: Next.js 16 uses **`src/proxy.ts`** exporting `proxy(request: NextRequest)` (see `node_modules/next/dist/docs/01-app/01-getting-started/16-proxy.md`).
- **Defense in Depth**: `src/proxy.ts` refreshes the Supabase session and redirects unauthenticated visitors to `/login`. Every Server Component, Server Action, and Postgres RLS policy independently enforces `admin` vs `user` permissions.
- **Dynamic Data**: Live dashboard routes export `export const dynamic = "force-dynamic";`.
- **URL-Driven Server Queries (Single Source of Truth)**: All filters, searches, trader selections, date ranges, and sorting that query Supabase **must** be passed through URL query parameters (`?trader=<id>&range=<preset>&q=<search>&status=<filter>&sort=<field>&order=<asc|desc>`). Client controls update the URL via `router.push(...)` and the Server Component reads `await searchParams` to run filtered Supabase queries directly on the server — never fetch unfiltered datasets only to filter purely in client state.

## Private Username + Password Auth (`@supabase/ssr`)
- No email is ever shown in the UI; no public sign-up exists.
- Users log in with `username` + `password`; the server maps `username.trim().toLowerCase()` -> `${username}@hedge.local` when calling Supabase Auth.
- Admin creates/deletes accounts and resets passwords via Server Actions using `supabase.auth.admin` (service role, server-only) and inserts/updates the corresponding row in `public.profiles`.

## Economic Calendar / Trading News (Admin Overview)
- Fetches `https://nfs.faireconomy.media/ff_calendar_thisweek.json` server-side with Next.js caching (`next: { revalidate: 900 }` — 15 minutes) to avoid rate limits.
- Filters by currency (default `USD`) and impact (`High` / `Medium` / `Low`) with a live client-side countdown to the next high-impact event.
