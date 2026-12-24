import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';

export type UserRole = 'admin' | 'user';

export interface UserProfile {
  id: string;
  username: string;
  role: UserRole;
  trader_id: string | null;
  created_at?: string;
}

export function usernameToEmail(username: string): string {
  const normalized = username.trim().toLowerCase().replace(/[^a-z0-9._-]/g, '');
  return `${normalized}@hedge.local`;
}

export async function getCurrentProfile(): Promise<UserProfile | null> {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) return null;

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('id, username, role, trader_id, created_at')
    .eq('id', user.id)
    .single();

  if (profileError || !profile) return null;

  return profile as UserProfile;
}

export async function requireAuth(): Promise<UserProfile> {
  const profile = await getCurrentProfile();
  if (!profile) {
    redirect('/login');
  }
  return profile;
}

export async function requireAdmin(): Promise<UserProfile> {
  const profile = await requireAuth();
  if (profile.role !== 'admin') {
    redirect('/');
  }
  return profile;
}
