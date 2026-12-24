'use client';

import { useEffect, useMemo, useState } from 'react';
import { Clock } from 'lucide-react';
import type { EconomicEvent } from '@/lib/economicCalendar';

interface EconomicCalendarStripProps {
  events: EconomicEvent[];
}

interface DayGroup {
  dayKey: string; // YYYY-MM-DD
  shortLabel: string; // e.g. "Wed 23"
  fullLabel: string; // e.g. "Wednesday, Dec 23"
  events: EconomicEvent[];
}

function formatCountdown(targetMs: number, nowMs: number): string {
  const diff = Math.max(0, targetMs - nowMs);
  const totalMinutes = Math.floor(diff / 60000);
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const mins = totalMinutes % 60;

  if (days > 0) return `${days}d ${String(hours).padStart(2, '0')}h`;
  return `${String(hours).padStart(2, '0')}h ${String(mins).padStart(2, '0')}m`;
}

function getDayKey(iso: string, useLocal: boolean): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  if (useLocal) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }
  return d.toISOString().slice(0, 10);
}

function formatShortDay(iso: string, useLocal: boolean): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    day: 'numeric',
    ...(useLocal ? {} : { timeZone: 'UTC' }),
  }).format(d);
}

function formatFullDay(iso: string, useLocal: boolean): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    ...(useLocal ? {} : { timeZone: 'UTC' }),
  }).format(d);
}

function formatClockTime(iso: string, useLocal: boolean): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return new Intl.DateTimeFormat('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    ...(useLocal ? {} : { timeZone: 'UTC' }),
  }).format(d);
}

export function EconomicCalendarStrip({ events }: EconomicCalendarStripProps) {
  const [selectedDay, setSelectedDay] = useState<string>('all');
  const [nowMs, setNowMs] = useState<number | null>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setNowMs(Date.now());
    const id = setInterval(() => setNowMs(Date.now()), 30000);
    return () => clearInterval(id);
  }, []);

  const useLocal = nowMs !== null;

  // Strictly USD High-Impact events
  const usdHighEvents = useMemo(
    () => events.filter((ev) => ev.country === 'USD' && ev.impact === 'High'),
    [events]
  );

  // Group events across multiple days
  const dayGroups = useMemo<DayGroup[]>(() => {
    const map = new Map<string, DayGroup>();
    for (const ev of usdHighEvents) {
      const key = getDayKey(ev.date, useLocal);
      if (!key) continue;
      const existing = map.get(key);
      if (existing) {
        existing.events.push(ev);
      } else {
        map.set(key, {
          dayKey: key,
          shortLabel: formatShortDay(ev.date, useLocal),
          fullLabel: formatFullDay(ev.date, useLocal),
          events: [ev],
        });
      }
    }
    return Array.from(map.values()).sort((a, b) => a.dayKey.localeCompare(b.dayKey));
  }, [usdHighEvents, useLocal]);

  const todayKey = useMemo(() => {
    if (nowMs === null) return '';
    return getDayKey(new Date(nowMs).toISOString(), true);
  }, [nowMs]);

  const nextHighImpact = useMemo(() => {
    if (nowMs === null) return null;
    return usdHighEvents.find((ev) => new Date(ev.date).getTime() > nowMs) || null;
  }, [usdHighEvents, nowMs]);

  const visibleGroups = useMemo(() => {
    if (selectedDay === 'all') return dayGroups;
    const match = dayGroups.filter((g) => g.dayKey === selectedDay);
    return match.length > 0 ? match : dayGroups;
  }, [dayGroups, selectedDay]);

  return (
    <section className="bento-card p-5 sm:p-6">
      {/* Header Row */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
          <h2 className="text-[16px] font-semibold tracking-[-0.025em] text-[var(--ink-primary)]">
            Economic Calendar
          </h2>

          <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.05em] text-[var(--ink-soft)]">
            <span className="h-1.5 w-1.5 rounded-full bg-[var(--pastel-amber)]" />
            USD · High Impact
          </span>

          {nextHighImpact && nowMs !== null && (
            <span className="inline-flex items-center gap-1.5 font-mono text-[12px] tabular-nums text-[var(--ink-body)]">
              <Clock className="h-3.5 w-3.5 text-[var(--ink-soft)]" />
              Next in {formatCountdown(new Date(nextHighImpact.date).getTime(), nowMs)}
            </span>
          )}
        </div>

        {/* Multi-day selector tabs */}
        {dayGroups.length > 1 && (
          <div className="flex items-center gap-2 overflow-x-auto pb-1 lg:pb-0">
            <button
              type="button"
              onClick={() => setSelectedDay('all')}
              className={`h-8 shrink-0 rounded-full px-3.5 text-[12px] font-medium transition-colors cursor-pointer ${
                selectedDay === 'all'
                  ? 'pill-primary'
                  : 'pill-secondary text-[var(--ink-soft)]'
              }`}
            >
              All Days ({usdHighEvents.length})
            </button>

            {dayGroups.map((group) => {
              const isSelected = selectedDay === group.dayKey;
              const isToday = todayKey !== '' && group.dayKey === todayKey;
              return (
                <button
                  key={group.dayKey}
                  type="button"
                  onClick={() => setSelectedDay(group.dayKey)}
                  suppressHydrationWarning
                  className={`h-8 shrink-0 rounded-full px-3.5 text-[12px] font-medium transition-colors cursor-pointer ${
                    isSelected
                      ? 'pill-primary'
                      : 'pill-secondary text-[var(--ink-soft)]'
                  }`}
                >
                  {isToday ? 'Today' : group.shortLabel}
                  <span className="ml-1.5 font-mono text-[11px] opacity-70">
                    {group.events.length}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Multi-day grouped events */}
      {visibleGroups.length === 0 ? (
        <p className="mt-5 text-[13px] text-[var(--ink-soft)]">
          No USD High-Impact economic releases scheduled across this week or next week.
        </p>
      ) : (
        <div className="mt-5 space-y-5">
          {visibleGroups.map((group) => {
            const isToday = todayKey !== '' && group.dayKey === todayKey;
            return (
              <div key={group.dayKey} className="space-y-2.5">
                <div className="flex items-center justify-between border-b border-[var(--border-line)] pb-2">
                  <span
                    suppressHydrationWarning
                    className="text-[12px] font-semibold tracking-[-0.01em] text-[var(--ink-body)]"
                  >
                    {isToday ? `Today · ${group.fullLabel}` : group.fullLabel}
                  </span>
                  <span className="font-mono text-[11px] text-[var(--ink-soft)]">
                    {group.events.length} event{group.events.length === 1 ? '' : 's'}
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
                  {group.events.map((ev) => {
                    const isPast =
                      nowMs !== null && new Date(ev.date).getTime() < nowMs - 15 * 60 * 1000;
                    return (
                      <div
                        key={ev.id}
                        className={`inset-tile flex flex-col justify-between gap-2.5 p-4 transition-opacity ${
                          isPast ? 'opacity-55' : ''
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 font-mono text-[11px]">
                          <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--ink-body)]">
                            <span className="h-1.5 w-1.5 rounded-full bg-[var(--pastel-amber)]" />
                            USD
                          </span>
                          <span
                            suppressHydrationWarning
                            className="tabular-nums text-[var(--ink-soft)]"
                          >
                            {formatClockTime(ev.date, useLocal)}
                          </span>
                        </div>

                        <p
                          className="line-clamp-2 text-[14px] font-medium leading-[1.35] text-[var(--ink-primary)]"
                          title={ev.title}
                        >
                          {ev.title}
                        </p>

                        <div className="flex items-center gap-4 font-mono text-[11px] tabular-nums text-[var(--ink-soft)]">
                          <span>Fcst {ev.forecast || '—'}</span>
                          <span>Prev {ev.previous || '—'}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
