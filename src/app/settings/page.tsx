import { requireAuth, type UserProfile } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { SettingsClient } from '@/components/SettingsClient';
import type { Trader } from '@/lib/db';

export const dynamic = 'force-dynamic';

export default async function SettingsPage() {
  const profile = await requireAuth();
  const supabase = await createClient();
  const isAdmin = profile.role === 'admin';

  const [profilesRes, tradersRes, challengesRes] = await Promise.all([
    isAdmin
      ? supabase
          .from('profiles')
          .select('id, username, role, trader_id, created_at')
          .order('created_at', { ascending: true })
      : Promise.resolve({ data: [] }),
    supabase.from('traders').select('*').order('name', { ascending: true }),
    isAdmin
      ? supabase.from('challenges').select('trader_id')
      : Promise.resolve({ data: [] }),
  ]);

  const users = (profilesRes.data || []) as UserProfile[];
  const rawTraders = (tradersRes.data || []) as Trader[];
  const countMap = new Map<string, number>();
  for (const row of (challengesRes.data || []) as Array<{ trader_id: string }>) {
    countMap.set(row.trader_id, (countMap.get(row.trader_id) || 0) + 1);
  }

  const tradersWithCounts = rawTraders.map((t) => ({
    ...t,
    challengeCount: countMap.get(t.id) || 0,
  }));

  return (
    <SettingsClient
      profile={profile}
      users={users}
      traders={tradersWithCounts}
    />
  );
}
