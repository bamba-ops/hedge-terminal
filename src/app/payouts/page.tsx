import { requireAuth } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { getDateCutoff, parseDatePreset } from '@/lib/dateRange';
import {
  PayoutsClient,
  type PayoutSortField,
  type SortOrder,
} from '@/components/PayoutsClient';
import type { Payout, Trader } from '@/lib/db';

export const dynamic = 'force-dynamic';

interface PayoutsPageProps {
  searchParams: Promise<{
    trader?: string;
    range?: string;
    q?: string;
    sort?: string;
    order?: string;
  }>;
}

export default async function PayoutsPage({ searchParams }: PayoutsPageProps) {
  const [profile, params] = await Promise.all([requireAuth(), searchParams]);
  const supabase = await createClient();
  const isAdmin = profile.role === 'admin';

  const activeRange = parseDatePreset(params.range);
  const searchQuery = (params.q || '').trim();
  const sortField: PayoutSortField = params.sort === 'amount' ? 'amount' : 'payout_date';
  const sortOrder: SortOrder = params.order === 'asc' ? 'asc' : 'desc';

  const { data: tradersData } = await supabase
    .from('traders')
    .select('*')
    .order('name', { ascending: true });
  const traders = (tradersData || []) as Trader[];

  let activeTraderId = 'all';
  if (!isAdmin) {
    activeTraderId = profile.trader_id || 'all';
  } else if (params.trader && params.trader !== 'all' && traders.some((t) => t.id === params.trader)) {
    activeTraderId = params.trader;
  }

  let query = supabase
    .from('payouts')
    .select('*')
    .order(sortField, { ascending: sortOrder === 'asc' });

  if (activeTraderId !== 'all') {
    query = query.eq('trader_id', activeTraderId);
  }
  const cutoff = getDateCutoff(activeRange);
  if (cutoff) {
    query = query.gte('payout_date', cutoff);
  }
  if (searchQuery) {
    query = query.ilike('notes', `%${searchQuery}%`);
  }

  const { data: payoutsData } = await query;
  const payouts = (payoutsData || []) as Payout[];

  return (
    <PayoutsClient
      profile={profile}
      traders={traders}
      payouts={payouts}
      selectedTraderId={activeTraderId}
      datePreset={activeRange}
      searchQuery={searchQuery}
      sortField={sortField}
      sortOrder={sortOrder}
    />
  );
}
