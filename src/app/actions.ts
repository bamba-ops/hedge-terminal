'use server';

import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import type { Challenge, Payout, Trader } from '@/lib/db';

function revalidateAllDashboardRoutes() {
  revalidatePath('/');
  revalidatePath('/challenges');
  revalidatePath('/payouts');
  revalidatePath('/daily');
  revalidatePath('/settings');
}

export async function createTraderAction(name: string): Promise<Trader> {
  await requireAdmin();
  const cleanName = name.trim();
  if (!cleanName) throw new Error('Trader name cannot be empty.');

  const supabase = await createClient();
  const { data, error } = await supabase
    .from('traders')
    .insert([{ name: cleanName }])
    .select()
    .single();

  if (error) throw new Error(error.message);
  revalidateAllDashboardRoutes();
  return data as Trader;
}

export async function updateTraderAction(id: string, name: string): Promise<Trader> {
  await requireAdmin();
  const cleanName = name.trim();
  if (!cleanName) throw new Error('Trader name cannot be empty.');

  const supabase = await createClient();
  const { data, error } = await supabase
    .from('traders')
    .update({ name: cleanName })
    .eq('id', id)
    .select()
    .single();

  if (error) throw new Error(error.message);
  revalidateAllDashboardRoutes();
  return data as Trader;
}

export async function deleteTraderAction(id: string): Promise<void> {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase.from('traders').delete().eq('id', id);
  if (error) throw new Error(error.message);
  revalidateAllDashboardRoutes();
}

export async function createChallengeAction(
  challenge: Omit<Challenge, 'id'>
): Promise<Challenge> {
  await requireAdmin();
  const supabase = await createClient();
  const now = new Date().toISOString();

  const { data, error } = await supabase
    .from('challenges')
    .insert([{ ...challenge, created_at: now, updated_at: now }])
    .select()
    .single();

  if (error) throw new Error(error.message);
  revalidateAllDashboardRoutes();
  return data as Challenge;
}

export async function updateChallengeAction(
  id: string,
  challenge: Partial<Omit<Challenge, 'id'>>
): Promise<Challenge> {
  await requireAdmin();
  const supabase = await createClient();

  const { data, error } = await supabase
    .from('challenges')
    .update({ ...challenge, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select()
    .single();

  if (error) throw new Error(error.message);
  revalidateAllDashboardRoutes();
  return data as Challenge;
}

export async function deleteChallengeAction(id: string): Promise<void> {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase.from('challenges').delete().eq('id', id);
  if (error) throw new Error(error.message);
  revalidateAllDashboardRoutes();
}

export async function createPayoutAction(payout: Omit<Payout, 'id'>): Promise<Payout> {
  await requireAdmin();
  const supabase = await createClient();

  const { data, error } = await supabase
    .from('payouts')
    .insert([{ ...payout, created_at: new Date().toISOString() }])
    .select()
    .single();

  if (error) throw new Error(error.message);
  revalidateAllDashboardRoutes();
  return data as Payout;
}

export async function updatePayoutAction(
  id: string,
  payout: Partial<Omit<Payout, 'id'>>
): Promise<Payout> {
  await requireAdmin();
  const supabase = await createClient();

  const { data, error } = await supabase
    .from('payouts')
    .update(payout)
    .eq('id', id)
    .select()
    .single();

  if (error) throw new Error(error.message);
  revalidateAllDashboardRoutes();
  return data as Payout;
}

export async function deletePayoutAction(id: string): Promise<void> {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase.from('payouts').delete().eq('id', id);
  if (error) throw new Error(error.message);
  revalidateAllDashboardRoutes();
}
