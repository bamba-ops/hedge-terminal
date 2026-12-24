# Database Schema & Persistence

## Supabase Project
- **Project Ref**: `hugrrvejhdyszkgitwlo`
- **URL**: `https://hugrrvejhdyszkgitwlo.supabase.co`
- **MCP Server**: `supabase-hedge-terminal` (verified live: `traders`, `challenges`, `payouts`)
- **Environment Variables** (in `.env.local` and Vercel Project Settings):
  - `NEXT_PUBLIC_SUPABASE_URL`
  - `NEXT_PUBLIC_SUPABASE_ANON_KEY` (or `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` — required for `@supabase/ssr` Auth)
  - `SUPABASE_SERVICE_ROLE_KEY` (server-only — used only by admin server actions such as creating/deleting users or resetting passwords; **never** expose to client bundles)

## Active Tables (`public` schema)

### 1. `public.traders`
Stores trader profiles / prop firm identities.
| Column | Type | Notes |
| :--- | :--- | :--- |
| `id` | `uuid` (PK) | Default `gen_random_uuid()` |
| `name` | `text` (NOT NULL, UNIQUE) | Trader profile display name |
| `created_at` | `timestamptz` | Default `now()` UTC |

### 2. `public.challenges`
Stores individual prop firm accounts from purchase through evaluation, 15 funded days, and payout.
| Column | Type | Notes |
| :--- | :--- | :--- |
| `id` | `uuid` (PK) | Default `gen_random_uuid()` |
| `trader_id` | `uuid` (FK -> `traders.id` ON DELETE CASCADE) | Owner trader profile |
| `account_name` | `text` (NOT NULL) | Account identifier (e.g., `LFE050-TEST001`) |
| `prop_firm` | `text` (nullable, CHECK) | One of: `Lucid`, `Tradeify`, `MyFundedFuture`, `Alpha Future`, `Funded Future Family` |
| `purchase_date` | `date` (NOT NULL) | `YYYY-MM-DD` |
| `cost` | `numeric` (NOT NULL) | Stored as negative value (e.g., `-84.00`) |
| `phase2_day1` | `numeric` (nullable) | Evaluation Day 1 PnL |
| `phase3_day2` | `numeric` (nullable) | Evaluation Day 2 PnL |
| `phase4_funded_day1` .. `phase8_funded_day5` | `numeric` (nullable) | Funded Days 1–5 PnL (`F1`–`F5`) |
| `funded_day6` .. `funded_day15` | `numeric` (nullable) | Funded Days 6–15 PnL (`F6`–`F15`) |
| `phase9_payout` | `numeric` (nullable) | Funded payout received |
| `closed_date` | `date` (nullable) | Completion / closure date (`YYYY-MM-DD`) |
| `notes` | `text` (nullable) | Free-text notes |
| `created_at` / `updated_at` | `timestamptz` | Auto timestamps |

### 3. `public.payouts`
Stores personal profit withdrawals per trader.
| Column | Type | Notes |
| :--- | :--- | :--- |
| `id` | `uuid` (PK) | Default `gen_random_uuid()` |
| `trader_id` | `uuid` (FK -> `traders.id` ON DELETE CASCADE) | Owner trader profile |
| `amount` | `numeric` (NOT NULL) | Positive USD withdrawal amount |
| `payout_date` | `date` (NOT NULL) | `YYYY-MM-DD` |
| `notes` | `text` (nullable) | Free-text notes |
| `created_at` | `timestamptz` | Default `now()` UTC |

### 4. `public.profiles` (Planned V2 Auth Migration)
Links each private `auth.users` account to a username, role, and optional `trader_id`.
| Column | Type | Notes |
| :--- | :--- | :--- |
| `id` | `uuid` (PK, FK -> `auth.users(id)` ON DELETE CASCADE) | Supabase Auth user ID |
| `username` | `text` (NOT NULL, UNIQUE) | Login handle (mapped internally to `username@hedge.local`) |
| `role` | `text` (NOT NULL, CHECK `role IN ('admin', 'user')`) | Authorization role |
| `trader_id` | `uuid` (nullable, FK -> `traders.id` ON DELETE SET NULL) | Required for `user` role; scopes read-only access |
| `created_at` | `timestamptz` | Default `now()` UTC |

## Row-Level Security (V2 Auth Policy Model)
- **`admin`**: full `SELECT`, `INSERT`, `UPDATE`, `DELETE` on `traders`, `challenges`, `payouts`, `profiles`.
- **`user`**: `SELECT` only on `traders` (where `id = my_trader_id`), `challenges` (where `trader_id = my_trader_id`), `payouts` (where `trader_id = my_trader_id`), and own `profiles` row (`id = (select auth.uid())`). No write permissions.
- Never use `user_metadata` in RLS policies; check `public.profiles` (or `app_metadata`) via a helper function or direct subquery.

## Migrations
- Canonical schema: [`supabase/schema.sql`](../supabase/schema.sql)
- Applied migration for F6–F15: [`supabase/migrations/20261101200000_add_funded_days_6_to_15.sql`](../supabase/migrations/20261101200000_add_funded_days_6_to_15.sql)
- Applied migration for Auth `profiles` + RLS: [`supabase/migrations/20261223113000_add_auth_profiles_and_rls.sql`](../supabase/migrations/20261223113000_add_auth_profiles_and_rls.sql)
- Applied migration for `prop_firm`: [`supabase/migrations/20261224010000_add_prop_firm_to_challenges.sql`](../supabase/migrations/20261224010000_add_prop_firm_to_challenges.sql)
