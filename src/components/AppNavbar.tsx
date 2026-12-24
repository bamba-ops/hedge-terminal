'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutGrid,
  Layers,
  ArrowDownToLine,
  CalendarDays,
  Settings,
  Plus,
  LogOut,
  ChevronDown,
  Calendar,
  Search,
  Check,
  X,
} from 'lucide-react';
import { ThemeToggle } from './ThemeToggle';
import { logoutAction } from '@/app/auth-actions';
import type { Trader } from '@/lib/db';
import type { UserProfile } from '@/lib/auth';

export type DatePreset = 'all' | 'month' | '30d' | 'ytd';

interface AppNavbarProps {
  profile: UserProfile;
  traders: Trader[];
  selectedTraderId: string;
  onSelectTrader: (id: string) => void;
  datePreset: DatePreset;
  onChangeDatePreset: (preset: DatePreset) => void;
  onNewChallenge?: () => void;
  isNavigating?: boolean;
}

const NAV_ITEMS = [
  { href: '/', label: 'Overview', mobileLabel: 'Overview', icon: LayoutGrid, adminOnly: false },
  { href: '/challenges', label: 'Challenges', mobileLabel: 'Challenges', icon: Layers, adminOnly: false },
  { href: '/payouts', label: 'Payouts', mobileLabel: 'Payouts', icon: ArrowDownToLine, adminOnly: false },
  { href: '/daily', label: 'Daily Ledger', mobileLabel: 'Daily', icon: CalendarDays, adminOnly: true },
  { href: '/settings', label: 'Settings', mobileLabel: 'Settings', icon: Settings, adminOnly: false },
];

interface TraderSearchDropdownProps {
  traders: Trader[];
  selectedTraderId: string;
  onSelectTrader: (id: string) => void;
  fullWidth?: boolean;
  isNavigating?: boolean;
}

function TraderSearchDropdown({
  traders,
  selectedTraderId,
  onSelectTrader,
  fullWidth = false,
  isNavigating = false,
}: TraderSearchDropdownProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const filteredTraders = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return traders;
    return traders.filter(
      (t) => t.name.toLowerCase().includes(q) || t.id.toLowerCase().includes(q)
    );
  }, [traders, query]);

  const activeTrader = traders.find((t) => t.id === selectedTraderId);
  const triggerLabel = activeTrader
    ? activeTrader.name
    : `Consolidated · ${traders.length} Traders`;

  const handleChoose = (id: string) => {
    setOpen(false);
    setQuery('');
    onSelectTrader(id);
  };

  return (
    <div ref={containerRef} className={`relative ${fullWidth ? 'w-full' : ''}`}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="listbox"
        className={`pill-secondary flex h-9 items-center justify-between gap-2.5 px-4 text-[13px] font-medium text-[var(--ink-primary)] cursor-pointer ${
          fullWidth ? 'w-full text-[12px]' : 'min-w-[205px]'
        } ${isNavigating ? 'opacity-70' : ''}`}
      >
        <span className="truncate">{triggerLabel}</span>
        <ChevronDown
          className={`h-3.5 w-3.5 shrink-0 text-[var(--ink-soft)] transition-transform duration-150 ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open && (
        <div
          role="listbox"
          className="absolute left-0 top-full z-50 mt-2 w-72 max-w-[calc(100vw-2rem)] overflow-hidden rounded-[22px] border border-[var(--border-strong)] bg-[var(--bg-surface)] p-2 shadow-xl md:left-auto md:right-0"
        >
          {/* Search Input */}
          <div className="relative mb-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--ink-soft)]" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && filteredTraders.length === 1) {
                  e.preventDefault();
                  handleChoose(filteredTraders[0].id);
                }
              }}
              placeholder="Search trader ID..."
              className="h-9 w-full rounded-[12px] border border-[var(--border-line)] bg-[var(--bg-inset)] pl-8 pr-8 text-[13px] text-[var(--ink-primary)] placeholder:text-[var(--ink-soft)] outline-none focus:border-[var(--border-strong)]"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--ink-soft)] hover:text-[var(--ink-primary)] cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="max-h-64 space-y-0.5 overflow-y-auto">
            {/* Consolidated option */}
            {(!query.trim() || 'consolidated'.includes(query.trim().toLowerCase()) || 'all'.includes(query.trim().toLowerCase())) && (
              <button
                type="button"
                onClick={() => handleChoose('all')}
                className={`flex w-full items-center justify-between rounded-[12px] px-3 py-2 text-left text-[13px] font-medium transition-colors cursor-pointer ${
                  selectedTraderId === 'all'
                    ? 'bg-[var(--bg-surface-raised)] text-[var(--ink-primary)]'
                    : 'text-[var(--ink-body)] hover:bg-[var(--bg-inset)]'
                }`}
              >
                <span>Consolidated · {traders.length} Traders</span>
                {selectedTraderId === 'all' && (
                  <Check className="h-3.5 w-3.5 text-[var(--pastel-mint)]" />
                )}
              </button>
            )}

            {filteredTraders.length === 0 ? (
              <div className="px-3 py-4 text-center text-[12px] text-[var(--ink-soft)]">
                No trader matches &ldquo;{query}&rdquo;
              </div>
            ) : (
              filteredTraders.map((t) => {
                const isSelected = selectedTraderId === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => handleChoose(t.id)}
                    className={`flex w-full items-center justify-between rounded-[12px] px-3 py-2 text-left text-[13px] font-medium transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[var(--bg-surface-raised)] text-[var(--ink-primary)]'
                        : 'text-[var(--ink-body)] hover:bg-[var(--bg-inset)]'
                    }`}
                  >
                    <span className="truncate">{t.name}</span>
                    {isSelected && <Check className="h-3.5 w-3.5 shrink-0 text-[var(--pastel-mint)]" />}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export function AppNavbar({
  profile,
  traders,
  selectedTraderId,
  onSelectTrader,
  datePreset,
  onChangeDatePreset,
  onNewChallenge,
  isNavigating = false,
}: AppNavbarProps) {
  const pathname = usePathname();
  const isAdmin = profile.role === 'admin';
  const visibleNav = NAV_ITEMS.filter((item) => !item.adminOnly || isAdmin);

  const buildNavHref = (basePath: string) => {
    if (basePath === '/settings') return basePath;
    const sp = new URLSearchParams();
    if (isAdmin && selectedTraderId && selectedTraderId !== 'all') {
      sp.set('trader', selectedTraderId);
    }
    if (datePreset && datePreset !== 'all') {
      sp.set('range', datePreset);
    }
    const qs = sp.toString();
    return qs ? `${basePath}?${qs}` : basePath;
  };

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-[var(--border-line)] bg-[var(--bg-ground)]/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-6 px-4 py-4 sm:px-6 lg:px-8">
          {/* Left: Brand + Spacious Navigation */}
          <div className="flex items-center gap-10">
            <Link
              href="/"
              className="text-[17px] font-semibold tracking-[-0.03em] text-[var(--ink-primary)] whitespace-nowrap"
            >
              Hedge Terminal
            </Link>

            <nav aria-label="Main navigation" className="hidden items-center gap-6 lg:flex">
              {visibleNav.map((item) => {
                const isActive = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={buildNavHref(item.href)}
                    className={`relative py-1.5 text-[14px] font-medium transition-colors ${
                      isActive
                        ? 'text-[var(--ink-primary)]'
                        : 'text-[var(--ink-soft)] hover:text-[var(--ink-primary)]'
                    }`}
                  >
                    {item.label}
                    {isActive && (
                      <span className="absolute inset-x-0 -bottom-[17px] h-[2px] rounded-full bg-[var(--ink-primary)]" />
                    )}
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* Right: Controls with generous spacing */}
          <div className="flex items-center gap-3">
            {/* Searchable Trader Selector (Admin only, desktop) */}
            {isAdmin && (
              <div className="hidden md:block">
                <TraderSearchDropdown
                  traders={traders}
                  selectedTraderId={selectedTraderId}
                  onSelectTrader={onSelectTrader}
                  isNavigating={isNavigating}
                />
              </div>
            )}

            {/* Date Filter (Desktop) */}
            <div className="relative hidden xl:block">
              <Calendar className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--ink-soft)]" />
              <select
                aria-label="Date range"
                value={datePreset}
                onChange={(e) => onChangeDatePreset(e.target.value as DatePreset)}
                className="pill-secondary h-9 appearance-none pl-9 pr-8 text-[13px] font-medium text-[var(--ink-primary)] outline-none cursor-pointer"
              >
                <option value="all">All History</option>
                <option value="month">This Month</option>
                <option value="30d">Last 30 Days</option>
                <option value="ytd">Year to Date</option>
              </select>
              <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--ink-soft)]" />
            </div>

            <div className="hidden h-5 w-px bg-[var(--border-line)] md:block" />

            <ThemeToggle />

            {/* User & Sign out */}
            <div className="hidden items-center gap-2 sm:flex">
              <span className="text-[13px] font-medium text-[var(--ink-soft)]">
                {profile.username}
              </span>
              <form action={logoutAction}>
                <button
                  type="submit"
                  title="Sign out"
                  aria-label="Sign out"
                  className="pill-secondary inline-flex h-9 w-9 items-center justify-center text-[var(--ink-soft)] hover:text-[var(--ink-primary)] cursor-pointer"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              </form>
            </div>

            {/* Primary CTA (Admin only) */}
            {isAdmin && (
              onNewChallenge ? (
                <button
                  type="button"
                  onClick={onNewChallenge}
                  className="pill-primary inline-flex h-9 items-center gap-1.5 px-4 text-[13px] font-medium cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5 stroke-[2.25]" />
                  <span className="hidden sm:inline">New Challenge</span>
                  <span className="sm:hidden">New</span>
                </button>
              ) : (
                <Link
                  href="/challenges"
                  className="pill-primary inline-flex h-9 items-center gap-1.5 px-4 text-[13px] font-medium"
                >
                  <Plus className="h-3.5 w-3.5 stroke-[2.25]" />
                  <span className="hidden sm:inline">New Challenge</span>
                  <span className="sm:hidden">New</span>
                </Link>
              )
            )}
          </div>
        </div>

        {/* Mobile Filter Row */}
        <div className="mx-auto flex max-w-[1440px] items-center gap-2.5 border-t border-[var(--border-line)] px-4 py-2.5 md:hidden">
          {isAdmin && (
            <div className="flex-1">
              <TraderSearchDropdown
                traders={traders}
                selectedTraderId={selectedTraderId}
                onSelectTrader={onSelectTrader}
                fullWidth
                isNavigating={isNavigating}
              />
            </div>
          )}

          <div className="relative flex-1">
            <select
              aria-label="Date range"
              value={datePreset}
              onChange={(e) => onChangeDatePreset(e.target.value as DatePreset)}
              className="pill-secondary h-9 w-full appearance-none pl-3.5 pr-8 text-[12px] font-medium text-[var(--ink-primary)] outline-none"
            >
              <option value="all">All History</option>
              <option value="month">This Month</option>
              <option value="30d">Last 30 Days</option>
              <option value="ytd">Year to Date</option>
            </select>
            <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--ink-soft)]" />
          </div>

          <form action={logoutAction} className="sm:hidden">
            <button
              type="submit"
              aria-label="Sign out"
              className="pill-secondary inline-flex h-9 w-9 items-center justify-center text-[var(--ink-soft)]"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </form>
        </div>
      </header>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--border-line)] bg-[var(--bg-ground)]/95 px-2 py-2 backdrop-blur-xl lg:hidden"
      >
        <div className="mx-auto flex max-w-md items-center justify-around">
          {visibleNav.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={buildNavHref(item.href)}
                className={`flex flex-col items-center gap-1 rounded-2xl px-3 py-1.5 text-[11px] font-medium transition-colors ${
                  isActive
                    ? 'text-[var(--ink-primary)]'
                    : 'text-[var(--ink-soft)] hover:text-[var(--ink-primary)]'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{item.mobileLabel}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
