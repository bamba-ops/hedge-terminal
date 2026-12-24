'use client';

import { useMemo, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import {
  Search,
  ArrowUpDown,
  Edit3,
  Trash2,
  ArrowDownToLine,
  Calendar,
  TrendingUp,
  Plus,
  X,
} from 'lucide-react';
import type { Payout, Trader } from '@/lib/db';
import type { UserProfile } from '@/lib/auth';
import {
  createPayoutAction,
  updatePayoutAction,
  deletePayoutAction,
} from '@/app/actions';
import { AppNavbar, type DatePreset } from './AppNavbar';
import { PayoutModal } from './PayoutModal';

export type PayoutSortField = 'payout_date' | 'amount';
export type SortOrder = 'asc' | 'desc';

interface PayoutsClientProps {
  profile: UserProfile;
  traders: Trader[];
  payouts: Payout[];
  selectedTraderId: string;
  datePreset: DatePreset;
  searchQuery: string;
  sortField: PayoutSortField;
  sortOrder: SortOrder;
}

function formatUSD(val: number) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
  }).format(val);
}

function formatDate(value: string) {
  const [y, m, d] = value.split('-').map(Number);
  if (!y || !m || !d) return value;
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
  }).format(new Date(y, m - 1, d));
}

export function PayoutsClient({
  profile,
  traders,
  payouts,
  selectedTraderId,
  datePreset,
  searchQuery,
  sortField,
  sortOrder,
}: PayoutsClientProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const isAdmin = profile.role === 'admin';

  const [localSearch, setLocalSearch] = useState(searchQuery);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingPayout, setEditingPayout] = useState<Payout | null>(null);

  const traderMap = useMemo(
    () => new Map(traders.map((t) => [t.id, t.name])),
    [traders]
  );

  const pushUrl = (overrides: {
    trader?: string;
    range?: DatePreset;
    q?: string;
    sort?: PayoutSortField;
    order?: SortOrder;
  }) => {
    const nextTrader = overrides.trader ?? selectedTraderId;
    const nextRange = overrides.range ?? datePreset;
    const nextQ = overrides.q !== undefined ? overrides.q : searchQuery;
    const nextSort = overrides.sort ?? sortField;
    const nextOrder = overrides.order ?? sortOrder;

    const sp = new URLSearchParams();
    if (isAdmin && nextTrader && nextTrader !== 'all') sp.set('trader', nextTrader);
    if (nextRange && nextRange !== 'all') sp.set('range', nextRange);
    if (nextQ.trim()) sp.set('q', nextQ.trim());
    if (nextSort !== 'payout_date') sp.set('sort', nextSort);
    if (nextOrder !== 'desc') sp.set('order', nextOrder);

    const qs = sp.toString();
    startTransition(() => {
      router.push(qs ? `/payouts?${qs}` : '/payouts');
    });
  };

  const handleSortClick = (field: PayoutSortField) => {
    if (sortField === field) {
      pushUrl({ sort: field, order: sortOrder === 'asc' ? 'desc' : 'asc' });
    } else {
      pushUrl({ sort: field, order: 'desc' });
    }
  };

  const handleSave = async (data: Omit<Payout, 'id'>) => {
    if (editingPayout) {
      await updatePayoutAction(editingPayout.id, data);
    } else {
      await createPayoutAction(data);
    }
    startTransition(() => router.refresh());
  };

  const handleDelete = async (payout: Payout) => {
    if (!confirm(`Delete payout of ${formatUSD(payout.amount)}?`)) return;
    await deletePayoutAction(payout.id);
    startTransition(() => router.refresh());
  };

  const totalWithdrawn = useMemo(
    () => payouts.reduce((sum, p) => sum + (p.amount || 0), 0),
    [payouts]
  );
  const avgPayout = payouts.length > 0 ? totalWithdrawn / payouts.length : 0;
  const latestPayout = useMemo(() => {
    if (payouts.length === 0) return null;
    return [...payouts].sort((a, b) => b.payout_date.localeCompare(a.payout_date))[0];
  }, [payouts]);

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
        {/* Header */}
        <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h1 className="text-[28px] font-semibold leading-[1.1] tracking-[-0.035em] text-[var(--ink-primary)] sm:text-[32px]">
              Payouts
            </h1>
            <p className="mt-1.5 text-[14px] text-[var(--ink-soft)]">
              {isAdmin
                ? 'Track and manage personal profit withdrawals across trader profiles.'
                : 'Read-only history of your personal withdrawals.'}
            </p>
          </div>

          {isAdmin && (
            <button
              type="button"
              onClick={() => {
                setEditingPayout(null);
                setModalOpen(true);
              }}
              className="pill-primary inline-flex h-10 items-center gap-2 self-start px-5 text-[13px] font-medium cursor-pointer sm:self-auto"
            >
              <Plus className="h-4 w-4" />
              <span>Record Payout</span>
            </button>
          )}
        </section>

        {/* Top 3 Bento Summary Cards */}
        <section className="grid grid-cols-1 gap-5 md:grid-cols-3">
          {/* Card 1: Signature Mint Grid Card */}
          <div className="pastel-grid-mint flex flex-col justify-between rounded-[28px] p-6">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-[#141414]/75">
                Total Withdrawn
              </span>
              <ArrowDownToLine className="h-4 w-4 text-[#141414]/70" />
            </div>
            <div className="mt-5">
              <div className="font-mono text-[32px] font-semibold leading-[1.06] tracking-[-0.04em] tabular-nums text-[#141414]">
                {formatUSD(totalWithdrawn)}
              </div>
              <p className="mt-2 text-[13px] text-[#141414]/75">
                {payouts.length} recorded personal payout{payouts.length === 1 ? '' : 's'}
              </p>
            </div>
          </div>

          {/* Card 2: Average Payout */}
          <div className="bento-card flex flex-col justify-between p-6">
            <div className="flex items-center justify-between">
              <span className="text-[13px] font-medium text-[var(--ink-soft)]">
                Average Payout
              </span>
              <TrendingUp className="h-4 w-4 text-[var(--pastel-sky)]" />
            </div>
            <div className="mt-5">
              <div className="font-mono text-[28px] font-semibold tracking-[-0.03em] tabular-nums text-[var(--ink-primary)]">
                {formatUSD(avgPayout)}
              </div>
              <p className="mt-2 text-[13px] text-[var(--ink-soft)]">
                Per recorded withdrawal
              </p>
            </div>
          </div>

          {/* Card 3: Latest Withdrawal */}
          <div className="bento-card flex flex-col justify-between p-6">
            <div className="flex items-center justify-between">
              <span className="text-[13px] font-medium text-[var(--ink-soft)]">
                Latest Withdrawal
              </span>
              <Calendar className="h-4 w-4 text-[var(--pastel-lavender)]" />
            </div>
            <div className="mt-5">
              <div className="font-mono text-[28px] font-semibold tracking-[-0.03em] tabular-nums text-[var(--ink-primary)]">
                {latestPayout ? formatUSD(latestPayout.amount) : '$0.00'}
              </div>
              <p className="mt-2 text-[13px] text-[var(--ink-soft)]">
                {latestPayout
                  ? `${formatDate(latestPayout.payout_date)} · ${
                      traderMap.get(latestPayout.trader_id) || 'Trader'
                    }`
                  : 'No withdrawals yet'}
              </p>
            </div>
          </div>
        </section>

        {/* Main Payouts Ledger Bento Card */}
        <section className="bento-card p-5 sm:p-6">
          <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="text-[18px] font-semibold tracking-[-0.03em] text-[var(--ink-primary)]">
              Personal Payouts
            </h2>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                pushUrl({ q: localSearch });
              }}
              className="relative w-full sm:max-w-xs"
            >
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-soft)]" />
              <input
                type="text"
                value={localSearch}
                onChange={(e) => setLocalSearch(e.target.value)}
                placeholder="Search notes..."
                className="h-10 w-full rounded-[14px] border border-[var(--border-line)] bg-[var(--bg-inset)] pl-10 pr-9 text-[13px] text-[var(--ink-primary)] placeholder:text-[var(--ink-soft)] outline-none focus:border-[var(--border-strong)]"
              />
              {localSearch && (
                <button
                  type="button"
                  onClick={() => {
                    setLocalSearch('');
                    pushUrl({ q: '' });
                  }}
                  aria-label="Clear search"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--ink-soft)] hover:text-[var(--ink-primary)] cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </form>
          </div>

          {payouts.length === 0 ? (
            <div className="inset-tile p-12 text-center text-[14px] text-[var(--ink-soft)]">
              No payouts found for the selected filters.
            </div>
          ) : (
            <>
              {/* Mobile Cards */}
              <div className="space-y-3 md:hidden">
                {payouts.map((p) => (
                  <article key={p.id} className="inset-tile space-y-2.5 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-[14px] font-medium text-[var(--ink-primary)]">
                          {traderMap.get(p.trader_id) || 'Trader'}
                        </p>
                        <p className="mt-0.5 font-mono text-[11px] text-[var(--ink-soft)]">
                          {formatDate(p.payout_date)}
                        </p>
                      </div>
                      <span className="font-mono text-[15px] font-semibold tabular-nums text-[var(--pastel-mint)]">
                        +{formatUSD(p.amount)}
                      </span>
                    </div>
                    {p.notes && (
                      <p className="text-[13px] text-[var(--ink-soft)]">{p.notes}</p>
                    )}
                    {isAdmin && (
                      <div className="flex gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingPayout(p);
                            setModalOpen(true);
                          }}
                          className="pill-secondary flex-1 py-2 text-[12px] font-medium cursor-pointer"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(p)}
                          className="pill-secondary flex-1 py-2 text-[12px] font-medium text-[var(--loss-ink)] cursor-pointer"
                        >
                          Delete
                        </button>
                      </div>
                    )}
                  </article>
                ))}
              </div>

              {/* Desktop Table */}
              <div className="hidden overflow-hidden rounded-[18px] border border-[var(--border-line)] md:block">
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="border-b border-[var(--border-line)] bg-[var(--bg-inset)] font-mono text-[10px] font-semibold uppercase tracking-[0.06em] text-[var(--ink-soft)]">
                      <th className="px-5 py-3.5">
                        <button
                          type="button"
                          onClick={() => handleSortClick('payout_date')}
                          className="inline-flex items-center gap-1.5 hover:text-[var(--ink-primary)] cursor-pointer"
                        >
                          Date
                          <ArrowUpDown className="h-3 w-3" />
                        </button>
                      </th>
                      <th className="px-5 py-3.5">Trader</th>
                      <th className="px-5 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => handleSortClick('amount')}
                          className="ml-auto inline-flex items-center gap-1.5 hover:text-[var(--ink-primary)] cursor-pointer"
                        >
                          Amount
                          <ArrowUpDown className="h-3 w-3" />
                        </button>
                      </th>
                      <th className="px-5 py-3.5">Notes</th>
                      {isAdmin && <th className="px-5 py-3.5 text-right">Actions</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-line)] text-[14px]">
                    {payouts.map((p) => (
                      <tr
                        key={p.id}
                        className="group transition-colors hover:bg-[var(--bg-inset)]/60"
                      >
                        <td className="whitespace-nowrap px-5 py-4 font-mono text-[13px] text-[var(--ink-soft)]">
                          {formatDate(p.payout_date)}
                        </td>
                        <td className="whitespace-nowrap px-5 py-4 font-medium text-[var(--ink-primary)]">
                          {traderMap.get(p.trader_id) || 'Trader'}
                        </td>
                        <td className="whitespace-nowrap px-5 py-4 text-right font-mono text-[14px] font-semibold tabular-nums text-[var(--pastel-mint)]">
                          +{formatUSD(p.amount)}
                        </td>
                        <td className="px-5 py-4 text-[13px] text-[var(--ink-soft)]">
                          {p.notes || '—'}
                        </td>
                        {isAdmin && (
                          <td className="whitespace-nowrap px-5 py-4 text-right">
                            <div className="inline-flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingPayout(p);
                                  setModalOpen(true);
                                }}
                                title="Edit"
                                className="rounded-lg p-1.5 text-[var(--ink-soft)] hover:bg-[var(--bg-surface-raised)] hover:text-[var(--ink-primary)] cursor-pointer"
                              >
                                <Edit3 className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDelete(p)}
                                title="Delete"
                                className="rounded-lg p-1.5 text-[var(--ink-soft)] hover:bg-[var(--bg-surface-raised)] hover:text-[var(--loss-ink)] cursor-pointer"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </section>
      </main>

      {isAdmin && modalOpen && (
        <PayoutModal
          key={editingPayout?.id || 'new-payout'}
          isOpen={modalOpen}
          onClose={() => setModalOpen(false)}
          onSave={handleSave}
          traders={traders}
          defaultTraderId={selectedTraderId}
          payout={editingPayout}
        />
      )}
    </div>
  );
}
