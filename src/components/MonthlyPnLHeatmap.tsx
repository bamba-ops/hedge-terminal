'use client';

import { useMemo, useState } from 'react';
import type { MonthCell } from '@/lib/overviewMetrics';

interface MonthlyPnLHeatmapProps {
  cells: MonthCell[];
  availableYears: number[];
}

function formatCompactUSD(val: number) {
  const formatted = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(Math.abs(val));
  if (val === 0) return '$0';
  return val > 0 ? `+${formatted}` : `-${formatted}`;
}

export function MonthlyPnLHeatmap({ cells, availableYears }: MonthlyPnLHeatmapProps) {
  const [selectedYear, setSelectedYear] = useState<number>(
    availableYears[0] || new Date().getFullYear()
  );

  const yearCells = useMemo(
    () => cells.filter((c) => c.year === selectedYear),
    [cells, selectedYear]
  );

  const maxAbs = useMemo(() => {
    const vals = yearCells.map((c) => Math.abs(c.pnl));
    return Math.max(...vals, 1);
  }, [yearCells]);

  const yearTotal = useMemo(
    () => yearCells.reduce((sum, c) => sum + c.pnl, 0),
    [yearCells]
  );

  return (
    <section className="bento-card p-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-[18px] font-semibold tracking-[-0.03em] text-[var(--ink-primary)]">
            Monthly PnL Heatmap
          </h2>
          <p className="mt-1 text-[13px] text-[var(--ink-soft)]">
            Net realized performance by month ({selectedYear} total:{' '}
            <span
              className="font-mono font-semibold tabular-nums"
              style={{ color: yearTotal >= 0 ? 'var(--pastel-mint)' : 'var(--loss-ink)' }}
            >
              {formatCompactUSD(yearTotal)}
            </span>
            )
          </p>
        </div>

        {availableYears.length > 1 && (
          <div className="flex items-center gap-2">
            {availableYears.map((yr) => (
              <button
                key={yr}
                type="button"
                onClick={() => setSelectedYear(yr)}
                className={`h-8 rounded-full px-3.5 font-mono text-[12px] font-medium transition-colors cursor-pointer ${
                  yr === selectedYear
                    ? 'pill-primary'
                    : 'pill-secondary text-[var(--ink-soft)]'
                }`}
              >
                {yr}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
        {yearCells.map((cell) => {
          const intensity = cell.count > 0 ? Math.max(0.18, Math.min(1, Math.abs(cell.pnl) / maxAbs)) : 0;
          const isPositive = cell.pnl > 0;
          const isNegative = cell.pnl < 0;

          const bgStyle =
            cell.count === 0
              ? undefined
              : isPositive
              ? {
                  backgroundColor: `rgba(97, 201, 133, ${(0.12 + intensity * 0.32).toFixed(2)})`,
                  borderColor: `rgba(97, 201, 133, ${(0.25 + intensity * 0.4).toFixed(2)})`,
                }
              : isNegative
              ? {
                  backgroundColor: `rgba(242, 116, 130, ${(0.1 + intensity * 0.28).toFixed(2)})`,
                  borderColor: `rgba(242, 116, 130, ${(0.22 + intensity * 0.35).toFixed(2)})`,
                }
              : undefined;

          return (
            <div
              key={cell.monthKey}
              style={bgStyle}
              className="inset-tile flex flex-col justify-between gap-3 p-4 transition-colors"
            >
              <div className="flex items-center justify-between text-[11px] font-mono">
                <span className="font-semibold uppercase tracking-[0.04em] text-[var(--ink-soft)]">
                  {cell.label}
                </span>
                <span className="tabular-nums text-[var(--ink-soft)]">
                  {cell.count > 0 ? `${cell.count}` : '—'}
                </span>
              </div>

              <div
                className="font-mono text-[16px] font-semibold tracking-[-0.02em] tabular-nums"
                style={{
                  color:
                    cell.count === 0
                      ? 'var(--ink-soft)'
                      : isPositive
                      ? 'var(--pastel-mint)'
                      : isNegative
                      ? 'var(--loss-ink)'
                      : 'var(--ink-primary)',
                }}
              >
                {cell.count === 0 ? '—' : formatCompactUSD(cell.pnl)}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
