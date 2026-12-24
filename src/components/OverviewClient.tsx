'use client';

import { useMemo, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import {
  TrendingUp,
  TrendingDown,
  ArrowDownToLine,
  CalendarRange,
  CalendarClock,
  Activity,
} from 'lucide-react';
import type { Challenge, Payout, Trader } from '@/lib/db';
import type { UserProfile } from '@/lib/auth';
import type { EconomicEvent } from '@/lib/economicCalendar';
import { computeOverviewMetrics, getTraderShareRate } from '@/lib/overviewMetrics';
import { AppNavbar, type DatePreset } from './AppNavbar';
import { EconomicCalendarStrip } from './EconomicCalendarStrip';
import { EquityCurveCard } from './EquityCurveCard';
import { LatestChallengeActivityCard } from './LatestChallengeActivityCard';
import { MonthlyPnLHeatmap } from './MonthlyPnLHeatmap';

interface OverviewClientProps {
  profile: UserProfile;
  traders: Trader[];
  challenges: Challenge[];
  payouts: Payout[];
  calendarEvents: EconomicEvent[];
  selectedTraderId: string;
  datePreset: DatePreset;
}

function formatCurrency(val: number, showSign = false) {
  const formatted = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Math.abs(val));

  if (val === 0) return formatted;
  if (showSign) return val > 0 ? `+${formatted}` : `-${formatted}`;
  return val < 0 ? `-${formatted}` : formatted;
}

export function OverviewClient({
  profile,
  traders,
  challenges,
  payouts,
  calendarEvents,
  selectedTraderId,
  datePreset,
}: OverviewClientProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const isAdmin = profile.role === 'admin';

  const navigateWithFilters = (nextTraderId: string, nextRange: DatePreset) => {
    const sp = new URLSearchParams();
    if (isAdmin && nextTraderId && nextTraderId !== 'all') {
      sp.set('trader', nextTraderId);
    }
    if (nextRange && nextRange !== 'all') {
      sp.set('range', nextRange);
    }
    const qs = sp.toString();
    startTransition(() => {
      router.push(qs ? `/?${qs}` : '/');
    });
  };

  const handleSelectTrader = (id: string) => {
    navigateWithFilters(id, datePreset);
  };

  const handleChangeDatePreset = (preset: DatePreset) => {
    navigateWithFilters(selectedTraderId, preset);
  };

  const metrics = useMemo(
    () => computeOverviewMetrics(challenges, payouts, traders),
    [challenges, payouts, traders]
  );

  const activeTraderName =
    selectedTraderId === 'all'
      ? 'Consolidated Portfolio'
      : traders.find((t) => t.id === selectedTraderId)?.name || 'Trader Portfolio';

  const userShareRate = getTraderShareRate(activeTraderName);
  const userShareAmount = metrics.adjustedProfits * userShareRate;

  if (!isAdmin) {
    return (
      <div className="min-h-screen pb-24 lg:pb-12">
        <AppNavbar
          profile={profile}
          traders={traders}
          selectedTraderId={selectedTraderId}
          onSelectTrader={handleSelectTrader}
          datePreset={datePreset}
          onChangeDatePreset={handleChangeDatePreset}
          isNavigating={isPending}
        />

        <main
          className={`mx-auto flex max-w-[1440px] flex-col items-center justify-center px-4 py-12 transition-opacity duration-150 sm:px-6 lg:px-8 lg:py-20 ${
            isPending ? 'opacity-65' : 'opacity-100'
          }`}
        >
          <section className="pastel-grid-mint w-full max-w-[540px] rounded-[28px] p-8 sm:p-10">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-[#141414]/75">
                {activeTraderName}
              </span>
              <Activity className="h-4 w-4 text-[#141414]/70" />
            </div>

            <div className="mt-8">
              <p className="text-[13px] font-medium text-[#141414]/70">
                Your Share
              </p>
              <h1 className="mt-2 font-mono text-[44px] font-semibold leading-[1.02] tracking-[-0.04em] tabular-nums text-[#141414] sm:text-[56px]">
                {formatCurrency(userShareAmount, true)}
              </h1>
              <p className="mt-4 text-[14px] text-[#141414]/75">
                Available balance to receive.
              </p>
            </div>
          </section>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-24 lg:pb-12">
      <AppNavbar
        profile={profile}
        traders={traders}
        selectedTraderId={selectedTraderId}
        onSelectTrader={handleSelectTrader}
        datePreset={datePreset}
        onChangeDatePreset={handleChangeDatePreset}
        isNavigating={isPending}
      />

      <main
        className={`mx-auto flex max-w-[1440px] flex-col gap-7 px-4 py-7 transition-opacity duration-150 sm:px-6 lg:gap-8 lg:px-8 lg:py-8 ${
          isPending ? 'opacity-65' : 'opacity-100'
        }`}
      >
        {/* 1. Economic Calendar Strip (Admin) */}
        {isAdmin && <EconomicCalendarStrip events={calendarEvents} />}

        {/* 2. Hero Consolidated Net PnL + Account Status Row */}
        <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Hero Net PnL Card (8 cols) */}
          <div className="bento-card flex flex-col justify-between gap-6 p-6 sm:p-7 lg:col-span-8">
            <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
              <div>
                <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--ink-soft)]">
                  {activeTraderName}
                </p>
                <h1 className="mt-2 font-mono text-[38px] font-semibold leading-[1.02] tracking-[-0.04em] tabular-nums text-[var(--ink-primary)] sm:text-[48px]">
                  {formatCurrency(metrics.netPnL, true)}
                </h1>
                <p className="mt-2 text-[13px] text-[var(--ink-soft)]">
                  Net realized PnL across {metrics.totalAccounts} challenge accounts.
                </p>
              </div>

              {/* Accounts Breakdown: Active, Losing, Profitable Closed (NO Win Rate) */}
              <div className="grid grid-cols-3 gap-4 border-t border-[var(--border-line)] pt-4 sm:border-t-0 sm:pt-0">
                <div>
                  <p className="text-[11px] font-medium text-[var(--ink-soft)]">Active</p>
                  <p className="mt-1 font-mono text-[22px] font-semibold tracking-[-0.03em] tabular-nums text-[var(--ink-primary)]">
                    {metrics.activeAccounts}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-medium text-[var(--ink-soft)]">Losing</p>
                  <p
                    className="mt-1 font-mono text-[22px] font-semibold tracking-[-0.03em] tabular-nums"
                    style={{ color: 'var(--loss-ink)' }}
                  >
                    {metrics.losingAccounts}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-medium text-[var(--ink-soft)]">Profitable</p>
                  <p
                    className="mt-1 font-mono text-[22px] font-semibold tracking-[-0.03em] tabular-nums"
                    style={{ color: 'var(--pastel-mint)' }}
                  >
                    {metrics.profitableClosedAccounts}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Signature Pastel Mint Grid Card: Adjusted Profit (Admin) */}
          <div className="pastel-grid-mint flex flex-col justify-between rounded-[28px] p-6 sm:p-7 lg:col-span-4">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-[#141414]/75">
                Adjusted Profit
              </span>
              <Activity className="h-4 w-4 text-[#141414]/70" />
            </div>

            <div className="mt-4">
              <div className="font-mono text-[32px] font-semibold leading-[1.06] tracking-[-0.04em] tabular-nums text-[#141414] sm:text-[36px]">
                {formatCurrency(metrics.adjustedProfits, true)}
              </div>
              <p className="mt-2 text-[13px] text-[#141414]/75">
                After partial-gain losses &amp; personal payouts.
              </p>
            </div>
          </div>
        </section>

        {/* 3. Secondary KPI Bento Row (5 cards) */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {/* Gross Profits */}
          <div className="bento-card flex flex-col justify-between gap-4 p-5">
            <div className="flex items-center justify-between">
              <span className="text-[13px] font-medium text-[var(--ink-soft)]">Gross Profits</span>
              <TrendingUp className="h-4 w-4 text-[var(--pastel-mint)]" />
            </div>
            <div>
              <div className="font-mono text-[24px] font-semibold tracking-[-0.03em] tabular-nums text-[var(--ink-primary)]">
                {formatCurrency(metrics.grossProfits, true)}
              </div>
              <p className="mt-1 text-[12px] text-[var(--ink-soft)]">
                {metrics.profitableClosedAccounts} profitable accounts
              </p>
            </div>
          </div>

          {/* Total Losses */}
          <div className="bento-card flex flex-col justify-between gap-4 p-5">
            <div className="flex items-center justify-between">
              <span className="text-[13px] font-medium text-[var(--ink-soft)]">Total Losses</span>
              <TrendingDown className="h-4 w-4 text-[var(--loss-ink)]" />
            </div>
            <div>
              <div
                className="font-mono text-[24px] font-semibold tracking-[-0.03em] tabular-nums"
                style={{ color: 'var(--loss-ink)' }}
              >
                {formatCurrency(metrics.totalLosses)}
              </div>
              <p className="mt-1 text-[12px] text-[var(--ink-soft)]">
                {metrics.losingAccounts} negative accounts
              </p>
            </div>
          </div>

          {/* Total Payouts */}
          <div className="bento-card flex flex-col justify-between gap-4 p-5">
            <div className="flex items-center justify-between">
              <span className="text-[13px] font-medium text-[var(--ink-soft)]">Total Payouts</span>
              <ArrowDownToLine className="h-4 w-4 text-[var(--pastel-mint)]" />
            </div>
            <div>
              <div className="font-mono text-[24px] font-semibold tracking-[-0.03em] tabular-nums text-[var(--ink-primary)]">
                {formatCurrency(metrics.totalPayouts)}
              </div>
              <p className="mt-1 text-[12px] text-[var(--ink-soft)]">
                {payouts.length} recorded withdrawals
              </p>
            </div>
          </div>

          {/* Monthly Average */}
          <div className="bento-card flex flex-col justify-between gap-4 p-5">
            <div className="flex items-center justify-between">
              <span className="text-[13px] font-medium text-[var(--ink-soft)]">Monthly Average</span>
              <CalendarRange className="h-4 w-4 text-[var(--pastel-sky)]" />
            </div>
            <div>
              <div className="font-mono text-[24px] font-semibold tracking-[-0.03em] tabular-nums text-[var(--ink-primary)]">
                {formatCurrency(metrics.monthlyAverage, true)}
              </div>
              <p className="mt-1 text-[12px] text-[var(--ink-soft)]">
                Across {metrics.activeMonthsCount} active month{metrics.activeMonthsCount === 1 ? '' : 's'}
              </p>
            </div>
          </div>

          {/* Daily Average (Mon-Fri) */}
          <div className="bento-card flex flex-col justify-between gap-4 p-5 sm:col-span-2 lg:col-span-1">
            <div className="flex items-center justify-between">
              <span className="text-[13px] font-medium text-[var(--ink-soft)]">Daily Avg (Mon–Fri)</span>
              <CalendarClock className="h-4 w-4 text-[var(--pastel-lavender)]" />
            </div>
            <div>
              <div className="font-mono text-[24px] font-semibold tracking-[-0.03em] tabular-nums text-[var(--ink-primary)]">
                {formatCurrency(metrics.dailyAverageMonFri, true)}
              </div>
              <p className="mt-1 text-[12px] text-[var(--ink-soft)]">
                {metrics.weekdayCount} trading weekdays
              </p>
            </div>
          </div>
        </section>

        {/* 3.5. Latest Challenge Activity per Trader */}
        <LatestChallengeActivityCard
          traders={traders}
          challenges={challenges}
          selectedTraderId={selectedTraderId}
        />

        {/* 4. Analytics Row: Running Equity Curve + Trader Breakdown */}
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className={isAdmin ? 'lg:col-span-8' : 'lg:col-span-12'}>
            <EquityCurveCard data={metrics.equityCurve} netPnL={metrics.netPnL} />
          </div>

          {/* Trader Breakdown (Admin only — ranked by Total Profit ONLY, no Win Rate, no fake sizes) */}
          {isAdmin && (
            <div className="bento-card flex flex-col p-6 lg:col-span-4">
              <div className="mb-5 flex items-baseline justify-between">
                <div>
                  <h2 className="text-[18px] font-semibold tracking-[-0.03em] text-[var(--ink-primary)]">
                    Trader Breakdown
                  </h2>
                  <p className="mt-1 text-[13px] text-[var(--ink-soft)]">
                    Ranked by total net profit.
                  </p>
                </div>
                <span className="font-mono text-[11px] text-[var(--ink-soft)]">
                  {metrics.traderBreakdown.length} trader{metrics.traderBreakdown.length === 1 ? '' : 's'}
                </span>
              </div>

              {metrics.traderBreakdown.length === 0 ? (
                <div className="inset-tile flex h-64 items-center justify-center p-6 text-center text-[13px] text-[var(--ink-soft)] sm:h-72">
                  No trader performance recorded yet.
                </div>
              ) : (
                <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
                  {metrics.traderBreakdown.map((item, index) => {
                    const isSelected = selectedTraderId === item.traderId;
                    return (
                      <button
                        key={item.traderId}
                        type="button"
                        onClick={() =>
                          handleSelectTrader(isSelected ? 'all' : item.traderId)
                        }
                        className={`inset-tile flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left transition-colors cursor-pointer ${
                          isSelected
                            ? 'border-[var(--border-strong)] bg-[var(--bg-surface-raised)]'
                            : 'hover:border-[var(--border-strong)]'
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="w-5 font-mono text-[11px] font-semibold text-[var(--ink-soft)]">
                            {String(index + 1).padStart(2, '0')}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-[14px] font-medium text-[var(--ink-primary)]">
                              {item.name}
                            </p>
                            <p className="text-[11px] text-[var(--ink-soft)]">
                              {item.challengeCount} account{item.challengeCount === 1 ? '' : 's'}
                            </p>
                          </div>
                        </div>

                        <span
                          className="shrink-0 font-mono text-[14px] font-semibold tabular-nums"
                          style={{
                            color:
                              item.totalProfit >= 0
                                ? 'var(--pastel-mint)'
                                : 'var(--loss-ink)',
                          }}
                        >
                          {formatCurrency(item.totalProfit, true)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </section>

        {/* 5. Monthly PnL Heatmap */}
        <MonthlyPnLHeatmap
          cells={metrics.monthlyHeatmap}
          availableYears={metrics.availableYears}
        />
      </main>
    </div>
  );
}
