'use client';

import { Fragment, useEffect, useMemo, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { useTheme } from 'next-themes';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import {
  Calendar,
  TrendingUp,
  Trophy,
  Coins,
  ChevronDown,
  ChevronRight,
  Search,
  X,
} from 'lucide-react';
import type { Challenge, Payout, Trader } from '@/lib/db';
import type { UserProfile } from '@/lib/auth';
import { getChallengeTotal, hasPositiveChallengePhase } from '@/lib/challengePhases';
import { AppNavbar, type DatePreset } from './AppNavbar';

export type DailyFilterMode = 'all' | 'active';

interface DailyLedgerClientProps {
  profile: UserProfile;
  traders: Trader[];
  challenges: Challenge[];
  payouts: Payout[];
  selectedTraderId: string;
  datePreset: DatePreset;
  filterMode: DailyFilterMode;
  searchQuery: string;
}

interface DailyRecord {
  date: string;
  grossProfit: number;
  specialLoss: number;
  payoutAmount: number;
  adjustedProfit: number;
  netPnL: number;
  traderNames: string[];
  challenges: Challenge[];
  payouts: Payout[];
  isZeroDay: boolean;
}

function getWeekdayDatesRange(startStr: string, endStr: string): string[] {
  const [sy, sm, sd] = startStr.split('-').map(Number);
  const [ey, em, ed] = endStr.split('-').map(Number);
  if (!sy || !sm || !sd || !ey || !em || !ed) return [];

  const dates: string[] = [];
  const curr = new Date(Date.UTC(sy, sm - 1, sd));
  const end = new Date(Date.UTC(ey, em - 1, ed));
  while (curr <= end) {
    const dow = curr.getUTCDay();
    if (dow !== 0 && dow !== 6) {
      dates.push(curr.toISOString().slice(0, 10));
    }
    curr.setUTCDate(curr.getUTCDate() + 1);
  }
  return dates;
}

function formatUSD(val: number, showSign = false) {
  const formatted = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
  }).format(Math.abs(val));
  if (val === 0) return formatted;
  if (showSign) return val > 0 ? `+${formatted}` : `-${formatted}`;
  return val < 0 ? `-${formatted}` : formatted;
}

function formatDateLabel(iso: string) {
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return iso;
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    month: 'short',
    day: '2-digit',
    year: 'numeric',
  }).format(new Date(y, m - 1, d));
}

function formatTickDate(iso: string) {
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return iso;
  return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' }).format(
    new Date(y, m - 1, d)
  );
}

export function DailyLedgerClient({
  profile,
  traders,
  challenges,
  payouts,
  selectedTraderId,
  datePreset,
  filterMode,
  searchQuery,
}: DailyLedgerClientProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const { resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [localSearch, setLocalSearch] = useState(searchQuery);
  const [expandedDates, setExpandedDates] = useState<Set<string>>(new Set());

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMounted(true);
  }, []);

  const isDark = !mounted || resolvedTheme === 'dark';

  const traderMap = useMemo(
    () => new Map(traders.map((t) => [t.id, t.name])),
    [traders]
  );

  const pushUrl = (overrides: {
    trader?: string;
    range?: DatePreset;
    mode?: DailyFilterMode;
    q?: string;
  }) => {
    const nextTrader = overrides.trader ?? selectedTraderId;
    const nextRange = overrides.range ?? datePreset;
    const nextMode = overrides.mode ?? filterMode;
    const nextQ = overrides.q !== undefined ? overrides.q : searchQuery;

    const sp = new URLSearchParams();
    if (nextTrader && nextTrader !== 'all') sp.set('trader', nextTrader);
    if (nextRange && nextRange !== 'all') sp.set('range', nextRange);
    if (nextMode !== 'all') sp.set('mode', nextMode);
    if (nextQ.trim()) sp.set('q', nextQ.trim());

    const qs = sp.toString();
    startTransition(() => {
      router.push(qs ? `/daily?${qs}` : '/daily');
    });
  };

  const toggleDate = (date: string) => {
    setExpandedDates((prev) => {
      const next = new Set(prev);
      if (next.has(date)) next.delete(date);
      else next.add(date);
      return next;
    });
  };

  const { allRecords, activeOnlyRecords, weekdayCount } = useMemo(() => {
    const map = new Map<
      string,
      {
        grossProfit: number;
        specialLoss: number;
        payoutAmount: number;
        netPnL: number;
        traderIds: Set<string>;
        challenges: Challenge[];
        payouts: Payout[];
      }
    >();

    const getOrCreate = (date: string) => {
      if (!map.has(date)) {
        map.set(date, {
          grossProfit: 0,
          specialLoss: 0,
          payoutAmount: 0,
          netPnL: 0,
          traderIds: new Set<string>(),
          challenges: [],
          payouts: [],
        });
      }
      return map.get(date)!;
    };

    const recordedDates: string[] = [];

    for (const c of challenges) {
      const date = c.closed_date?.trim() || c.purchase_date;
      if (!date) continue;
      recordedDates.push(date);
      const total = getChallengeTotal(c);
      const entry = getOrCreate(date);
      entry.netPnL += total;
      entry.traderIds.add(c.trader_id);
      entry.challenges.push(c);

      if (total > 0) {
        entry.grossProfit += total;
      } else if (total < 0 && hasPositiveChallengePhase(c)) {
        entry.specialLoss += total;
      }
    }

    for (const p of payouts) {
      if (!p.payout_date) continue;
      recordedDates.push(p.payout_date);
      const entry = getOrCreate(p.payout_date);
      entry.payoutAmount += p.amount || 0;
      entry.traderIds.add(p.trader_id);
      entry.payouts.push(p);
    }

    let weekdaysRange: string[] = [];
    if (recordedDates.length > 0) {
      const sorted = [...recordedDates].sort();
      weekdaysRange = getWeekdayDatesRange(sorted[0], sorted[sorted.length - 1]);
      for (const wd of weekdaysRange) getOrCreate(wd);
    }

    const listAll: DailyRecord[] = Array.from(map.entries())
      .map(([date, d]) => ({
        date,
        grossProfit: d.grossProfit,
        specialLoss: d.specialLoss,
        payoutAmount: d.payoutAmount,
        adjustedProfit: d.grossProfit + d.specialLoss - d.payoutAmount,
        netPnL: d.netPnL,
        traderNames: Array.from(d.traderIds).map((id) => traderMap.get(id) || 'Trader'),
        challenges: d.challenges,
        payouts: d.payouts,
        isZeroDay: d.challenges.length === 0 && d.payouts.length === 0,
      }))
      .sort((a, b) => b.date.localeCompare(a.date));

    const activeOnly = listAll.filter((r) => !r.isZeroDay);
    return {
      allRecords: listAll,
      activeOnlyRecords: activeOnly,
      weekdayCount: weekdaysRange.length || activeOnly.length,
    };
  }, [challenges, payouts, traderMap]);

  const stats = useMemo(() => {
    const totalGross = allRecords.reduce((s, r) => s + r.grossProfit, 0);
    const totalAdjusted = allRecords.reduce((s, r) => s + r.adjustedProfit, 0);
    const denom = weekdayCount > 0 ? weekdayCount : activeOnlyRecords.length;
    const bestDay = allRecords.reduce<DailyRecord | null>(
      (best, cur) => (!best || cur.grossProfit > best.grossProfit ? cur : best),
      null
    );
    return {
      avgGross: denom > 0 ? totalGross / denom : 0,
      avgAdjusted: denom > 0 ? totalAdjusted / denom : 0,
      totalDays: denom,
      activeDays: activeOnlyRecords.length,
      bestDay,
    };
  }, [allRecords, activeOnlyRecords, weekdayCount]);

  const visibleRecords = useMemo(() => {
    const base = filterMode === 'active' ? activeOnlyRecords : allRecords;
    const q = searchQuery.trim().toLowerCase();
    if (!q) return base;
    return base.filter(
      (r) =>
        r.date.includes(q) ||
        r.traderNames.some((name) => name.toLowerCase().includes(q))
    );
  }, [allRecords, activeOnlyRecords, filterMode, searchQuery]);

  const chartData = useMemo(
    () =>
      [...allRecords]
        .sort((a, b) => a.date.localeCompare(b.date))
        .slice(-45)
        .map((r) => ({
          date: r.date,
          grossProfit: r.grossProfit,
          adjustedProfit: r.adjustedProfit,
        })),
    [allRecords]
  );

  return (
    <div className="min-h-screen pb-24 lg:pb-12">
      <AppNavbar
        profile={profile}
        traders={traders}
        selectedTraderId={selectedTraderId}
        onSelectTrader={(id) => pushUrl({ trader: id })}
        datePreset={datePreset}
        onChangeDatePreset={(preset) => pushUrl({ range: preset })}
        isNavigating={isPending}
      />

      <main
        className={`mx-auto flex max-w-[1440px] flex-col gap-7 px-4 py-7 transition-opacity duration-150 sm:px-6 lg:px-8 lg:py-8 ${
          isPending ? 'opacity-65' : 'opacity-100'
        }`}
      >
        <div>
          <h1 className="text-[28px] font-semibold leading-[1.1] tracking-[-0.035em] text-[var(--ink-primary)] sm:text-[32px]">
            Daily Ledger
          </h1>
          <p className="mt-1.5 text-[14px] text-[var(--ink-soft)]">
            Weekday (Mon–Fri) breakdown of realized profits, offsets, and personal withdrawals.
          </p>
        </div>

        {/* 4 KPI Cards */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="bento-card flex flex-col justify-between gap-4 p-5">
            <div className="flex items-center justify-between">
              <span className="text-[13px] font-medium text-[var(--ink-soft)]">
                Daily Avg Gross
              </span>
              <TrendingUp className="h-4 w-4 text-[var(--pastel-mint)]" />
            </div>
            <div>
              <div className="font-mono text-[24px] font-semibold tracking-[-0.03em] tabular-nums text-[var(--ink-primary)]">
                {formatUSD(stats.avgGross, true)}
              </div>
              <p className="mt-1 text-[12px] text-[var(--ink-soft)]">Per weekday (Mon–Fri)</p>
            </div>
          </div>

          <div className="bento-card flex flex-col justify-between gap-4 p-5">
            <div className="flex items-center justify-between">
              <span className="text-[13px] font-medium text-[var(--ink-soft)]">
                Daily Avg Adjusted
              </span>
              <Coins className="h-4 w-4 text-[var(--pastel-sky)]" />
            </div>
            <div>
              <div
                className="font-mono text-[24px] font-semibold tracking-[-0.03em] tabular-nums"
                style={{
                  color: stats.avgAdjusted >= 0 ? 'var(--pastel-mint)' : 'var(--loss-ink)',
                }}
              >
                {formatUSD(stats.avgAdjusted, true)}
              </div>
              <p className="mt-1 text-[12px] text-[var(--ink-soft)]">
                After payouts &amp; partial losses
              </p>
            </div>
          </div>

          <div className="bento-card flex flex-col justify-between gap-4 p-5">
            <div className="flex items-center justify-between">
              <span className="text-[13px] font-medium text-[var(--ink-soft)]">
                Trading Weekdays
              </span>
              <Calendar className="h-4 w-4 text-[var(--pastel-lavender)]" />
            </div>
            <div>
              <div className="font-mono text-[24px] font-semibold tracking-[-0.03em] tabular-nums text-[var(--ink-primary)]">
                {stats.totalDays} days
              </div>
              <p className="mt-1 text-[12px] text-[var(--ink-soft)]">
                {stats.activeDays} active days recorded
              </p>
            </div>
          </div>

          <div className="bento-card flex flex-col justify-between gap-4 p-5">
            <div className="flex items-center justify-between">
              <span className="text-[13px] font-medium text-[var(--ink-soft)]">
                Best Trading Day
              </span>
              <Trophy className="h-4 w-4 text-[var(--pastel-amber)]" />
            </div>
            <div>
              <div className="font-mono text-[24px] font-semibold tracking-[-0.03em] tabular-nums text-[var(--pastel-mint)]">
                {stats.bestDay ? formatUSD(stats.bestDay.grossProfit, true) : '$0.00'}
              </div>
              <p className="mt-1 text-[12px] text-[var(--ink-soft)]">
                {stats.bestDay ? formatDateLabel(stats.bestDay.date) : 'No activity yet'}
              </p>
            </div>
          </div>
        </section>

        {/* Daily Evolution Bar Chart */}
        {chartData.length > 0 && (
          <section className="bento-card p-6">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-[18px] font-semibold tracking-[-0.03em] text-[var(--ink-primary)]">
                  Daily Evolution
                </h2>
                <p className="mt-1 text-[13px] text-[var(--ink-soft)]">
                  Latest {chartData.length} weekdays comparing Gross Profit vs Adjusted Profit.
                </p>
              </div>
              <div className="flex items-center gap-5 text-[12px] font-medium text-[var(--ink-soft)]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-[var(--pastel-mint)]" />
                  Gross Profit
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-[var(--pastel-sky)]" />
                  Adjusted Profit
                </span>
              </div>
            </div>

            <div className="h-64 w-full sm:h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke={isDark ? 'rgba(255,255,255,0.06)' : 'rgba(20,20,20,0.08)'}
                  />
                  <XAxis
                    dataKey="date"
                    tickFormatter={formatTickDate}
                    stroke={isDark ? '#979797' : '#6e6e6e'}
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                    minTickGap={24}
                  />
                  <YAxis
                    stroke={isDark ? '#979797' : '#6e6e6e'}
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(v: number) => `$${v}`}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: isDark ? '#212121' : '#ffffff',
                      borderColor: isDark ? 'rgba(255,255,255,0.12)' : 'rgba(20,20,20,0.12)',
                      borderRadius: '16px',
                      fontSize: '12px',
                    }}
                    labelFormatter={(label) => formatDateLabel(String(label))}
                    formatter={(val: unknown, name: unknown) => [
                      formatUSD(Number(val || 0), true),
                      name === 'grossProfit' ? 'Gross Profit' : 'Adjusted Profit',
                    ]}
                  />
                  <Bar dataKey="grossProfit" fill="#61c985" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="adjustedProfit" fill="#74b9ff" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>
        )}

        {/* Expandable Weekday History Table */}
        <section className="bento-card p-5 sm:p-6">
          <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <h2 className="text-[18px] font-semibold tracking-[-0.03em] text-[var(--ink-primary)]">
                Daily History
              </h2>
              <p className="mt-1 text-[13px] text-[var(--ink-soft)]">
                {visibleRecords.length} day{visibleRecords.length === 1 ? '' : 's'} shown
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-4 text-[13px] font-medium">
                <button
                  type="button"
                  onClick={() => pushUrl({ mode: 'all' })}
                  className={`cursor-pointer ${
                    filterMode === 'all'
                      ? 'text-[var(--ink-primary)] underline decoration-[var(--border-strong)] underline-offset-4'
                      : 'text-[var(--ink-soft)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  All Weekdays ({allRecords.length})
                </button>
                <button
                  type="button"
                  onClick={() => pushUrl({ mode: 'active' })}
                  className={`cursor-pointer ${
                    filterMode === 'active'
                      ? 'text-[var(--ink-primary)] underline decoration-[var(--border-strong)] underline-offset-4'
                      : 'text-[var(--ink-soft)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  Active Only ({activeOnlyRecords.length})
                </button>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  pushUrl({ q: localSearch });
                }}
                className="relative w-full sm:w-56"
              >
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--ink-soft)]" />
                <input
                  type="text"
                  value={localSearch}
                  onChange={(e) => setLocalSearch(e.target.value)}
                  placeholder="Filter date or trader..."
                  className="h-9 w-full rounded-[12px] border border-[var(--border-line)] bg-[var(--bg-inset)] pl-9 pr-8 text-[13px] text-[var(--ink-primary)] placeholder:text-[var(--ink-soft)] outline-none focus:border-[var(--border-strong)]"
                />
                {localSearch && (
                  <button
                    type="button"
                    onClick={() => {
                      setLocalSearch('');
                      pushUrl({ q: '' });
                    }}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--ink-soft)] cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </form>
            </div>
          </div>

          {visibleRecords.length === 0 ? (
            <div className="inset-tile p-12 text-center text-[14px] text-[var(--ink-soft)]">
              No daily records match your filters.
            </div>
          ) : (
            <div className="overflow-hidden rounded-[18px] border border-[var(--border-line)]">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[780px] border-collapse text-left">
                  <thead>
                    <tr className="border-b border-[var(--border-line)] bg-[var(--bg-inset)] font-mono text-[10px] font-semibold uppercase tracking-[0.06em] text-[var(--ink-soft)]">
                      <th className="px-4 py-3.5">Date (Mon–Fri)</th>
                      <th className="px-4 py-3.5">Traders</th>
                      <th className="px-4 py-3.5">Activity</th>
                      <th className="px-4 py-3.5 text-right">Gross Profit</th>
                      <th className="px-4 py-3.5 text-right">Offsets &amp; Payouts</th>
                      <th className="px-4 py-3.5 text-right">Adjusted Profit</th>
                      <th className="px-4 py-3.5 text-right">Net PnL</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-line)] text-[13px]">
                    {visibleRecords.map((rec) => {
                      const isExpanded = expandedDates.has(rec.date);
                      const hasItems = !rec.isZeroDay;
                      const offsets = rec.payoutAmount + Math.abs(rec.specialLoss);

                      return (
                        <Fragment key={rec.date}>
                          <tr
                            onClick={() => hasItems && toggleDate(rec.date)}
                            className={`transition-colors ${
                              hasItems
                                ? 'cursor-pointer hover:bg-[var(--bg-inset)]/60'
                                : 'opacity-50'
                            }`}
                          >
                            <td className="whitespace-nowrap px-4 py-3.5 font-mono text-[12px] text-[var(--ink-primary)]">
                              <div className="flex items-center gap-2">
                                {hasItems ? (
                                  isExpanded ? (
                                    <ChevronDown className="h-3.5 w-3.5 text-[var(--ink-soft)]" />
                                  ) : (
                                    <ChevronRight className="h-3.5 w-3.5 text-[var(--ink-soft)]" />
                                  )
                                ) : (
                                  <span className="w-3.5" />
                                )}
                                <span>{formatDateLabel(rec.date)}</span>
                              </div>
                            </td>
                            <td className="max-w-[180px] truncate px-4 py-3.5 text-[var(--ink-soft)]">
                              {rec.traderNames.length > 0 ? rec.traderNames.join(', ') : '—'}
                            </td>
                            <td className="whitespace-nowrap px-4 py-3.5 font-mono text-[12px] text-[var(--ink-soft)]">
                              {rec.isZeroDay
                                ? 'No activity'
                                : [
                                    rec.challenges.length > 0
                                      ? `${rec.challenges.length} ch`
                                      : null,
                                    rec.payouts.length > 0 ? `${rec.payouts.length} pay` : null,
                                  ]
                                    .filter(Boolean)
                                    .join(' · ')}
                            </td>
                            <td className="whitespace-nowrap px-4 py-3.5 text-right font-mono font-semibold tabular-nums text-[var(--pastel-mint)]">
                              {rec.grossProfit > 0 ? formatUSD(rec.grossProfit, true) : '$0.00'}
                            </td>
                            <td className="whitespace-nowrap px-4 py-3.5 text-right font-mono tabular-nums text-[var(--pastel-amber)]">
                              {offsets > 0 ? `-${formatUSD(offsets)}` : '$0.00'}
                            </td>
                            <td
                              className="whitespace-nowrap px-4 py-3.5 text-right font-mono font-semibold tabular-nums"
                              style={{
                                color:
                                  rec.adjustedProfit > 0
                                    ? 'var(--pastel-sky)'
                                    : rec.adjustedProfit < 0
                                    ? 'var(--loss-ink)'
                                    : 'var(--ink-soft)',
                              }}
                            >
                              {formatUSD(rec.adjustedProfit, true)}
                            </td>
                            <td
                              className="whitespace-nowrap px-4 py-3.5 text-right font-mono font-semibold tabular-nums"
                              style={{
                                color:
                                  rec.netPnL > 0
                                    ? 'var(--ink-primary)'
                                    : rec.netPnL < 0
                                    ? 'var(--loss-ink)'
                                    : 'var(--ink-soft)',
                              }}
                            >
                              {formatUSD(rec.netPnL, true)}
                            </td>
                          </tr>

                          {isExpanded && hasItems && (
                            <tr className="bg-[var(--bg-inset)]/70">
                              <td colSpan={7} className="px-5 py-4">
                                <div className="space-y-4">
                                  {rec.challenges.length > 0 && (
                                    <div className="space-y-2">
                                      <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.06em] text-[var(--ink-soft)]">
                                        Challenges ({rec.challenges.length})
                                      </p>
                                      <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
                                        {rec.challenges.map((c) => {
                                          const tot = getChallengeTotal(c);
                                          return (
                                            <div
                                              key={c.id}
                                              className="flex items-center justify-between rounded-[14px] border border-[var(--border-line)] bg-[var(--bg-surface)] px-4 py-3"
                                            >
                                              <div className="min-w-0">
                                                <p className="truncate text-[13px] font-medium text-[var(--ink-primary)]">
                                                  {c.account_name}
                                                </p>
                                                <p className="mt-0.5 text-[11px] text-[var(--ink-soft)]">
                                                  {traderMap.get(c.trader_id) || 'Trader'} · Purchased{' '}
                                                  {c.purchase_date}
                                                </p>
                                              </div>
                                              <span
                                                className="font-mono text-[13px] font-semibold tabular-nums"
                                                style={{
                                                  color:
                                                    tot >= 0
                                                      ? 'var(--pastel-mint)'
                                                      : 'var(--loss-ink)',
                                                }}
                                              >
                                                {formatUSD(tot, true)}
                                              </span>
                                            </div>
                                          );
                                        })}
                                      </div>
                                    </div>
                                  )}

                                  {rec.payouts.length > 0 && (
                                    <div className="space-y-2">
                                      <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.06em] text-[var(--ink-soft)]">
                                        Personal Payouts ({rec.payouts.length})
                                      </p>
                                      <div className="flex flex-wrap gap-2.5">
                                        {rec.payouts.map((p) => (
                                          <div
                                            key={p.id}
                                            className="rounded-[12px] border border-[var(--border-line)] bg-[var(--bg-surface)] px-3.5 py-2 font-mono text-[12px] text-[var(--pastel-amber)]"
                                          >
                                            -{formatUSD(p.amount)} ·{' '}
                                            <span className="text-[var(--ink-soft)]">
                                              {traderMap.get(p.trader_id) || 'Trader'}
                                            </span>
                                          </div>
                                        ))}
                                      </div>
                                    </div>
                                  )}
                                </div>
                              </td>
                            </tr>
                          )}
                        </Fragment>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
