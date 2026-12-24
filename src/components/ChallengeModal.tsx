'use client';

import { useMemo, useState } from 'react';
import { X, Save, AlertCircle } from 'lucide-react';
import type { Challenge, Trader } from '@/lib/db';
import { PROP_FIRMS, type PropFirm } from '@/lib/propFirms';
import { FUNDED_PHASE_FIELDS, type FundedPhaseKey } from '@/lib/challengePhases';

interface ChallengeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: Omit<Challenge, 'id'>) => Promise<void>;
  traders: Trader[];
  defaultTraderId: string;
  challenge?: Challenge | null;
}

export function ChallengeModal({
  isOpen,
  onClose,
  onSave,
  traders,
  defaultTraderId,
  challenge,
}: ChallengeModalProps) {
  const initialTraderId =
    challenge?.trader_id ||
    (defaultTraderId !== 'all' ? defaultTraderId : traders[0]?.id || '');

  const [traderId, setTraderId] = useState(initialTraderId);
  const [propFirm, setPropFirm] = useState<string>(challenge?.prop_firm || '');
  const [accountName, setAccountName] = useState(challenge?.account_name || '');
  const [purchaseDate, setPurchaseDate] = useState(
    challenge?.purchase_date || new Date().toISOString().slice(0, 10)
  );
  const [cost, setCost] = useState(
    challenge?.cost ? String(Math.abs(challenge.cost)) : ''
  );
  const [closedDate, setClosedDate] = useState(challenge?.closed_date || '');
  const [phase2, setPhase2] = useState(
    challenge?.phase2_day1 !== null && challenge?.phase2_day1 !== undefined
      ? String(challenge.phase2_day1)
      : ''
  );
  const [phase3, setPhase3] = useState(
    challenge?.phase3_day2 !== null && challenge?.phase3_day2 !== undefined
      ? String(challenge.phase3_day2)
      : ''
  );
  const [fundedPhases, setFundedPhases] = useState<Record<FundedPhaseKey, string>>(() => {
    const initial = {} as Record<FundedPhaseKey, string>;
    for (const f of FUNDED_PHASE_FIELDS) {
      const val = challenge?.[f.key];
      initial[f.key] = val !== null && val !== undefined ? String(val) : '';
    }
    return initial;
  });
  const [phase9, setPhase9] = useState(
    challenge?.phase9_payout !== null && challenge?.phase9_payout !== undefined
      ? String(challenge.phase9_payout)
      : ''
  );
  const [notes, setNotes] = useState(challenge?.notes || '');
  const [errorMsg, setErrorMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const previewTotal = useMemo(() => {
    const costNum = cost.trim() !== '' ? -Math.abs(Number(cost) || 0) : 0;
    const p2 = Number(phase2) || 0;
    const p3 = Number(phase3) || 0;
    const fundedSum = FUNDED_PHASE_FIELDS.reduce(
      (sum, f) => sum + (Number(fundedPhases[f.key]) || 0),
      0
    );
    const p9 = Number(phase9) || 0;
    return costNum + p2 + p3 + fundedSum + p9;
  }, [cost, phase2, phase3, fundedPhases, phase9]);

  if (!isOpen) return null;

  const toNumOrNull = (val: string) => {
    if (val.trim() === '') return null;
    const n = Number(val);
    return Number.isNaN(n) ? null : n;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!traderId) {
      setErrorMsg('Please select a trader profile.');
      return;
    }
    if (!accountName.trim()) {
      setErrorMsg('Account name is required.');
      return;
    }
    if (!purchaseDate) {
      setErrorMsg('Purchase date is required.');
      return;
    }
    const costNum = Number(cost);
    if (cost.trim() !== '' && (Number.isNaN(costNum) || costNum < 0)) {
      setErrorMsg('Cost must be a positive number or zero.');
      return;
    }

    setIsSubmitting(true);
    setErrorMsg('');
    try {
      await onSave({
        trader_id: traderId,
        account_name: accountName.trim(),
        prop_firm: (propFirm || null) as PropFirm | null,
        purchase_date: purchaseDate,
        cost: cost.trim() !== '' ? -Math.abs(costNum) : 0,
        phase2_day1: toNumOrNull(phase2),
        phase3_day2: toNumOrNull(phase3),
        phase4_funded_day1: toNumOrNull(fundedPhases.phase4_funded_day1),
        phase5_funded_day2: toNumOrNull(fundedPhases.phase5_funded_day2),
        phase6_funded_day3: toNumOrNull(fundedPhases.phase6_funded_day3),
        phase7_funded_day4: toNumOrNull(fundedPhases.phase7_funded_day4),
        phase8_funded_day5: toNumOrNull(fundedPhases.phase8_funded_day5),
        funded_day6: toNumOrNull(fundedPhases.funded_day6),
        funded_day7: toNumOrNull(fundedPhases.funded_day7),
        funded_day8: toNumOrNull(fundedPhases.funded_day8),
        funded_day9: toNumOrNull(fundedPhases.funded_day9),
        funded_day10: toNumOrNull(fundedPhases.funded_day10),
        funded_day11: toNumOrNull(fundedPhases.funded_day11),
        funded_day12: toNumOrNull(fundedPhases.funded_day12),
        funded_day13: toNumOrNull(fundedPhases.funded_day13),
        funded_day14: toNumOrNull(fundedPhases.funded_day14),
        funded_day15: toNumOrNull(fundedPhases.funded_day15),
        phase9_payout: toNumOrNull(phase9),
        closed_date: closedDate.trim() || null,
        notes: notes.trim() || null,
      });
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save challenge.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const inputClass =
    'h-10 w-full rounded-[12px] border border-[var(--border-line)] bg-[var(--bg-inset)] px-3 font-mono text-[13px] text-[var(--ink-primary)] placeholder:text-[var(--ink-soft)] outline-none transition-[border-color] focus:border-[var(--border-strong)]';
  const labelClass =
    'mb-1.5 block text-[11px] font-medium text-[var(--ink-soft)]';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-3 backdrop-blur-md sm:p-5"
      onClick={onClose}
    >
      <div
        className="bento-card flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--border-line)] px-6 py-5">
          <div>
            <h2 className="text-[18px] font-semibold tracking-[-0.03em] text-[var(--ink-primary)]">
              {challenge ? 'Edit Challenge' : 'New Challenge'}
            </h2>
            <p className="mt-0.5 text-[13px] text-[var(--ink-soft)]">
              Record evaluation, funded run days (F1–F15), and payout settlement.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="pill-secondary inline-flex h-9 w-9 items-center justify-center text-[var(--ink-soft)] hover:text-[var(--ink-primary)] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-6 py-5">
            {errorMsg && (
              <div className="flex items-center gap-2.5 rounded-[14px] border border-[#f27482]/30 bg-[#f27482]/10 px-4 py-3 text-[13px] text-[var(--loss-ink)]">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* 1. General Info */}
            <section className="inset-tile space-y-4 p-5">
              <h3 className="font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--ink-soft)]">
                1. Account Details
              </h3>
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                <div>
                  <label className={labelClass}>Trader</label>
                  <select
                    value={traderId}
                    onChange={(e) => setTraderId(e.target.value)}
                    className={`${inputClass} font-sans`}
                    required
                  >
                    {traders.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={labelClass}>Prop Firm</label>
                  <select
                    value={propFirm}
                    onChange={(e) => setPropFirm(e.target.value)}
                    className={`${inputClass} font-sans`}
                  >
                    <option value="">Select prop firm...</option>
                    {PROP_FIRMS.map((firm) => (
                      <option key={firm} value={firm}>
                        {firm}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={labelClass}>Account Name</label>
                  <input
                    type="text"
                    required
                    placeholder="LFE050-001"
                    value={accountName}
                    onChange={(e) => setAccountName(e.target.value)}
                    className={inputClass}
                    autoFocus
                  />
                </div>

                <div>
                  <label className={labelClass}>Purchase Date</label>
                  <input
                    type="date"
                    required
                    value={purchaseDate}
                    onChange={(e) => setPurchaseDate(e.target.value)}
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>Purchase Cost ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="84.00"
                    value={cost}
                    onChange={(e) => setCost(e.target.value)}
                    className={inputClass}
                  />
                </div>

                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <label className="text-[11px] font-medium text-[var(--ink-soft)]">
                      Closed Date
                    </label>
                    <button
                      type="button"
                      onClick={() => setClosedDate(new Date().toISOString().slice(0, 10))}
                      className="text-[11px] font-medium text-[var(--pastel-mint)] hover:underline cursor-pointer"
                    >
                      Today
                    </button>
                  </div>
                  <input
                    type="date"
                    value={closedDate}
                    onChange={(e) => setClosedDate(e.target.value)}
                    className={inputClass}
                  />
                </div>
              </div>
            </section>

            {/* 2. Evaluation */}
            <section className="inset-tile space-y-4 p-5">
              <h3 className="font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--ink-soft)]">
                2. Evaluation Phases
              </h3>
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div>
                  <label className={labelClass}>Phase 2 — Day 1 ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    placeholder="0.00"
                    value={phase2}
                    onChange={(e) => setPhase2(e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Phase 3 — Day 2 ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    placeholder="0.00"
                    value={phase3}
                    onChange={(e) => setPhase3(e.target.value)}
                    className={inputClass}
                  />
                </div>
              </div>
            </section>

            {/* 3. Funded Run F1–F15 & Payout */}
            <section className="inset-tile space-y-4 p-5">
              <h3 className="font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--ink-soft)]">
                3. Funded Run (F1 – F15) &amp; Payout
              </h3>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
                {FUNDED_PHASE_FIELDS.map((field) => (
                  <div key={field.key}>
                    <label className={labelClass}>Funded D{field.dayNumber} ({field.shortLabel})</label>
                    <input
                      type="number"
                      step="0.01"
                      placeholder="0.00"
                      value={fundedPhases[field.key]}
                      onChange={(e) =>
                        setFundedPhases((prev) => ({ ...prev, [field.key]: e.target.value }))
                      }
                      className={inputClass}
                    />
                  </div>
                ))}
              </div>

              <div className="pt-1">
                <label className={labelClass}>Payout Received ($)</label>
                <input
                  type="number"
                  step="0.01"
                  placeholder="0.00"
                  value={phase9}
                  onChange={(e) => setPhase9(e.target.value)}
                  className={inputClass}
                />
              </div>
            </section>

            {/* 4. Notes */}
            <section className="inset-tile space-y-3 p-5">
              <h3 className="font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--ink-soft)]">
                4. Notes
              </h3>
              <textarea
                rows={2}
                placeholder="Optional account notes or prop firm context..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full resize-none rounded-[12px] border border-[var(--border-line)] bg-[var(--bg-inset)] px-3 py-2.5 text-[13px] text-[var(--ink-primary)] placeholder:text-[var(--ink-soft)] outline-none focus:border-[var(--border-strong)]"
              />
            </section>
          </div>

          {/* Footer */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--border-line)] px-6 py-4">
            <div className="flex items-baseline gap-2.5">
              <span className="text-[12px] text-[var(--ink-soft)]">Computed Net PnL</span>
              <span
                className="font-mono text-[16px] font-semibold tabular-nums"
                style={{
                  color:
                    previewTotal > 0
                      ? 'var(--pastel-mint)'
                      : previewTotal < 0
                      ? 'var(--loss-ink)'
                      : 'var(--ink-primary)',
                }}
              >
                {previewTotal > 0 ? '+' : ''}
                {new Intl.NumberFormat('en-US', {
                  style: 'currency',
                  currency: 'USD',
                }).format(previewTotal)}
              </span>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onClose}
                disabled={isSubmitting}
                className="pill-secondary h-10 px-5 text-[13px] font-medium cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="pill-primary inline-flex h-10 items-center gap-2 px-5 text-[13px] font-medium cursor-pointer disabled:opacity-50"
              >
                <Save className="h-3.5 w-3.5" />
                <span>{isSubmitting ? 'Saving...' : 'Save Challenge'}</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
