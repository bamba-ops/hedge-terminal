# Hedge Terminal — Project Documentation (V2)

This `docs/` directory is the **single source of truth** for AI agents and developers working on **Hedge Terminal (V2)**.

## Project Scope (V2)
- **Product**: Private Prop Firm Challenge & Multi-Trader Portfolio Dashboard.
- **Auth & Roles**: Private username + password login (`/login`, no public sign-up). Internal mapping `username@hedge.local` via `@supabase/ssr` + `src/proxy.ts`.
  - **`admin`**: Full CRUD across all traders, challenges, payouts, daily ledger, and user/access management.
  - **`user`**: Bound to a single `trader_id`, **read-only** access to their own portfolio, challenges, and payouts (enforced by Postgres RLS + server checks).
- **Pages**:
  - `/login` — Minimal username + password authentication.
  - `/` — Role-aware Overview:
    - **Admin**: Economic Calendar / Trading News (ForexFactory/FairEconomy JSON feed, USD / High-Impact filter + countdown) + full KPI suite (Net PnL, Gross Profits, **Total Losses**, **Adjusted Profits**, Monthly Average, Daily Average Mon–Fri, Total Payouts, Win Rate) + Equity Curve, Monthly PnL Heatmap, Trader Breakdown.
    - **User**: Personal performance overview (their own PnL, Adjusted Profit, Payouts, progression).
  - `/challenges` — Full Challenges table (`Eval` + `F1`–`F15` + `Payout`). Admin: all traders + CRUD; User: own `trader_id`, read-only.
  - `/payouts` — Personal Payouts ledger. Admin: all traders + CRUD; User: own `trader_id`, read-only.
  - `/daily` — Daily Ledger (Mon–Fri weekdays). **Admin only** (hidden & blocked server-side for `user`).
  - `/settings` — Admin: Users & Access management (create user, assign role + `trader_id`, reset password, delete) + Traders CRUD. User: change own password.
- **UI Language**: **100% English** (`en-US`, `USD`).
- **Responsive & Theme**: Desktop + Mobile responsive, Dark (default) + Light mode.
- **Design Reference**: [`taste/openbot-run/index.html`](../taste/openbot-run/index.html).

## Documentation Index
1. [ARCHITECTURE.md](./ARCHITECTURE.md) — Verified stack, Next.js 16 (`src/proxy.ts`), Supabase SSR Auth, Economic Calendar caching.
2. [DATABASE.md](./DATABASE.md) — Supabase schema (`traders`, `challenges` F1–F15, `payouts`, `profiles`), RLS policies, migrations.
3. [BUSINESS_RULES.md](./BUSINESS_RULES.md) — Exact financial formulas (Challenge PnL, Total Losses, Adjusted Profits, Daily & Monthly Averages).
4. [DESIGN_SYSTEM.md](./DESIGN_SYSTEM.md) — `openbot.run` taste tokens (Dark + Light mode), typography, bento geometry, and motion rules.

## Non-Negotiable Rules for AI Agents
1. **Read `docs/` and `taste/openbot-run/` first** before writing UI or backend code.
2. **Never invent APIs or versions.** Check `node_modules/next/dist/docs/` for Next.js 16 APIs and verify external docs online.
3. **Keep `docs/` synced** whenever schema, auth, features, or design tokens change.
4. **Always verify** with `npx tsc --noEmit` and `npm run lint`.
