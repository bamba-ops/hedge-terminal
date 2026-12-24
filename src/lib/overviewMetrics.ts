import type { Challenge, Payout, Trader } from './db';
import {
  getChallengeDailyLosses,
  getChallengeTotal,
  hasPositiveChallengePhase,
} from './challengePhases';

export interface EquityPoint {
  id: string;
  date: string;
  accountName: string;
  pnl: number;
  equity: number;
}

export interface TraderRankItem {
  traderId: string;
  name: string;
  totalProfit: number;
  challengeCount: number;
}

export interface MonthCell {
  monthKey: string; // YYYY-MM
  year: number;
  monthIndex: number; // 0..11
  label: string;
  pnl: number;
  count: number;
}

export interface OverviewMetrics {
  netPnL: number;
  grossProfits: number;
  totalLosses: number;
  adjustedProfits: number;
  totalPayouts: number;
  activeAccounts: number;
  losingAccounts: number;
  profitableClosedAccounts: number;
  totalAccounts: number;
  monthlyAverage: number;
  dailyAverageMonFri: number;
  weekdayCount: number;
  activeMonthsCount: number;
  totalPurchaseCost: number;
  totalDailyLosses: number;
  totalInvestment: number;
  equityCurve: EquityPoint[];
  traderBreakdown: TraderRankItem[];
  monthlyHeatmap: MonthCell[];
  availableYears: number[];
}

function countWeekdaysInclusive(startStr: string, endStr: string): number {
  const [sy, sm, sd] = startStr.split('-').map(Number);
  const [ey, em, ed] = endStr.split('-').map(Number);
  if (!sy || !sm || !sd || !ey || !em || !ed) return 0;

  const curr = new Date(Date.UTC(sy, sm - 1, sd));
  const end = new Date(Date.UTC(ey, em - 1, ed));
  let count = 0;

  while (curr <= end) {
    const day = curr.getUTCDay();
    if (day !== 0 && day !== 6) count += 1;
    curr.setUTCDate(curr.getUTCDate() + 1);
  }
  return count;
}

const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function getTraderShareRate(traderName: string): number {
  return traderName.trim().toLowerCase() === 'momo' ? 0.2 : 0.5;
}

export function computeOverviewMetrics(
  challenges: Challenge[],
  payouts: Payout[],
  traders: Trader[]
): OverviewMetrics {
  let grossProfits = 0;
  let totalLosses = 0;
  let specialChallengesTotalLoss = 0;
  let activeAccounts = 0;
  let losingAccounts = 0;
  let profitableClosedAccounts = 0;
  let totalPurchaseCost = 0;
  let totalDailyLosses = 0;

  const recordedDates: string[] = [];
  const monthMap = new Map<string, { pnl: number; count: number }>();
  const traderProfitMap = new Map<string, { totalProfit: number; challengeCount: number }>();

  traders.forEach((t) => {
    traderProfitMap.set(t.id, { totalProfit: 0, challengeCount: 0 });
  });

  for (const c of challenges) {
    const total = getChallengeTotal(c);
    const effectiveDate = c.closed_date?.trim() || c.purchase_date;
    if (effectiveDate) recordedDates.push(effectiveDate);

    totalPurchaseCost += Math.abs(c.cost || 0);
    totalDailyLosses += getChallengeDailyLosses(c);

    if (total > 0) {
      grossProfits += total;
      profitableClosedAccounts += 1;
    } else if (total < 0) {
      totalLosses += total;
      losingAccounts += 1;
      if (hasPositiveChallengePhase(c)) {
        specialChallengesTotalLoss += total;
      }
    }

    // Active accounts: not yet closed & cost not yet recovered (or open without closed_date & payout)
    const isActive = !c.closed_date && (c.phase9_payout === null || c.phase9_payout === undefined) && total < 0;
    if (isActive) {
      activeAccounts += 1;
    }

    // Monthly aggregation
    if (effectiveDate && effectiveDate.length >= 7) {
      const monthKey = effectiveDate.slice(0, 7);
      const prev = monthMap.get(monthKey) || { pnl: 0, count: 0 };
      monthMap.set(monthKey, { pnl: prev.pnl + total, count: prev.count + 1 });
    }

    // Trader aggregation
    const tStats = traderProfitMap.get(c.trader_id) || { totalProfit: 0, challengeCount: 0 };
    tStats.totalProfit += total;
    tStats.challengeCount += 1;
    traderProfitMap.set(c.trader_id, tStats);
  }

  const totalPayouts = payouts.reduce((sum, p) => {
    if (p.payout_date) recordedDates.push(p.payout_date);
    return sum + (p.amount || 0);
  }, 0);

  const netPnL = grossProfits + totalLosses;
  const adjustedProfits = grossProfits + specialChallengesTotalLoss - totalPayouts;
  const totalInvestment = totalPurchaseCost + totalDailyLosses;

  // Weekdays & Daily / Monthly averages
  let weekdayCount = 0;
  if (recordedDates.length > 0) {
    const sortedDates = [...recordedDates].sort();
    weekdayCount = countWeekdaysInclusive(sortedDates[0], sortedDates[sortedDates.length - 1]);
  }
  const activeMonthsCount = monthMap.size;
  const dailyAverageMonFri = weekdayCount > 0 ? netPnL / weekdayCount : 0;
  const monthlyAverage = activeMonthsCount > 0 ? netPnL / activeMonthsCount : 0;

  // Chronological Running Equity Curve
  const sortedChallenges = [...challenges].sort((a, b) => {
    const da = a.closed_date?.trim() || a.purchase_date;
    const db = b.closed_date?.trim() || b.purchase_date;
    return da.localeCompare(db);
  });

  let runningEquity = 0;
  const equityCurve: EquityPoint[] = sortedChallenges.map((c) => {
    const pnl = getChallengeTotal(c);
    runningEquity += pnl;
    return {
      id: c.id,
      date: c.closed_date?.trim() || c.purchase_date,
      accountName: c.account_name,
      pnl,
      equity: runningEquity,
    };
  });

  // Trader Breakdown ranked highest to lowest Total Profit ONLY
  const traderNameById = new Map(traders.map((t) => [t.id, t.name]));
  const traderBreakdown: TraderRankItem[] = Array.from(traderProfitMap.entries())
    .filter(([, stats]) => stats.challengeCount > 0)
    .map(([traderId, stats]) => ({
      traderId,
      name: traderNameById.get(traderId) || 'Unknown Trader',
      totalProfit: stats.totalProfit,
      challengeCount: stats.challengeCount,
    }))
    .sort((a, b) => b.totalProfit - a.totalProfit);

  // Monthly PnL Heatmap across available years
  const yearSet = new Set<number>();
  monthMap.forEach((_, key) => {
    const y = Number(key.slice(0, 4));
    if (y) yearSet.add(y);
  });
  if (yearSet.size === 0) {
    yearSet.add(new Date().getFullYear());
  }
  const availableYears = Array.from(yearSet).sort((a, b) => b - a);

  const monthlyHeatmap: MonthCell[] = [];
  for (const year of availableYears) {
    for (let m = 0; m < 12; m += 1) {
      const monthKey = `${year}-${String(m + 1).padStart(2, '0')}`;
      const entry = monthMap.get(monthKey);
      monthlyHeatmap.push({
        monthKey,
        year,
        monthIndex: m,
        label: MONTH_SHORT[m],
        pnl: entry ? entry.pnl : 0,
        count: entry ? entry.count : 0,
      });
    }
  }

  return {
    netPnL,
    grossProfits,
    totalLosses,
    adjustedProfits,
    totalPayouts,
    activeAccounts,
    losingAccounts,
    profitableClosedAccounts,
    totalAccounts: challenges.length,
    monthlyAverage,
    dailyAverageMonFri,
    weekdayCount,
    activeMonthsCount,
    totalPurchaseCost,
    totalDailyLosses,
    totalInvestment,
    equityCurve,
    traderBreakdown,
    monthlyHeatmap,
    availableYears,
  };
}
