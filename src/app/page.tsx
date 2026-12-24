import { requireAuth } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { getEconomicCalendar } from '@/lib/economicCalendar';
import { OverviewClient } from '@/components/OverviewClient';
import type { DatePreset } from '@/components/AppNavbar';
import type { Challenge, Payout, Trader } from '@/lib/db';

export const dynamic = 'force-dynamic';

const VALID_RANGES = new Set<DatePreset>(['all', 'month', '30d', 'ytd']);

function getDateCutoff(preset: DatePreset): string | null {
  if (preset === 'all') return null;
  const now = new Date();
  if (preset === 'month') {
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;
  }
  if (preset === '30d') {
    const start = new Date(now);
    start.setDate(start.getDate() - 30);
    return start.toISOString().slice(0, 10);
  }
  return `${now.getFullYear()}-01-01`;
}

interface OverviewPageProps {
  searchParams: Promise<{
    trader?: string;
    range?: string;
  }>;
}

export default async function OverviewPage({ searchParams }: OverviewPageProps) {
  const [profile, params] = await Promise.all([requireAuth(), searchParams]);
  const supabase = await createClient();

  const isAdmin = profile.role === 'admin';
  const rawRange = params.range as DatePreset | undefined;
  const activeRange: DatePreset = rawRange && VALID_RANGES.has(rawRange) ? rawRange : 'all';

  // Fetch traders list first (scoped by RLS for user, all for admin)
  const { data: tradersData } = await supabase
    .from('traders')
    .select('*')
    .order('name', { ascending: true });
  const traders = (tradersData || []) as Trader[];

  // Resolve requested trader from URL (?trader=<id>) for admin; lock to own trader_id for user
  let activeTraderId = 'all';
  if (!isAdmin) {
    activeTraderId = profile.trader_id || 'all';
  } else if (params.trader && params.trader !== 'all') {
    const exists = traders.some((t) => t.id === params.trader);
    if (exists) {
      activeTraderId = params.trader;
    }
  }

  // Query Supabase filtered directly by URL trader parameter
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

  const [challengesRes, payoutsRes, calendarEvents] = await Promise.all([
    challengesQuery,
    payoutsQuery,
    isAdmin ? getEconomicCalendar() : Promise.resolve([]),
  ]);

  let challenges = (challengesRes.data || []) as Challenge[];
  if (cutoff) {
    challenges = challenges.filter((c) => {
      const refDate = c.closed_date?.trim() || c.purchase_date;
      return refDate >= cutoff;
    });
  }
  const payouts = (payoutsRes.data || []) as Payout[];

  return (
    <OverviewClient
      profile={profile}
      traders={traders}
      challenges={challenges}
      payouts={payouts}
      calendarEvents={calendarEvents}
      selectedTraderId={activeTraderId}
      datePreset={activeRange}
    />
  );
}
