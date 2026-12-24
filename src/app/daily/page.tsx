import { requireAdmin } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { getDateCutoff, parseDatePreset } from '@/lib/dateRange';
import {
  DailyLedgerClient,
  type DailyFilterMode,
} from '@/components/DailyLedgerClient';
import type { Challenge, Payout, Trader } from '@/lib/db';

export const dynamic = 'force-dynamic';

interface DailyPageProps {
  searchParams: Promise<{
    trader?: string;
    range?: string;
    mode?: string;
    q?: string;
  }>;
}

export default async function DailyPage({ searchParams }: DailyPageProps) {
  const [profile, params] = await Promise.all([requireAdmin(), searchParams]);
  const supabase = await createClient();

  const activeRange = parseDatePreset(params.range);
  const filterMode: DailyFilterMode = params.mode === 'active' ? 'active' : 'all';
  const searchQuery = (params.q || '').trim();

  const { data: tradersData } = await supabase
    .from('traders')
    .select('*')
    .order('name', { ascending: true });
  const traders = (tradersData || []) as Trader[];

  let activeTraderId = 'all';
  if (params.trader && params.trader !== 'all' && traders.some((t) => t.id === params.trader)) {
    activeTraderId = params.trader;
  }

  let challengesQuery = supabase
    .from('challenges')
    .select('*')
    .order('purchase_date', { ascending: false });
  let payoutsQuery = supabase
    .from('payouts')
    .select('*')
    .order('payout_date', { ascending: false });

  if (activeTraderId !== 'all') {
    challengesQuery = challengesQuery.eq('trader_id', activeTraderId);
    payoutsQuery = payoutsQuery.eq('trader_id', activeTraderId);
  }

  const cutoff = getDateCutoff(activeRange);
  if (cutoff) {
    payoutsQuery = payoutsQuery.gte('payout_date', cutoff);
  }

  const [challengesRes, payoutsRes] = await Promise.all([challengesQuery, payoutsQuery]);
  let challenges = (challengesRes.data || []) as Challenge[];
  if (cutoff) {
    challenges = challenges.filter((c) => {
      const ref = c.closed_date?.trim() || c.purchase_date;
      return ref >= cutoff;
    });
  }
  const payouts = (payoutsRes.data || []) as Payout[];

  return (
    <DailyLedgerClient
      profile={profile}
      traders={traders}
      challenges={challenges}
      payouts={payouts}
      selectedTraderId={activeTraderId}
      datePreset={activeRange}
      filterMode={filterMode}
      searchQuery={searchQuery}
    />
  );
}
