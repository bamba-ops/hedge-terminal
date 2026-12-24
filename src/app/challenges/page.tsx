import { requireAuth } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { getDateCutoff, parseDatePreset } from '@/lib/dateRange';
import { getChallengeTotal } from '@/lib/challengePhases';
import {
  ChallengesClient,
  type ChallengeSortField,
  type ChallengeStatusFilter,
  type SortOrder,
} from '@/components/ChallengesClient';
import { PROP_FIRMS, type Challenge, type PropFirm, type Trader } from '@/lib/db';

export const dynamic = 'force-dynamic';

interface ChallengesPageProps {
  searchParams: Promise<{
    trader?: string;
    range?: string;
    firm?: string;
    q?: string;
    status?: string;
    sort?: string;
    order?: string;
  }>;
}

const VALID_STATUS = new Set<ChallengeStatusFilter>(['all', 'profitable', 'losing', 'active']);
const VALID_SORT = new Set<ChallengeSortField>(['purchase_date', 'account_name', 'cost', 'total']);
const VALID_FIRMS = new Set<string>(PROP_FIRMS);

export default async function ChallengesPage({ searchParams }: ChallengesPageProps) {
  const [profile, params] = await Promise.all([requireAuth(), searchParams]);
  const supabase = await createClient();
  const isAdmin = profile.role === 'admin';

  const activeRange = parseDatePreset(params.range);
  const activeFirm: string =
    params.firm && VALID_FIRMS.has(params.firm) ? (params.firm as PropFirm) : 'all';
  const searchQuery = (params.q || '').trim();
  const statusFilter: ChallengeStatusFilter = VALID_STATUS.has(params.status as ChallengeStatusFilter)
    ? (params.status as ChallengeStatusFilter)
    : 'all';
  const sortField: ChallengeSortField = VALID_SORT.has(params.sort as ChallengeSortField)
    ? (params.sort as ChallengeSortField)
    : 'purchase_date';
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

  // URL-driven Supabase query
  let query = supabase.from('challenges').select('*');

  if (activeTraderId !== 'all') {
    query = query.eq('trader_id', activeTraderId);
  }
  if (activeFirm !== 'all') {
    query = query.eq('prop_firm', activeFirm);
  }
  if (searchQuery) {
    query = query.ilike('account_name', `%${searchQuery}%`);
  }
  if (sortField !== 'total') {
    query = query.order(sortField, { ascending: sortOrder === 'asc' });
  } else {
    query = query.order('purchase_date', { ascending: false });
  }

  const { data: rawChallenges } = await query;
  let challenges = (rawChallenges || []) as Challenge[];

  const cutoff = getDateCutoff(activeRange);
  if (cutoff) {
    challenges = challenges.filter((c) => {
      const ref = c.closed_date?.trim() || c.purchase_date;
      return ref >= cutoff;
    });
  }

  // Compute counts before status filter
  let active = 0;
  let losing = 0;
  let profitable = 0;
  for (const c of challenges) {
    const total = getChallengeTotal(c);
    if (total > 0) profitable += 1;
    else if (total < 0) losing += 1;
    if (!c.closed_date && (c.phase9_payout === null || c.phase9_payout === undefined) && total < 0) {
      active += 1;
    }
  }
  const counts = { total: challenges.length, active, losing, profitable };

  if (statusFilter === 'profitable') {
    challenges = challenges.filter((c) => getChallengeTotal(c) > 0);
  } else if (statusFilter === 'losing') {
    challenges = challenges.filter((c) => getChallengeTotal(c) < 0);
  } else if (statusFilter === 'active') {
    challenges = challenges.filter(
      (c) =>
        !c.closed_date &&
        (c.phase9_payout === null || c.phase9_payout === undefined) &&
        getChallengeTotal(c) < 0
    );
  }

  if (sortField === 'total') {
    challenges.sort((a, b) => {
      const diff = getChallengeTotal(a) - getChallengeTotal(b);
      return sortOrder === 'asc' ? diff : -diff;
    });
  }

  return (
    <ChallengesClient
      profile={profile}
      traders={traders}
      challenges={challenges}
      selectedTraderId={activeTraderId}
      datePreset={activeRange}
      firmFilter={activeFirm}
      searchQuery={searchQuery}
      statusFilter={statusFilter}
      sortField={sortField}
      sortOrder={sortOrder}
      counts={counts}
    />
  );
}
