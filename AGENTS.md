<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# Hedge Terminal (V2) — Agent Guidelines

1. **Read `docs/` first**: Before making any change, read [`docs/README.md`](./docs/README.md) and the relevant docs ([`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md), [`docs/DATABASE.md`](./docs/DATABASE.md), [`docs/BUSINESS_RULES.md`](./docs/BUSINESS_RULES.md), [`docs/DESIGN_SYSTEM.md`](./docs/DESIGN_SYSTEM.md)).
2. **Design Taste**: Before UI work, read the canvas in `taste/openbot-run`: its `:root` values, header rules, and the pieces of the kinds the work needs.
3. **UI Language**: The entire UI must be **100% English** (no French labels or mixed FR/EN text).
4. **Scope & Auth**: Prop Firm Dashboard + private Supabase Auth (`username` + `password`, `admin` full CRUD vs `user` read-only on own `trader_id`).
5. **URL-Driven Queries**: All Supabase filters (trader, date range, search, status, sort) must be passed via URL `searchParams` so Server Components query Supabase directly based on the URL.
6. **Verify, never guess**: Always check `node_modules/next/dist/docs/` for Next.js 16 APIs (`src/proxy.ts` instead of `middleware.ts`) and verify external library docs online before implementing.
7. **Keep docs synced**: Update the corresponding file in `docs/` whenever architecture, schema, business rules, or UI patterns change.
