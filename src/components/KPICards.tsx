'use client';

import React, { useMemo } from 'react';
import { Challenge, Payout } from '@/lib/db';
import {
  TrendingUp,
  TrendingDown,
  DollarSign,
  ArrowDownToLine,
  Activity,
  Layers,
  HelpCircle,
  ShieldCheck,
} from 'lucide-react';

interface KPICardsProps {
  challenges: Challenge[];
  payouts?: Payout[];
  startDate?: string;
  endDate?: string;
}

export default function KPICards({ challenges, payouts = [] }: KPICardsProps) {
  // 1. Personal Payouts = Sum of all personal payouts
  const totalPayouts = useMemo(() => {
    return payouts.reduce((sum, p) => sum + (p.amount || 0), 0);
  }, [payouts]);

  // Helper: calculate total PnL for a challenge
  const getChallengeTotal = (c: Challenge) => {
    return (
      (c.cost || 0) +
      (c.phase2_day1 || 0) +
      (c.phase3_day2 || 0) +
      (c.phase4_funded_day1 || 0) +
      (c.phase5_funded_day2 || 0) +
      (c.phase6_funded_day3 || 0) +
      (c.phase7_funded_day4 || 0) +
      (c.phase8_funded_day5 || 0) +
      (c.phase9_payout || 0)
    );
  };

  const challengeTotals = useMemo(() => challenges.map(getChallengeTotal), [challenges]);

  // 3. Total Benefices = Sum of positive challenge totals
  const totalBenefices = useMemo(() => {
    return challengeTotals.filter((t) => t > 0).reduce((sum, t) => sum + t, 0);
  }, [challengeTotals]);

  // 4. Total Pertes = Sum of negative challenge totals
  const totalPertes = useMemo(() => {
    return challengeTotals.filter((t) => t < 0).reduce((sum, t) => sum + t, 0);
  }, [challengeTotals]);

  // 5. Net PnL = Total Benefices + Total Pertes (THE DOMINANT METRIC)
  const netPnL = totalBenefices + totalPertes;

  // 6. Comptes Actifs = challenges whose cumulative total is still negative (cost not yet recovered)
  const activeAccounts = useMemo(() => {
    return challengeTotals.filter((t) => t < 0).length;
  }, [challengeTotals]);

  const profitableCount = useMemo(() => {
    return challengeTotals.filter((t) => t > 0).length;
  }, [challengeTotals]);

  const winRate = challenges.length > 0 ? (profitableCount / challenges.length) * 100 : 0;

  // 7. Bénéfices Ajustés = Total Benefices - absolute totals of negative challenges that have at least one positive phase value - totalPayouts
  const specialChallengesTotalLoss = useMemo(() => {
    return challenges.reduce((sum, c) => {
      const total = getChallengeTotal(c);
      if (total >= 0) return sum;

      const hasPositivePhase = [
        c.phase2_day1,
        c.phase3_day2,
        c.phase4_funded_day1,
        c.phase5_funded_day2,
        c.phase6_funded_day3,
        c.phase7_funded_day4,
        c.phase8_funded_day5,
        c.phase9_payout,
      ].some((val) => val !== null && val > 0);

      if (hasPositivePhase) {
        return sum + total;
      }
      return sum;
    }, 0);
  }, [challenges]);

  const adjustedBenefices = totalBenefices + specialChallengesTotalLoss - totalPayouts;

  // 8. Daily losses & Investment from challenges
  const getDailyLosses = (c: Challenge): number => {
    const dailyPhases = [
      c.phase2_day1,
      c.phase3_day2,
      c.phase4_funded_day1,
      c.phase5_funded_day2,
      c.phase6_funded_day3,
      c.phase7_funded_day4,
      c.phase8_funded_day5,
    ];

    return dailyPhases.reduce<number>((sum: number, phaseVal) => {
      if (typeof phaseVal === 'number' && phaseVal < 0) {
        return sum + Math.abs(phaseVal);
      }
      return sum;
    }, 0);
  };

  const totalPurchaseCost = useMemo(() => {
    return challenges.reduce((sum, c) => sum + Math.abs(c.cost || 0), 0);
  }, [challenges]);

  const totalDailyLosses = useMemo(() => {
    return challenges.reduce((sum, c) => sum + getDailyLosses(c), 0);
  }, [challenges]);

  const totalInvestmentWithDailyDebt = totalPurchaseCost + totalDailyLosses;
  const countChallenges = challenges.length;
  const avgCostPerChallenge = countChallenges > 0 ? totalInvestmentWithDailyDebt / countChallenges : 0;

  // High water mark calculation
  const highWaterMark = useMemo(() => {
    let running = 0;
    let peak = 0;
    for (const val of challengeTotals) {
      running += val;
      if (running > peak) peak = running;
    }
    return peak;
  }, [challengeTotals]);

  // Format currency helpers
  const formatCurrency = (val: number, showSign = false) => {
    const formatted = new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
    }).format(Math.abs(val));

    if (val === 0) return formatted;
    if (showSign) {
      return val > 0 ? `+${formatted}` : `-${formatted}`;
    }
    return val < 0 ? `-${formatted}` : formatted;
  };

  return (
    <div className="flex flex-col gap-3.5">
      {/* NIVEAU 1 — CARTE HERO PILIER : PnL NET GLOBAL CONSOLIDÉ */}
      <div className="relative overflow-hidden rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs transition-colors dark:border-white/[0.08] dark:bg-[#0f1117] sm:p-6">
        {/* Subtle luminous top border glow */}
        <div
          className={`pointer-events-none absolute inset-x-0 top-0 h-[2px] ${
            netPnL >= 0
              ? 'bg-gradient-to-r from-transparent via-emerald-500 to-transparent'
              : 'bg-gradient-to-r from-transparent via-rose-500 to-transparent'
          }`}
        />

        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          {/* Main Net PnL number */}
          <div className="flex flex-col">
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-bold uppercase tracking-[0.2em] text-slate-500 dark:text-zinc-400">
                Consolidated Net PnL
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-mono font-semibold ${
                  netPnL >= 0
                    ? 'border border-emerald-500/20 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                    : 'border border-rose-500/20 bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300'
                }`}
              >
                {netPnL >= 0 ? <TrendingUp className="h-3.5 w-3.5" /> : <TrendingDown className="h-3.5 w-3.5" />}
                {netPnL >= 0 ? 'Profitable' : 'Drawdown Alert'}
              </span>
            </div>

            <div className="mt-1.5 flex items-baseline gap-3">
              <h1
                className={`font-mono text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight ${
                  netPnL >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                }`}
              >
                {formatCurrency(netPnL, true)}
              </h1>
            </div>
          </div>

          {/* Sub-telemetry strip */}
          <div className="flex flex-wrap items-center gap-4 sm:gap-8 border-t border-slate-100 pt-4 lg:border-t-0 lg:pt-0 dark:border-white/[0.06]">
            {/* Win Rate */}
            <div className="flex flex-col">
              <span className="text-xs font-mono font-medium uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                Win Rate
              </span>
              <span className="font-mono text-base sm:text-lg font-bold text-slate-900 dark:text-zinc-100">
                {winRate.toFixed(1)}%
              </span>
              <span className="text-[11px] font-mono text-slate-400 dark:text-zinc-500">
                {profitableCount}W / {challenges.length - profitableCount}L
              </span>
            </div>

            <div className="hidden h-9 w-px bg-slate-200 sm:block dark:bg-white/[0.08]" />

            {/* High-Water Mark */}
            <div className="flex flex-col">
              <span className="text-xs font-mono font-medium uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                High-Water Mark
              </span>
              <span className="font-mono text-base sm:text-lg font-bold text-slate-900 dark:text-zinc-100">
                +{formatCurrency(highWaterMark)}
              </span>
              <span className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                <ShieldCheck className="h-3 w-3" /> Peak Equity
              </span>
            </div>

            <div className="hidden h-9 w-px bg-slate-200 sm:block dark:bg-white/[0.08]" />

            {/* Accounts Ratio */}
            <div className="flex flex-col">
              <span className="text-xs font-mono font-medium uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                Active / Total
              </span>
              <span className="font-mono text-base sm:text-lg font-bold text-slate-900 dark:text-zinc-100">
                {activeAccounts} <span className="text-xs font-normal text-slate-400 dark:text-zinc-500">/ {challenges.length}</span>
              </span>
              <span className="text-[11px] font-mono text-slate-400 dark:text-zinc-500">
                Challenge Accounts
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* NIVEAU 2 — 5 CARTES SECONDAIRES HOMOGÈNES (Stitch Approved Grid) */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        {/* 1. Gross Profits */}
        <div className="rounded-xl border border-slate-200/80 bg-white p-3.5 shadow-xs transition hover:border-slate-300 dark:border-white/[0.08] dark:bg-[#0f1117] dark:hover:border-white/15">
          <div className="flex items-center justify-between text-xs font-mono font-medium uppercase tracking-wider text-slate-500 dark:text-zinc-400">
            <span>Gross Profits</span>
            <TrendingUp className="h-3.5 w-3.5 text-emerald-500 dark:text-emerald-400" />
          </div>
          <div className="mt-1.5 font-mono text-lg sm:text-xl font-bold text-emerald-600 dark:text-emerald-400">
            +{formatCurrency(totalBenefices)}
          </div>
          <p className="mt-1 text-[11px] font-mono text-slate-400 dark:text-zinc-500">
            Sum of profitable runs
          </p>
        </div>

        {/* 2. Adjusted Net */}
        <div className="rounded-xl border border-slate-200/80 bg-white p-3.5 shadow-xs transition hover:border-slate-300 dark:border-white/[0.08] dark:bg-[#0f1117] dark:hover:border-white/15">
          <div className="flex items-center justify-between text-xs font-mono font-medium uppercase tracking-wider text-slate-500 dark:text-zinc-400">
            <span className="flex items-center gap-1">
              Adjusted Net
              <span title="Bénéfices après déduction des pertes avec phases positives et des retraits personnels">
                <HelpCircle className="h-3 w-3 text-slate-400 dark:text-zinc-500" />
              </span>
            </span>
            <Activity className="h-3.5 w-3.5 text-violet-500 dark:text-violet-400" />
          </div>
          <div className={`mt-1.5 font-mono text-lg sm:text-xl font-bold ${
            adjustedBenefices >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
          }`}>
            {formatCurrency(adjustedBenefices, true)}
          </div>
          <p className="mt-1 text-[11px] font-mono text-slate-400 dark:text-zinc-500">
            After payout &amp; partial offset
          </p>
        </div>

        {/* 3. Total Capital Debt */}
        <div className="rounded-xl border border-slate-200/80 bg-white p-3.5 shadow-xs transition hover:border-slate-300 dark:border-white/[0.08] dark:bg-[#0f1117] dark:hover:border-white/15">
          <div className="flex items-center justify-between text-xs font-mono font-medium uppercase tracking-wider text-slate-500 dark:text-zinc-400">
            <span>Capital Debt</span>
            <DollarSign className="h-3.5 w-3.5 text-amber-500 dark:text-amber-400" />
          </div>
          <div className="mt-1.5 font-mono text-lg sm:text-xl font-bold text-slate-900 dark:text-zinc-100">
            {formatCurrency(totalInvestmentWithDailyDebt)}
          </div>
          <p className="mt-1 text-[11px] font-mono text-slate-400 dark:text-zinc-500">
            {formatCurrency(totalPurchaseCost)} fees + {formatCurrency(totalDailyLosses)} loss
          </p>
        </div>

        {/* 4. Active Accounts */}
        <div className="rounded-xl border border-slate-200/80 bg-white p-3.5 shadow-xs transition hover:border-slate-300 dark:border-white/[0.08] dark:bg-[#0f1117] dark:hover:border-white/15">
          <div className="flex items-center justify-between text-xs font-mono font-medium uppercase tracking-wider text-slate-500 dark:text-zinc-400">
            <span>Active Accounts</span>
            <Layers className="h-3.5 w-3.5 text-violet-500 dark:text-violet-400" />
          </div>
          <div className="mt-1.5 font-mono text-lg sm:text-xl font-bold text-slate-900 dark:text-zinc-100">
            {activeAccounts} <span className="text-xs font-normal text-slate-400 dark:text-zinc-500">/ {challenges.length}</span>
          </div>
          <p className="mt-1 text-[11px] font-mono text-slate-400 dark:text-zinc-500">
            Avg cost: {formatCurrency(avgCostPerChallenge)}
          </p>
        </div>

        {/* 5. Cash Withdrawn (Payouts) */}
        <div className="col-span-2 rounded-xl border border-slate-200/80 bg-white p-3.5 shadow-xs transition hover:border-slate-300 dark:border-white/[0.08] dark:bg-[#0f1117] dark:hover:border-white/15 lg:col-span-1">
          <div className="flex items-center justify-between text-xs font-mono font-medium uppercase tracking-wider text-slate-500 dark:text-zinc-400">
            <span>Cash Withdrawn</span>
            <ArrowDownToLine className="h-3.5 w-3.5 text-emerald-500 dark:text-emerald-400" />
          </div>
          <div className="mt-1.5 font-mono text-lg sm:text-xl font-bold text-emerald-600 dark:text-emerald-400">
            {formatCurrency(totalPayouts)}
          </div>
          <p className="mt-1 text-[11px] font-mono text-slate-400 dark:text-zinc-500">
            {payouts.length} verified payout{payouts.length > 1 ? 's' : ''}
          </p>
        </div>
      </div>
    </div>
  );
}
