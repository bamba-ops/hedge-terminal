# Business Rules & Financial Formulas

All challenge-level phase calculations are centralized in [`src/lib/challengePhases.ts`](../src/lib/challengePhases.ts). Do **not** duplicate phase summations across components.

## 1. Challenge-Level Metrics
For a single challenge `c`:
- **Evaluation Total**: `phase2_day1 + phase3_day2`
- **Funded Total (`F1`–`F15`)**: sum of `phase4_funded_day1`, `phase5_funded_day2`, `phase6_funded_day3`, `phase7_funded_day4`, `phase8_funded_day5`, and `funded_day6` through `funded_day15` (null treated as `0`).
- **Challenge Total PnL**: `cost + Evaluation Total + Funded Total + phase9_payout` *(note: `cost` is stored as a negative number)*.
- **Daily Losses (per challenge)**: sum of `Math.abs(val)` for every negative phase among `phase2_day1`, `phase3_day2`, and `F1`–`F15` (excluding `cost` and `phase9_payout`).

## 2. Portfolio-Level KPIs
Across the filtered set of `challenges` and `payouts`:
- **Gross Profits**: sum of `Challenge Total PnL` for all challenges where `total > 0`.
- **Total Losses**: sum of `Challenge Total PnL` for all challenges where `total < 0` *(negative value — must be visibly displayed in V2 KPI cards)*.
- **Net PnL**: `Gross Profits + Total Losses`.
- **Personal Payouts**: sum of `payout.amount`.
- **Adjusted Profits** *(Admin Overview)*:
  - `Gross Profits + specialChallengesTotalLoss - Personal Payouts`
  - Where `specialChallengesTotalLoss` is the sum of negative `Challenge Total PnL` values **only** for challenges that have at least one positive phase (`hasPositiveChallengePhase(c) === true`).
- **User Overview (`role === 'user'`)**:
  - Displays **only** the trader's `Your Share` card (available balance to receive), with **no percentage shown in the UI** and no raw 100% portfolio KPIs.
  - Internal calculation via `getTraderShareRate(traderName)` in [`src/lib/overviewMetrics.ts`](../src/lib/overviewMetrics.ts): `Adjusted Profits * 0.50` by default, `Adjusted Profits * 0.20` for `momo`.
- **Active Accounts**: count of challenges where `Challenge Total PnL < 0` (initial cost not yet recovered / still in play).
- **Losing Accounts**: count of negative challenges (`Challenge Total PnL < 0`).
- **Profitable Closed Accounts**: count of challenges closed in profit (`Challenge Total PnL > 0`).
- **Monthly Average**: average net/adjusted profit per active month in the selected range.
- **Daily Average (Mon–Fri)**: average profit across all weekdays (Monday–Friday) in the selected range.
- **Trader Breakdown Leaderboard**: ranked from highest to lowest **Total Profit** per trader (no Win Rate `%`, no fake account size tags).
- **Total Purchase Cost (Phase 1 Debt)**: sum of `Math.abs(c.cost)`.
- **Total Investment (with Daily Losses)**: `Total Purchase Cost + sum(Daily Losses)`.
- *(Note: Win Rate is intentionally excluded from the V2 Overview & Trader Breakdown UI.)*

## 3. Daily Ledger Rules
- Challenges are attributed to `closed_date` if present, otherwise `purchase_date`.
- Payouts are attributed to `payout_date`.
- Daily averages divide totals across **weekdays only (Monday–Friday)** between the earliest and latest recorded dates, filling `$0` entries for inactive weekdays.
