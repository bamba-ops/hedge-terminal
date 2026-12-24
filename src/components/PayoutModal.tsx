'use client';

import { useState } from 'react';
import { X, Save, AlertCircle } from 'lucide-react';
import type { Payout, Trader } from '@/lib/db';

interface PayoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: Omit<Payout, 'id'>) => Promise<void>;
  traders: Trader[];
  defaultTraderId: string;
  payout?: Payout | null;
}

export function PayoutModal({
  isOpen,
  onClose,
  onSave,
  traders,
  defaultTraderId,
  payout,
}: PayoutModalProps) {
  const initialTraderId =
    payout?.trader_id ||
    (defaultTraderId !== 'all' ? defaultTraderId : traders[0]?.id || '');

  const [traderId, setTraderId] = useState(initialTraderId);
  const [amount, setAmount] = useState(payout?.amount ? String(payout.amount) : '');
  const [payoutDate, setPayoutDate] = useState(
    payout?.payout_date || new Date().toISOString().slice(0, 10)
  );
  const [notes, setNotes] = useState(payout?.notes || '');
  const [errorMsg, setErrorMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!traderId) {
      setErrorMsg('Please select a trader profile.');
      return;
    }
    const parsedAmount = Number(amount);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setErrorMsg('Amount must be greater than zero.');
      return;
    }
    if (!payoutDate) {
      setErrorMsg('Payout date is required.');
      return;
    }

    setIsSubmitting(true);
    setErrorMsg('');
    try {
      await onSave({
        trader_id: traderId,
        amount: parsedAmount,
        payout_date: payoutDate,
        notes: notes.trim() || null,
      });
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save payout.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const inputClass =
    'h-11 w-full rounded-[14px] border border-[var(--border-line)] bg-[var(--bg-inset)] px-3.5 text-[14px] text-[var(--ink-primary)] placeholder:text-[var(--ink-soft)] outline-none focus:border-[var(--border-strong)]';
  const labelClass = 'mb-1.5 block text-[12px] font-medium text-[var(--ink-soft)]';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="bento-card w-full max-w-md overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[var(--border-line)] px-6 py-5">
          <div>
            <h2 className="text-[18px] font-semibold tracking-[-0.03em] text-[var(--ink-primary)]">
              {payout ? 'Edit Payout' : 'Record Payout'}
            </h2>
            <p className="mt-0.5 text-[13px] text-[var(--ink-soft)]">
              Log a personal profit withdrawal for a trader profile.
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

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          {errorMsg && (
            <div className="flex items-center gap-2 rounded-[14px] border border-[#f27482]/30 bg-[#f27482]/10 px-4 py-3 text-[13px] text-[var(--loss-ink)]">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div>
            <label className={labelClass}>Trader</label>
            <select
              value={traderId}
              onChange={(e) => setTraderId(e.target.value)}
              className={inputClass}
              required
            >
              {traders.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className={labelClass}>Amount ($)</label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                required
                placeholder="1500.00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className={`${inputClass} font-mono`}
                autoFocus
              />
            </div>

            <div>
              <label className={labelClass}>Payout Date</label>
              <input
                type="date"
                required
                value={payoutDate}
                onChange={(e) => setPayoutDate(e.target.value)}
                className={`${inputClass} font-mono`}
              />
            </div>
          </div>

          <div>
            <label className={labelClass}>Notes</label>
            <textarea
              rows={3}
              placeholder="Optional reference, prop firm split, bank transfer..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full resize-none rounded-[14px] border border-[var(--border-line)] bg-[var(--bg-inset)] px-3.5 py-2.5 text-[14px] text-[var(--ink-primary)] placeholder:text-[var(--ink-soft)] outline-none focus:border-[var(--border-strong)]"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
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
              <span>{isSubmitting ? 'Saving...' : 'Save Payout'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
