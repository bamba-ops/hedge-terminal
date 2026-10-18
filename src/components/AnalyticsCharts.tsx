'use client';

import { useMemo, useState } from 'react';
import { useTheme } from 'next-themes';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Cell,
  ReferenceLine,
} from 'recharts';
import { Challenge } from '@/lib/db';
import { ArrowUpRight, ArrowDownRight, BarChart3, LineChart, ShieldCheck } from 'lucide-react';
import { useIsMounted } from '@/lib/useMounted';

interface AnalyticsChartsProps {
  challenges: Challenge[];
}

export default function AnalyticsCharts({ challenges }: AnalyticsChartsProps) {
  const { resolvedTheme } = useTheme();
  const mounted = useIsMounted();
  const [viewMode, setViewMode] = useState<'equity' | 'distribution'>('equity');

  const isDark = !mounted || resolvedTheme === 'dark';

  // 1. Calculate challenge totals and sort chronologically
  const sortedData = useMemo(() => {
    return [...challenges]
      .sort((a, b) => new Date(a.purchase_date).getTime() - new Date(b.purchase_date).getTime())
      .map((c) => {
        const total =
          (c.cost || 0) +
          (c.phase2_day1 || 0) +
          (c.phase3_day2 || 0) +
          (c.phase4_funded_day1 || 0) +
          (c.phase5_funded_day2 || 0) +
          (c.phase6_funded_day3 || 0) +
          (c.phase7_funded_day4 || 0) +
          (c.phase8_funded_day5 || 0) +
          (c.phase9_payout || 0);

        return {
          id: c.id,
          name: c.account_name.split('-').pop() || c.account_name,
          fullName: c.account_name,
          date: c.purchase_date,
          pnl: total,
          cost: Math.abs(c.cost || 0),
        };
      });
  }, [challenges]);

  // 2. Generate running equity curve
  const equityCurveData = useMemo(() => {
    const data: Array<(typeof sortedData)[number] & { equity: number }> = [];
    let runningSum = 0;
    for (const d of sortedData) {
      runningSum += d.pnl;
      data.push({
        ...d,
        equity: runningSum,
      });
    }
    return data;
  }, [sortedData]);

  // Statistics
  const stats = useMemo(() => {
    const grossGains = sortedData.filter((d) => d.pnl > 0).reduce((sum, d) => sum + d.pnl, 0);
    const grossLosses = Math.abs(sortedData.filter((d) => d.pnl < 0).reduce((sum, d) => sum + d.pnl, 0));
    const profitFactor = grossLosses > 0 ? (grossGains / grossLosses).toFixed(2) : grossGains > 0 ? '∞' : '0.00';
    const winCount = sortedData.filter((d) => d.pnl > 0).length;
    const winRate = sortedData.length > 0 ? ((winCount / sortedData.length) * 100).toFixed(1) : '0.0';

    // Max Drawdown calculation
    let peak = 0;
    let maxDrawdown = 0;
    let running = 0;
    for (const d of sortedData) {
      running += d.pnl;
      if (running > peak) peak = running;
      const dd = peak - running;
      if (dd > maxDrawdown) maxDrawdown = dd;
    }
    const maxDrawdownPct = peak > 0 ? ((maxDrawdown / peak) * 100).toFixed(1) : '0.0';

    return { profitFactor, winRate, maxDrawdown, maxDrawdownPct };
  }, [sortedData]);

  // Format Currency
  const formatVal = (val: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: 0,
    }).format(val);
  };

  const formatDateTick = (value: string) => {
    const [year, month, day] = value.split('-').map(Number);
    const date = new Date(year, (month || 1) - 1, day || 1);

    return new Intl.DateTimeFormat('fr-FR', {
      day: '2-digit',
      month: '2-digit',
    }).format(date);
  };

  const formatDateLabel = (value: string) => {
    const [year, month, day] = value.split('-').map(Number);
    const date = new Date(year, (month || 1) - 1, day || 1);

    return new Intl.DateTimeFormat('fr-FR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(date);
  };

  const netPnL = sortedData.reduce((sum, item) => sum + item.pnl, 0);

  const chartTheme = {
    grid: isDark ? 'rgba(255, 255, 255, 0.05)' : '#e2e8f0',
    refLine: isDark ? 'rgba(255, 255, 255, 0.15)' : '#cbd5e1',
    axisText: isDark ? '#71717a' : '#64748b',
    tooltipBg: isDark ? '#0f1117' : '#ffffff',
    tooltipBorder: isDark ? 'rgba(255, 255, 255, 0.1)' : '#e2e8f0',
    tooltipColor: isDark ? '#fafafa' : '#0f172a',
  };

  if (challenges.length === 0) {
    return (
      <div className="flex min-h-[300px] flex-col items-center justify-center rounded-xl border border-slate-200/80 bg-white p-6 text-center shadow-xs transition-colors dark:border-white/[0.08] dark:bg-[#0f1117]">
        <div className="mb-3 rounded-xl border border-slate-200 bg-slate-50 p-3 text-slate-400 dark:border-white/10 dark:bg-white/[0.03] dark:text-zinc-500">
          <LineChart className="h-6 w-6" />
        </div>
        <h4 className="text-sm font-mono font-bold uppercase tracking-wider text-slate-800 dark:text-zinc-200">
          No Trading Data Recorded
        </h4>
        <p className="mt-1 max-w-[320px] text-xs text-slate-500 dark:text-zinc-500">
          Add your first prop firm challenge to visualize running equity progression and performance curves.
        </p>
      </div>
    );
  }

  return (
    <div className="relative overflow-hidden rounded-xl border border-slate-200/80 bg-white p-4 shadow-xs transition-colors dark:border-white/[0.08] dark:bg-[#0f1117] sm:p-5">
      {/* Header with Switcher */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h4 className="font-mono text-sm font-bold uppercase tracking-wider text-slate-900 dark:text-zinc-100 sm:text-base">
              {viewMode === 'equity' ? 'Running Equity Curve' : 'Account Performance Distribution'}
            </h4>
            <span
              className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-mono font-bold ${
                netPnL >= 0
                  ? 'border border-emerald-500/20 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                  : 'border border-rose-500/20 bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300'
              }`}
            >
              {netPnL >= 0 ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
              <span>{netPnL >= 0 ? `+${formatVal(netPnL)}` : formatVal(netPnL)}</span>
            </span>
          </div>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-zinc-400">
            {viewMode === 'equity'
              ? 'Chronological cumulative equity curve across all evaluation and funded phases.'
              : 'Individual account PnL distribution and evaluation outcomes.'}
          </p>
        </div>

        {/* View mode toggle */}
        <div className="flex items-center rounded-lg border border-slate-200 bg-slate-100/70 p-0.5 text-xs font-mono dark:border-white/[0.08] dark:bg-white/[0.03]">
          <button
            type="button"
            onClick={() => setViewMode('equity')}
            className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 transition-all ${
              viewMode === 'equity'
                ? 'bg-white font-semibold text-violet-600 shadow-xs dark:bg-white/10 dark:text-violet-400'
                : 'text-slate-600 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-200'
            }`}
          >
            <LineChart className="h-3.5 w-3.5" />
            <span>Equity Curve</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('distribution')}
            className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 transition-all ${
              viewMode === 'distribution'
                ? 'bg-white font-semibold text-violet-600 shadow-xs dark:bg-white/10 dark:text-violet-400'
                : 'text-slate-600 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-200'
            }`}
          >
            <BarChart3 className="h-3.5 w-3.5" />
            <span>Distribution</span>
          </button>
        </div>
      </div>

      {/* Chart Canvas */}
      <div className="h-64 w-full font-mono lg:h-72">
        <ResponsiveContainer width="100%" height="100%">
          {viewMode === 'equity' ? (
            <AreaChart data={equityCurveData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
              <defs>
                <linearGradient id="equityGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={netPnL >= 0 ? '#10b981' : '#f43f5e'} stopOpacity={0.25} />
                  <stop offset="95%" stopColor={netPnL >= 0 ? '#10b981' : '#f43f5e'} stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke={chartTheme.grid} vertical={false} />
              <ReferenceLine y={0} stroke={chartTheme.refLine} strokeDasharray="3 3" />
              <XAxis
                dataKey="date"
                stroke={chartTheme.axisText}
                fontSize={11}
                tickLine={false}
                axisLine={false}
                minTickGap={28}
                interval="preserveStartEnd"
                tickFormatter={formatDateTick}
              />
              <YAxis
                stroke={chartTheme.axisText}
                fontSize={11}
                tickLine={false}
                axisLine={false}
                tickFormatter={(v) => `${v >= 0 ? '+' : ''}${formatVal(v)}`}
              />
              <Tooltip
                content={({ active, payload }) => {
                  if (!active || !payload?.length) return null;
                  const item = payload[0].payload as (typeof equityCurveData)[number];
                  return (
                    <div className="rounded-xl border border-slate-200 bg-white/95 p-3 font-mono text-xs shadow-xl backdrop-blur-md dark:border-white/10 dark:bg-[#0f1117]/95">
                      <p className="text-[11px] text-slate-500 dark:text-zinc-400">{formatDateLabel(item.date)}</p>
                      <p className="mt-0.5 font-bold text-slate-900 dark:text-zinc-100">{item.fullName}</p>
                      <div className="mt-2 space-y-1 border-t border-slate-100 pt-2 dark:border-white/[0.06]">
                        <div className="flex justify-between gap-4">
                          <span className="text-slate-500 dark:text-zinc-400">Account PnL:</span>
                          <span className={`font-bold ${item.pnl >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                            {item.pnl >= 0 ? `+${formatVal(item.pnl)}` : formatVal(item.pnl)}
                          </span>
                        </div>
                        <div className="flex justify-between gap-4">
                          <span className="text-slate-500 dark:text-zinc-400">Cumulative Net:</span>
                          <span className="font-bold text-slate-900 dark:text-zinc-100">
                            {item.equity >= 0 ? `+${formatVal(item.equity)}` : formatVal(item.equity)}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                }}
              />
              <Area
                type="monotone"
                dataKey="equity"
                stroke={netPnL >= 0 ? '#10b981' : '#f43f5e'}
                strokeWidth={2.5}
                fill="url(#equityGradient)"
              />
            </AreaChart>
          ) : (
            <BarChart data={sortedData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={chartTheme.grid} vertical={false} />
              <ReferenceLine y={0} stroke={chartTheme.refLine} strokeDasharray="3 3" />
              <XAxis
                dataKey="name"
                stroke={chartTheme.axisText}
                fontSize={11}
                tickLine={false}
                axisLine={false}
                minTickGap={20}
              />
              <YAxis
                stroke={chartTheme.axisText}
                fontSize={11}
                tickLine={false}
                axisLine={false}
                tickFormatter={(v) => `${v >= 0 ? '+' : ''}${formatVal(v)}`}
              />
              <Tooltip
                content={({ active, payload }) => {
                  if (!active || !payload?.length) return null;
                  const item = payload[0].payload as (typeof sortedData)[number];
                  return (
                    <div className="rounded-xl border border-slate-200 bg-white/95 p-3 font-mono text-xs shadow-xl backdrop-blur-md dark:border-white/10 dark:bg-[#0f1117]/95">
                      <p className="text-[11px] text-slate-500 dark:text-zinc-400">{formatDateLabel(item.date)}</p>
                      <p className="mt-0.5 font-bold text-slate-900 dark:text-zinc-100">{item.fullName}</p>
                      <div className="mt-2 flex justify-between gap-4 border-t border-slate-100 pt-2 dark:border-white/[0.06]">
                        <span className="text-slate-500 dark:text-zinc-400">Net Outcome:</span>
                        <span className={`font-bold ${item.pnl >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                          {item.pnl >= 0 ? `+${formatVal(item.pnl)}` : formatVal(item.pnl)}
                        </span>
                      </div>
                    </div>
                  );
                }}
              />
              <Bar dataKey="pnl" radius={[4, 4, 0, 0]}>
                {sortedData.map((entry) => (
                  <Cell
                    key={entry.id}
                    fill={entry.pnl >= 0 ? '#10b981' : '#f43f5e'}
                    fillOpacity={0.85}
                  />
                ))}
              </Bar>
            </BarChart>
          )}
        </ResponsiveContainer>
      </div>

      {/* Institutional Risk Statistics Footer Bar */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3 text-xs font-mono dark:border-white/[0.06]">
        <div className="flex items-center gap-1.5 text-slate-500 dark:text-zinc-400">
          <ShieldCheck className="h-4 w-4 text-violet-500 dark:text-violet-400" />
          <span>Institutional Risk Telemetry</span>
        </div>

        <div className="flex flex-wrap items-center gap-4 sm:gap-6 text-slate-700 dark:text-zinc-300">
          <div>
            <span className="text-slate-500 dark:text-zinc-400">Max Drawdown: </span>
            <span className="font-bold text-rose-600 dark:text-rose-400">
              -{formatVal(stats.maxDrawdown)} ({stats.maxDrawdownPct}%)
            </span>
          </div>

          <div className="hidden h-3 w-px bg-slate-200 dark:bg-white/10 sm:block" />

          <div>
            <span className="text-slate-500 dark:text-zinc-400">Profit Factor: </span>
            <span className="font-bold text-slate-900 dark:text-zinc-100">{stats.profitFactor}</span>
          </div>

          <div className="hidden h-3 w-px bg-slate-200 dark:bg-white/10 sm:block" />

          <div>
            <span className="text-slate-500 dark:text-zinc-400">Win Rate: </span>
            <span className="font-bold text-emerald-600 dark:text-emerald-400">{stats.winRate}%</span>
          </div>
        </div>
      </div>
    </div>
  );
}
