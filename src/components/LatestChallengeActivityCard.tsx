'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import { ArrowUpRight, Clock, Layers } from 'lucide-react';
import type { Challenge, Trader } from '@/lib/db';
import { FUNDED_PHASE_FIELDS, getChallengeTotal } from '@/lib/challengePhases';

interface LatestChallengeActivityCardProps {
  traders: Trader[];
  challenges: Challenge[];
  selectedTraderId: string;
}

interface ActivityStep {
  label: string;
  value: number;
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

function formatTimestamp(iso?: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: 'UTC',
  }).format(d);
}

function buildActivitySteps(c: Challenge): ActivityStep[] {
  const steps: ActivityStep[] = [];

  if (c.cost !== null && c.cost !== undefined && c.cost !== 0) {
    steps.push({ label: 'Cost', value: c.cost });
  }
  if (c.phase2_day1 !== null && c.phase2_day1 !== undefined) {
    steps.push({ label: 'Eval D1', value: c.phase2_day1 });
  }
  if (c.phase3_day2 !== null && c.phase3_day2 !== undefined) {
    steps.push({ label: 'Eval D2', value: c.phase3_day2 });
  }

  for (const field of FUNDED_PHASE_FIELDS) {
    const val = c[field.key];
    if (val !== null && val !== undefined) {
      steps.push({ label: field.shortLabel, value: val });
    }
  }

  if (c.phase9_payout !== null && c.phase9_payout !== undefined) {
    steps.push({ label: 'Payout', value: c.phase9_payout });
  }

  return steps;
}

function getLastTouchedMs(c: Challenge): number {
  const ts = c.updated_at || c.created_at;
  if (ts) {
    const parsed = new Date(ts).getTime();
    if (!Number.isNaN(parsed)) return parsed;
  }
  if (c.purchase_date) {
    const parsed = new Date(`${c.purchase_date}T00:00:00Z`).getTime();
    if (!Number.isNaN(parsed)) return parsed;
  }
  return 0;
}

export function LatestChallengeActivityCard({
  traders,
  challenges,
  selectedTraderId,
}: LatestChallengeActivityCardProps) {
  const latest = useMemo(() => {
    const scoped =
      selectedTraderId !== 'all'
        ? challenges.filter((c) => c.trader_id === selectedTraderId)
        : challenges;

    if (scoped.length === 0) return null;

    let best = scoped[0];
    let bestMs = getLastTouchedMs(best);

    for (let i = 1; i < scoped.length; i += 1) {
      const candidate = scoped[i];
      const candidateMs = getLastTouchedMs(candidate);
      if (candidateMs > bestMs) {
        best = candidate;
        bestMs = candidateMs;
      }
    }

    const traderName =
      traders.find((t) => t.id === best.trader_id)?.name || 'Unknown Trader';

    return {
      traderId: best.trader_id,
      traderName,
      challenge: best,
      steps: buildActivitySteps(best),
      total: getChallengeTotal(best),
      updatedLabel: formatTimestamp(best.updated_at || best.created_at),
    };
  }, [traders, challenges, selectedTraderId]);

  if (!latest) {
    return null;
  }

  const { traderId, traderName, challenge, steps, total, updatedLabel } = latest;
  const isPositive = total > 0;
  const isNegative = total < 0;

  return (
    <section className="bento-card p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <h2 className="text-[16px] font-semibold tracking-[-0.025em] text-[var(--ink-primary)]">
            Latest Challenge Activity
          </h2>
          {updatedLabel && (
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[var(--ink-soft)]">
              <Clock className="h-3 w-3" />
              Updated {updatedLabel} UTC
            </span>
          )}
        </div>

        <Link
          href={`/challenges?trader=${encodeURIComponent(traderId)}`}
          className="inline-flex items-center gap-1 text-[12px] font-medium text-[var(--ink-soft)] transition-colors hover:text-[var(--ink-primary)]"
        >
          View in Challenges
          <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      <div className="inset-tile flex flex-col gap-4 p-5">
        {/* Top row: Trader ID + Challenge info on left, Challenge Total on right */}
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <span className="text-[20px] font-semibold tracking-[-0.03em] text-[var(--ink-primary)]">
                {traderName}
              </span>
              <span className="font-mono text-[13px] font-medium text-[var(--ink-body)]">
                {challenge.account_name}
              </span>
              {challenge.prop_firm && (
                <span className="font-mono text-[12px] text-[var(--ink-soft)]">
                  · {challenge.prop_firm}
                </span>
              )}
            </div>

            <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px] text-[var(--ink-soft)]">
              <span>Opened {challenge.purchase_date}</span>
              {challenge.closed_date ? (
                <span>Closed {challenge.closed_date}</span>
              ) : (
                <span className="text-[var(--ink-body)]">Open</span>
              )}
            </div>
          </div>

          <div className="text-left sm:text-right">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.06em] text-[var(--ink-soft)]">
              Challenge Total
            </p>
            <p
              className="mt-0.5 font-mono text-[28px] font-semibold leading-none tracking-[-0.03em] tabular-nums"
              style={{
                color: isPositive
                  ? 'var(--pastel-mint)'
                  : isNegative
                    ? 'var(--loss-ink)'
                    : 'var(--ink-primary)',
              }}
            >
              {formatCurrency(total, true)}
            </p>
          </div>
        </div>

        {/* Recorded activity breakdown */}
        <div className="border-t border-[var(--border-line)] pt-3.5">
          <p className="mb-2.5 inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.06em] text-[var(--ink-soft)]">
            <Layers className="h-3 w-3" />
            Recorded Activity ({steps.length})
          </p>

          {steps.length === 0 ? (
            <p className="text-[12px] text-[var(--ink-soft)]">
              No phase activity recorded yet.
            </p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {steps.map((step, idx) => (
                <div
                  key={`${step.label}-${idx}`}
                  className="flex items-center gap-2 rounded-[10px] border border-[var(--border-line)] bg-[var(--bg-surface)] px-3 py-1.5 font-mono text-[12px] tabular-nums"
                >
                  <span className="text-[var(--ink-soft)]">{step.label}</span>
                  <span
                    className="font-semibold"
                    style={{
                      color:
                        step.value > 0
                          ? 'var(--pastel-mint)'
                          : step.value < 0
                            ? 'var(--loss-ink)'
                            : 'var(--ink-body)',
                    }}
                  >
                    {formatCurrency(step.value, true)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
