'use client';

import { useEffect, useState } from 'react';
import { useTheme } from 'next-themes';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ReferenceLine,
} from 'recharts';
import type { EquityPoint } from '@/lib/overviewMetrics';

interface EquityCurveCardProps {
  data: EquityPoint[];
  netPnL: number;
}

function formatUSD(val: number, compact = false) {
  const formatted = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: compact ? 0 : 2,
  }).format(Math.abs(val));
  if (val === 0) return formatted;
  return val > 0 ? `+${formatted}` : `-${formatted}`;
}

function formatShortDate(value: string) {
  const [y, m, d] = value.split('-').map(Number);
  if (!y || !m || !d) return value;
  return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' }).format(
    new Date(y, m - 1, d)
  );
}

export function EquityCurveCard({ data, netPnL }: EquityCurveCardProps) {
  const { resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMounted(true);
  }, []);

  const isDark = !mounted || resolvedTheme === 'dark';
  const strokeColor = netPnL >= 0 ? '#61c985' : '#f27482';

  return (
    <section className="bento-card flex h-full flex-col justify-between p-6">
      <div className="mb-6 flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2 className="text-[18px] font-semibold tracking-[-0.03em] text-[var(--ink-primary)]">
            Running Equity Curve
          </h2>
          <p className="mt-1 text-[13px] text-[var(--ink-soft)]">
            Cumulative net PnL across chronological challenge accounts.
          </p>
        </div>

        <span
          className="font-mono text-[14px] font-semibold tabular-nums"
          style={{ color: netPnL >= 0 ? 'var(--pastel-mint)' : 'var(--loss-ink)' }}
        >
          {formatUSD(netPnL)}
        </span>
      </div>

      {data.length === 0 ? (
        <div className="inset-tile flex h-64 items-center justify-center text-[13px] text-[var(--ink-soft)]">
          No challenge data for the selected range.
        </div>
      ) : (
        <div className="h-64 w-full sm:h-72">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 8, right: 8, left: 4, bottom: 0 }}>
              <defs>
                <linearGradient id="equityFillV2" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={strokeColor} stopOpacity={0.28} />
                  <stop offset="95%" stopColor={strokeColor} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke={isDark ? 'rgba(255,255,255,0.06)' : 'rgba(20,20,20,0.08)'}
              />
              <ReferenceLine
                y={0}
                stroke={isDark ? 'rgba(255,255,255,0.16)' : 'rgba(20,20,20,0.2)'}
                strokeDasharray="3 3"
              />
              <XAxis
                dataKey="date"
                tickFormatter={formatShortDate}
                stroke={isDark ? '#979797' : '#6e6e6e'}
                fontSize={11}
                tickLine={false}
                axisLine={false}
                minTickGap={32}
              />
              <YAxis
                tickFormatter={(v: number) => formatUSD(v, true)}
                stroke={isDark ? '#979797' : '#6e6e6e'}
                fontSize={11}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip
                content={({ active, payload }) => {
                  if (!active || !payload?.length) return null;
                  const pt = payload[0].payload as EquityPoint;
                  return (
                    <div className="rounded-[16px] border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-[12px] shadow-lg">
                      <p className="font-mono text-[11px] text-[var(--ink-soft)]">
                        {formatShortDate(pt.date)}
                      </p>
                      <p className="mt-0.5 font-medium text-[var(--ink-primary)]">
                        {pt.accountName}
                      </p>
                      <div className="mt-2 space-y-1 border-t border-[var(--border-line)] pt-1.5 font-mono tabular-nums">
                        <div className="flex justify-between gap-5">
                          <span className="text-[var(--ink-soft)]">Account</span>
                          <span style={{ color: pt.pnl >= 0 ? 'var(--pastel-mint)' : 'var(--loss-ink)' }}>
                            {formatUSD(pt.pnl)}
                          </span>
                        </div>
                        <div className="flex justify-between gap-5">
                          <span className="text-[var(--ink-soft)]">Cumulative</span>
                          <span className="font-semibold text-[var(--ink-primary)]">
                            {formatUSD(pt.equity)}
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
                stroke={strokeColor}
                strokeWidth={2}
                fill="url(#equityFillV2)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
}
