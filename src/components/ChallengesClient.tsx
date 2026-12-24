'use client';

import { useMemo, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import {
  Search,
  Edit3,
  Trash2,
  ArrowUpDown,
  X,
} from 'lucide-react';
import type { Challenge, Trader } from '@/lib/db';
import { PROP_FIRMS } from '@/lib/propFirms';
import type { UserProfile } from '@/lib/auth';
import {
  FUNDED_PHASE_FIELDS,
  type FundedPhaseKey,
  getChallengeTotal,
  getEvaluationTotal,
  getFundedTotal,
} from '@/lib/challengePhases';
import {
  createChallengeAction,
  updateChallengeAction,
  deleteChallengeAction,
} from '@/app/actions';
import { AppNavbar, type DatePreset } from './AppNavbar';
import { ChallengeModal } from './ChallengeModal';

export type ChallengeStatusFilter = 'all' | 'profitable' | 'losing' | 'active';
export type ChallengeSortField = 'purchase_date' | 'account_name' | 'cost' | 'total';
export type SortOrder = 'asc' | 'desc';

interface ChallengesClientProps {
  profile: UserProfile;
  traders: Trader[];
  challenges: Challenge[];
  selectedTraderId: string;
  datePreset: DatePreset;
  firmFilter: string;
  searchQuery: string;
  statusFilter: ChallengeStatusFilter;
  sortField: ChallengeSortField;
  sortOrder: SortOrder;
  counts: {
    total: number;
    active: number;
    losing: number;
    profitable: number;
  };
}

function formatCellUSD(val: number | null | undefined) {
  if (val === null || val === undefined) return '—';
  const formatted = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
  }).format(Math.abs(val));
  if (val === 0) return formatted;
  return val < 0 ? `-${formatted}` : `+${formatted}`;
}

function formatShortDate(value: string) {
  const [y, m, d] = value.split('-').map(Number);
  if (!y || !m || !d) return value;
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
  }).format(new Date(y, m - 1, d));
}

export function ChallengesClient({
  profile,
  traders,
  challenges,
  selectedTraderId,
  datePreset,
  firmFilter,
  searchQuery,
  statusFilter,
  sortField,
  sortOrder,
  counts,
}: ChallengesClientProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const isAdmin = profile.role === 'admin';

  const [localSearch, setLocalSearch] = useState(searchQuery);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingChallenge, setEditingChallenge] = useState<Challenge | null>(null);

  const traderNameMap = useMemo(
    () => new Map(traders.map((t) => [t.id, t.name])),
    [traders]
  );

  const pushUrl = (overrides: {
    trader?: string;
    range?: DatePreset;
    firm?: string;
    q?: string;
    status?: ChallengeStatusFilter;
    sort?: ChallengeSortField;
    order?: SortOrder;
  }) => {
    const nextTrader = overrides.trader ?? selectedTraderId;
    const nextRange = overrides.range ?? datePreset;
    const nextFirm = overrides.firm ?? firmFilter;
    const nextQ = overrides.q !== undefined ? overrides.q : searchQuery;
    const nextStatus = overrides.status ?? statusFilter;
    const nextSort = overrides.sort ?? sortField;
    const nextOrder = overrides.order ?? sortOrder;

    const sp = new URLSearchParams();
    if (isAdmin && nextTrader && nextTrader !== 'all') sp.set('trader', nextTrader);
    if (nextRange && nextRange !== 'all') sp.set('range', nextRange);
    if (nextFirm && nextFirm !== 'all') sp.set('firm', nextFirm);
    if (nextQ.trim()) sp.set('q', nextQ.trim());
    if (nextStatus !== 'all') sp.set('status', nextStatus);
    if (nextSort !== 'purchase_date') sp.set('sort', nextSort);
    if (nextOrder !== 'desc') sp.set('order', nextOrder);

    const qs = sp.toString();
    startTransition(() => {
      router.push(qs ? `/challenges?${qs}` : '/challenges');
    });
  };

  const handleSortClick = (field: ChallengeSortField) => {
    if (sortField === field) {
      pushUrl({ sort: field, order: sortOrder === 'asc' ? 'desc' : 'asc' });
    } else {
      pushUrl({ sort: field, order: 'desc' });
    }
  };

  const handleSaveChallenge = async (data: Omit<Challenge, 'id'>) => {
    if (editingChallenge) {
      await updateChallengeAction(editingChallenge.id, data);
    } else {
      await createChallengeAction(data);
    }
    startTransition(() => router.refresh());
  };

  const handleDelete = async (challenge: Challenge) => {
    if (!confirm(`Delete challenge "${challenge.account_name}" permanently?`)) return;
    await deleteChallengeAction(challenge.id);
    startTransition(() => router.refresh());
  };

  const columnTotals = useMemo(() => {
    const funded = {} as Record<FundedPhaseKey, number>;
    for (const f of FUNDED_PHASE_FIELDS) funded[f.key] = 0;

    return challenges.reduce(
      (acc, c) => {
        acc.cost += c.cost || 0;
        acc.p2 += c.phase2_day1 || 0;
        acc.p3 += c.phase3_day2 || 0;
        for (const f of FUNDED_PHASE_FIELDS) {
          acc.funded[f.key] += c[f.key] || 0;
        }
        acc.payout += c.phase9_payout || 0;
        acc.total += getChallengeTotal(c);
        return acc;
      },
      { cost: 0, p2: 0, p3: 0, funded, payout: 0, total: 0 }
    );
  }, [challenges]);

  const getValueColor = (val: number | null | undefined) => {
    if (val === null || val === undefined) return 'text-[var(--ink-soft)] opacity-50';
    if (val > 0) return 'text-[var(--pastel-mint)]';
    if (val < 0) return 'text-[var(--loss-ink)]';
    return 'text-[var(--ink-soft)]';
  };

  return (
    <div className="min-h-screen pb-24 lg:pb-12">
      <AppNavbar
        profile={profile}
        traders={traders}
        selectedTraderId={selectedTraderId}
        onSelectTrader={(id) => pushUrl({ trader: id })}
        datePreset={datePreset}
        onChangeDatePreset={(preset) => pushUrl({ range: preset })}
        onNewChallenge={
          isAdmin
            ? () => {
                setEditingChallenge(null);
                setModalOpen(true);
              }
            : undefined
        }
        isNavigating={isPending}
      />

      <main
        className={`mx-auto flex max-w-[1440px] flex-col gap-7 px-4 py-7 transition-opacity duration-150 sm:px-6 lg:px-8 lg:py-8 ${
          isPending ? 'opacity-65' : 'opacity-100'
        }`}
      >
        {/* Header & Inline Counts (NO Win Rate) */}
        <section className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <h1 className="text-[28px] font-semibold leading-[1.1] tracking-[-0.035em] text-[var(--ink-primary)] sm:text-[32px]">
              Challenges
            </h1>
            <p className="mt-1.5 text-[14px] text-[var(--ink-soft)]">
              {isAdmin
                ? 'Full ledger across evaluation, funded run (F1–F15), and payout phases.'
                : 'Read-only view of your assigned challenge accounts.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6 sm:gap-8">
            <div>
              <p className="text-[11px] font-medium text-[var(--ink-soft)]">Total</p>
              <p className="mt-0.5 font-mono text-[20px] font-semibold tabular-nums text-[var(--ink-primary)]">
                {counts.total}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-medium text-[var(--ink-soft)]">Active</p>
              <p className="mt-0.5 font-mono text-[20px] font-semibold tabular-nums text-[var(--ink-primary)]">
                {counts.active}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-medium text-[var(--ink-soft)]">Losing</p>
              <p
                className="mt-0.5 font-mono text-[20px] font-semibold tabular-nums"
                style={{ color: 'var(--loss-ink)' }}
              >
                {counts.losing}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-medium text-[var(--ink-soft)]">Profitable</p>
              <p
                className="mt-0.5 font-mono text-[20px] font-semibold tabular-nums"
                style={{ color: 'var(--pastel-mint)' }}
              >
                {counts.profitable}
              </p>
            </div>
          </div>
        </section>

        {/* Main Bento Card */}
        <section className="bento-card p-5 sm:p-6">
          {/* Toolbar: Search (URL ?q=) + Prop Firm (URL ?firm=) + Status (URL ?status=) */}
          <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  pushUrl({ q: localSearch });
                }}
                className="relative w-full sm:w-64"
              >
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-soft)]" />
                <input
                  type="text"
                  value={localSearch}
                  onChange={(e) => setLocalSearch(e.target.value)}
                  placeholder="Search account name..."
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

              <select
                aria-label="Filter by prop firm"
                value={firmFilter}
                onChange={(e) => pushUrl({ firm: e.target.value })}
                className="h-10 rounded-[14px] border border-[var(--border-line)] bg-[var(--bg-inset)] px-3.5 text-[13px] font-medium text-[var(--ink-primary)] outline-none focus:border-[var(--border-strong)] cursor-pointer"
              >
                <option value="all">All Prop Firms</option>
                {PROP_FIRMS.map((firm) => (
                  <option key={firm} value={firm}>
                    {firm}
                  </option>
                ))}
              </select>
            </div>

            {/* Clean typographic status tabs (zero pill-soup) */}
            <div className="flex flex-wrap items-center gap-5 text-[13px] font-medium">
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'profitable', label: 'Profitable' },
                  { id: 'losing', label: 'Losing' },
                  { id: 'active', label: 'Active' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => pushUrl({ status: tab.id })}
                  className={`transition-colors cursor-pointer ${
                    statusFilter === tab.id
                      ? 'text-[var(--ink-primary)] underline decoration-[var(--border-strong)] underline-offset-4'
                      : 'text-[var(--ink-soft)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {challenges.length === 0 ? (
            <div className="inset-tile p-12 text-center text-[14px] text-[var(--ink-soft)]">
              No challenges match the current URL filters.
            </div>
          ) : (
            <>
              {/* Mobile Cards */}
              <div className="space-y-3 md:hidden">
                {challenges.map((c) => {
                  const total = getChallengeTotal(c);
                  const evalSum = getEvaluationTotal(c);
                  const fundedSum = getFundedTotal(c);
                  return (
                    <article key={c.id} className="inset-tile space-y-3 p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h3 className="truncate text-[14px] font-semibold text-[var(--ink-primary)]">
                            {c.account_name}
                          </h3>
                          <p className="mt-0.5 font-mono text-[11px] text-[var(--ink-soft)]">
                            {formatShortDate(c.purchase_date)}
                            {c.prop_firm ? ` · ${c.prop_firm}` : ''}
                            {selectedTraderId === 'all' && traderNameMap.get(c.trader_id)
                              ? ` · ${traderNameMap.get(c.trader_id)}`
                              : ''}
                          </p>
                        </div>
                        <span
                          className={`font-mono text-[14px] font-semibold tabular-nums ${getValueColor(total)}`}
                        >
                          {formatCellUSD(total)}
                        </span>
                      </div>

                      <div className="grid grid-cols-4 gap-2 border-t border-[var(--border-line)] pt-3 text-center font-mono text-[11px]">
                        <div>
                          <span className="block text-[var(--ink-soft)]">Cost</span>
                          <span className="tabular-nums text-[var(--ink-body)]">
                            {formatCellUSD(c.cost)}
                          </span>
                        </div>
                        <div>
                          <span className="block text-[var(--ink-soft)]">Eval</span>
                          <span className={`tabular-nums ${getValueColor(evalSum)}`}>
                            {formatCellUSD(evalSum)}
                          </span>
                        </div>
                        <div>
                          <span className="block text-[var(--ink-soft)]">Funded</span>
                          <span className={`tabular-nums ${getValueColor(fundedSum)}`}>
                            {formatCellUSD(fundedSum)}
                          </span>
                        </div>
                        <div>
                          <span className="block text-[var(--ink-soft)]">Payout</span>
                          <span className={`tabular-nums ${getValueColor(c.phase9_payout)}`}>
                            {formatCellUSD(c.phase9_payout)}
                          </span>
                        </div>
                      </div>

                      {isAdmin && (
                        <div className="flex gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingChallenge(c);
                              setModalOpen(true);
                            }}
                            className="pill-secondary flex-1 py-2 text-[12px] font-medium cursor-pointer"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(c)}
                            className="pill-secondary flex-1 py-2 text-[12px] font-medium text-[var(--loss-ink)] cursor-pointer"
                          >
                            Delete
                          </button>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>

              {/* Desktop Institutional Table (F1–F15) */}
              <div className="hidden overflow-hidden rounded-[18px] border border-[var(--border-line)] md:block">
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left">
                    <thead>
                      <tr className="border-b border-[var(--border-line)] bg-[var(--bg-inset)] font-mono text-[10px] font-semibold uppercase tracking-[0.06em] text-[var(--ink-soft)]">
                        <th className="sticky left-0 z-20 min-w-[240px] bg-[var(--bg-inset)] px-4 py-3.5 shadow-[1px_0_0_0_var(--border-line)]">
                          <button
                            type="button"
                            onClick={() => handleSortClick('account_name')}
                            className="inline-flex items-center gap-1.5 hover:text-[var(--ink-primary)] cursor-pointer"
                          >
                            Account &amp; Date
                            <ArrowUpDown className="h-3 w-3" />
                          </button>
                        </th>
                        <th className="whitespace-nowrap px-3 py-3.5">Prop Firm</th>
                        <th className="px-3 py-3.5 text-right">
                          <button
                            type="button"
                            onClick={() => handleSortClick('cost')}
                            className="ml-auto inline-flex items-center gap-1 hover:text-[var(--ink-primary)] cursor-pointer"
                          >
                            Cost
                            <ArrowUpDown className="h-3 w-3" />
                          </button>
                        </th>
                        <th className="px-3 py-3.5 text-right">P2 D1</th>
                        <th className="px-3 py-3.5 text-right">P3 D2</th>
                        {FUNDED_PHASE_FIELDS.map((f) => (
                          <th key={f.key} className="px-2.5 py-3.5 text-right">
                            {f.shortLabel}
                          </th>
                        ))}
                        <th className="px-3 py-3.5 text-right">Payout</th>
                        <th className="px-4 py-3.5 text-right">
                          <button
                            type="button"
                            onClick={() => handleSortClick('total')}
                            className="ml-auto inline-flex items-center gap-1 hover:text-[var(--ink-primary)] cursor-pointer"
                          >
                            Net PnL
                            <ArrowUpDown className="h-3 w-3" />
                          </button>
                        </th>
                        <th className="min-w-[140px] px-3 py-3.5">Notes</th>
                        {isAdmin && <th className="px-4 py-3.5 text-right">Actions</th>}
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-[var(--border-line)] font-mono text-[12px] tabular-nums">
                      {challenges.map((c) => {
                        const total = getChallengeTotal(c);
                        return (
                          <tr
                            key={c.id}
                            className="group transition-colors hover:bg-[var(--bg-inset)]/60"
                          >
                            <td className="sticky left-0 z-10 bg-[var(--bg-surface)] px-4 py-3.5 font-sans shadow-[1px_0_0_0_var(--border-line)] group-hover:bg-[var(--bg-inset)]">
                              <div className="max-w-[220px] truncate text-[13px] font-medium text-[var(--ink-primary)]">
                                {c.account_name}
                              </div>
                              <div className="mt-0.5 font-mono text-[11px] text-[var(--ink-soft)]">
                                {formatShortDate(c.purchase_date)}
                                {c.closed_date && (
                                  <span className="ml-1.5 text-[var(--pastel-mint)]">
                                    · {formatShortDate(c.closed_date)}
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="whitespace-nowrap px-3 py-3.5 font-sans text-[12px] text-[var(--ink-body)]">
                              {c.prop_firm || '—'}
                            </td>
                            <td className="whitespace-nowrap px-3 py-3.5 text-right text-[var(--ink-soft)]">
                              {formatCellUSD(c.cost)}
                            </td>
                            <td className={`whitespace-nowrap px-3 py-3.5 text-right ${getValueColor(c.phase2_day1)}`}>
                              {formatCellUSD(c.phase2_day1)}
                            </td>
                            <td className={`whitespace-nowrap px-3 py-3.5 text-right ${getValueColor(c.phase3_day2)}`}>
                              {formatCellUSD(c.phase3_day2)}
                            </td>
                            {FUNDED_PHASE_FIELDS.map((f) => (
                              <td
                                key={f.key}
                                className={`whitespace-nowrap px-2.5 py-3.5 text-right ${getValueColor(c[f.key])}`}
                              >
                                {formatCellUSD(c[f.key])}
                              </td>
                            ))}
                            <td className={`whitespace-nowrap px-3 py-3.5 text-right font-semibold ${getValueColor(c.phase9_payout)}`}>
                              {formatCellUSD(c.phase9_payout)}
                            </td>
                            <td className={`whitespace-nowrap px-4 py-3.5 text-right font-semibold ${getValueColor(total)}`}>
                              {formatCellUSD(total)}
                            </td>
                            <td className="px-3 py-3.5 font-sans text-[12px] text-[var(--ink-soft)]">
                              <div className="max-w-[160px] truncate" title={c.notes || ''}>
                                {c.notes || '—'}
                              </div>
                            </td>
                            {isAdmin && (
                              <td className="whitespace-nowrap px-4 py-3.5 text-right">
                                <div className="inline-flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingChallenge(c);
                                      setModalOpen(true);
                                    }}
                                    title="Edit"
                                    className="rounded-lg p-1.5 text-[var(--ink-soft)] hover:bg-[var(--bg-surface-raised)] hover:text-[var(--ink-primary)] cursor-pointer"
                                  >
                                    <Edit3 className="h-3.5 w-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDelete(c)}
                                    title="Delete"
                                    className="rounded-lg p-1.5 text-[var(--ink-soft)] hover:bg-[var(--bg-surface-raised)] hover:text-[var(--loss-ink)] cursor-pointer"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              </td>
                            )}
                          </tr>
                        );
                      })}
                    </tbody>

                    <tfoot className="border-t border-[var(--border-strong)] bg-[var(--bg-inset)] font-mono text-[12px] font-semibold tabular-nums">
                      <tr>
                        <td className="sticky left-0 z-10 bg-[var(--bg-inset)] px-4 py-3.5 font-sans text-[12px] uppercase tracking-[0.04em] text-[var(--ink-soft)] shadow-[1px_0_0_0_var(--border-line)]">
                          Total ({challenges.length})
                        </td>
                        <td className="px-3 py-3.5" />
                        <td className="px-3 py-3.5 text-right text-[var(--ink-body)]">
                          {formatCellUSD(columnTotals.cost)}
                        </td>
                        <td className={`px-3 py-3.5 text-right ${getValueColor(columnTotals.p2)}`}>
                          {formatCellUSD(columnTotals.p2)}
                        </td>
                        <td className={`px-3 py-3.5 text-right ${getValueColor(columnTotals.p3)}`}>
                          {formatCellUSD(columnTotals.p3)}
                        </td>
                        {FUNDED_PHASE_FIELDS.map((f) => (
                          <td
                            key={f.key}
                            className={`px-2.5 py-3.5 text-right ${getValueColor(columnTotals.funded[f.key])}`}
                          >
                            {formatCellUSD(columnTotals.funded[f.key])}
                          </td>
                        ))}
                        <td className={`px-3 py-3.5 text-right ${getValueColor(columnTotals.payout)}`}>
                          {formatCellUSD(columnTotals.payout)}
                        </td>
                        <td className={`px-4 py-3.5 text-right ${getValueColor(columnTotals.total)}`}>
                          {formatCellUSD(columnTotals.total)}
                        </td>
                        <td colSpan={isAdmin ? 2 : 1} />
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>
            </>
          )}
        </section>
      </main>

      {isAdmin && modalOpen && (
        <ChallengeModal
          key={editingChallenge?.id || 'new-challenge'}
          isOpen={modalOpen}
          onClose={() => setModalOpen(false)}
          onSave={handleSaveChallenge}
          traders={traders}
          defaultTraderId={selectedTraderId}
          challenge={editingChallenge}
        />
      )}
    </div>
  );
}
