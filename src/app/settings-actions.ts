'use server';

import { revalidatePath } from 'next/cache';
import { requireAdmin, requireAuth, usernameToEmail, type UserRole } from '@/lib/auth';
import { createAdminClient, createClient } from '@/lib/supabase/server';

export interface CreateUserInput {
  username: string;
  password: string;
  role: UserRole;
  traderId: string | null;
}

export async function createUserAction(input: CreateUserInput) {
  await requireAdmin();

  const username = input.username.trim();
  if (!username || username.length < 2) {
    throw new Error('Username must be at least 2 characters.');
  }
  if (!input.password || input.password.length < 6) {
    throw new Error('Password must be at least 6 characters.');
  }
  if (input.role === 'user' && !input.traderId) {
    throw new Error('Please assign a trader profile to a standard user.');
  }

  const admin = createAdminClient();
  const email = usernameToEmail(username);

  const { data: created, error: authError } = await admin.auth.admin.createUser({
    email,
    password: input.password,
    email_confirm: true,
  });

  if (authError || !created.user) {
    throw new Error(authError?.message || 'Failed to create user account.');
  }

  const { error: profileError } = await admin.from('profiles').insert({
    id: created.user.id,
    username,
    role: input.role,
    trader_id: input.role === 'admin' ? null : input.traderId,
  });

  if (profileError) {
    await admin.auth.admin.deleteUser(created.user.id);
    throw new Error(profileError.message);
  }

  revalidatePath('/settings');
}

export async function updateUserProfileAction(
  userId: string,
  updates: { role: UserRole; traderId: string | null }
) {
  const current = await requireAdmin();
  if (current.id === userId && updates.role !== 'admin') {
    throw new Error('You cannot remove your own admin role.');
  }
  if (updates.role === 'user' && !updates.traderId) {
    throw new Error('Please assign a trader profile to a standard user.');
  }

  const admin = createAdminClient();
  const { error } = await admin
    .from('profiles')
    .update({
      role: updates.role,
      trader_id: updates.role === 'admin' ? null : updates.traderId,
    })
    .eq('id', userId);

  if (error) throw new Error(error.message);
  revalidatePath('/settings');
}

export async function resetUserPasswordAction(userId: string, newPassword: string) {
  await requireAdmin();
  if (!newPassword || newPassword.length < 6) {
    throw new Error('New password must be at least 6 characters.');
  }

  const admin = createAdminClient();
  const { error } = await admin.auth.admin.updateUserById(userId, {
    password: newPassword,
    email_confirm: true,
  });

  if (error) throw new Error(error.message);
  revalidatePath('/settings');
}

export async function deleteUserAction(userId: string) {
  const current = await requireAdmin();
  if (current.id === userId) {
    throw new Error('You cannot delete your own active account.');
  }

  const admin = createAdminClient();
  const { error } = await admin.auth.admin.deleteUser(userId);
  if (error) throw new Error(error.message);
  revalidatePath('/settings');
}

export async function changeOwnPasswordAction(
  currentPassword: string,
  newPassword: string
) {
  const profile = await requireAuth();

  if (!currentPassword || !newPassword) {
    throw new Error('Please fill in both password fields.');
  }
  if (newPassword.length < 6) {
    throw new Error('New password must be at least 6 characters.');
  }

  const supabase = await createClient();

  // Verify current password first
  const { error: verifyError } = await supabase.auth.signInWithPassword({
    email: usernameToEmail(profile.username),
    password: currentPassword,
  });

  if (verifyError) {
    throw new Error('Current password is incorrect.');
  }

  const { error: updateError } = await supabase.auth.updateUser({
    password: newPassword,
  });

  if (updateError) {
    throw new Error(updateError.message);
  }
}
