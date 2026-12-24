'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import {
  Plus,
  KeyRound,
  Edit3,
  Trash2,
  X,
  Eye,
  EyeOff,
  Check,
  AlertCircle,
} from 'lucide-react';
import type { Trader } from '@/lib/db';
import type { UserProfile, UserRole } from '@/lib/auth';
import {
  createUserAction,
  updateUserProfileAction,
  resetUserPasswordAction,
  deleteUserAction,
  changeOwnPasswordAction,
} from '@/app/settings-actions';
import {
  createTraderAction,
  updateTraderAction,
  deleteTraderAction,
} from '@/app/actions';
import { AppNavbar } from './AppNavbar';

interface TraderWithCount extends Trader {
  challengeCount: number;
}

interface SettingsClientProps {
  profile: UserProfile;
  users: UserProfile[];
  traders: TraderWithCount[];
}

export function SettingsClient({ profile, users, traders }: SettingsClientProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const isAdmin = profile.role === 'admin';

  const traderMap = new Map(traders.map((t) => [t.id, t.name]));

  // Create / Edit User modal state
  const [userModalMode, setUserModalMode] = useState<'create' | 'edit' | null>(null);
  const [selectedUser, setSelectedUser] = useState<UserProfile | null>(null);
  const [uUsername, setUUsername] = useState('');
  const [uPassword, setUPassword] = useState('');
  const [uRole, setURole] = useState<UserRole>('user');
  const [uTraderId, setUTraderId] = useState<string>(traders[0]?.id || '');
  const [uError, setUError] = useState('');

  // Reset Password modal state
  const [resetTarget, setResetTarget] = useState<UserProfile | null>(null);
  const [resetPasswordVal, setResetPasswordVal] = useState('');
  const [resetError, setResetError] = useState('');

  // Trader Add / Rename state
  const [newTraderName, setNewTraderName] = useState('');
  const [editingTrader, setEditingTrader] = useState<TraderWithCount | null>(null);
  const [renameVal, setRenameVal] = useState('');
  const [traderError, setTraderError] = useState('');

  // Own Password Security state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showCurrentPw, setShowCurrentPw] = useState(false);
  const [showNewPw, setShowNewPw] = useState(false);
  const [pwMessage, setPwMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const openCreateUser = () => {
    setSelectedUser(null);
    setUUsername('');
    setUPassword('');
    setURole('user');
    setUTraderId(traders[0]?.id || '');
    setUError('');
    setUserModalMode('create');
  };

  const openEditUser = (u: UserProfile) => {
    setSelectedUser(u);
    setUUsername(u.username);
    setURole(u.role);
    setUTraderId(u.trader_id || traders[0]?.id || '');
    setUError('');
    setUserModalMode('edit');
  };

  const handleUserSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setUError('');
    try {
      if (userModalMode === 'create') {
        await createUserAction({
          username: uUsername,
          password: uPassword,
          role: uRole,
          traderId: uRole === 'admin' ? null : uTraderId,
        });
      } else if (userModalMode === 'edit' && selectedUser) {
        await updateUserProfileAction(selectedUser.id, {
          role: uRole,
          traderId: uRole === 'admin' ? null : uTraderId,
        });
      }
      setUserModalMode(null);
      startTransition(() => router.refresh());
    } catch (err) {
      setUError(err instanceof Error ? err.message : 'Operation failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetTarget) return;
    setBusy(true);
    setResetError('');
    try {
      await resetUserPasswordAction(resetTarget.id, resetPasswordVal);
      setResetTarget(null);
      setResetPasswordVal('');
    } catch (err) {
      setResetError(err instanceof Error ? err.message : 'Failed to reset password.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteUser = async (u: UserProfile) => {
    if (!confirm(`Delete user "${u.username}" permanently?`)) return;
    try {
      await deleteUserAction(u.id);
      startTransition(() => router.refresh());
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to delete user.');
    }
  };

  const handleAddTrader = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTraderName.trim()) return;
    setBusy(true);
    setTraderError('');
    try {
      await createTraderAction(newTraderName);
      setNewTraderName('');
      startTransition(() => router.refresh());
    } catch (err) {
      setTraderError(err instanceof Error ? err.message : 'Failed to add trader.');
    } finally {
      setBusy(false);
    }
  };

  const handleRenameTrader = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTrader || !renameVal.trim()) return;
    setBusy(true);
    setTraderError('');
    try {
      await updateTraderAction(editingTrader.id, renameVal);
      setEditingTrader(null);
      setRenameVal('');
      startTransition(() => router.refresh());
    } catch (err) {
      setTraderError(err instanceof Error ? err.message : 'Failed to rename trader.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteTrader = async (t: TraderWithCount) => {
    if (
      !confirm(
        `Delete trader "${t.name}" and all ${t.challengeCount} associated challenges?`
      )
    ) {
      return;
    }
    try {
      await deleteTraderAction(t.id);
      startTransition(() => router.refresh());
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to delete trader.');
    }
  };

  const handleChangeOwnPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setPwMessage(null);
    try {
      await changeOwnPasswordAction(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setPwMessage({ type: 'ok', text: 'Password updated successfully.' });
    } catch (err) {
      setPwMessage({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to update password.',
      });
    } finally {
      setBusy(false);
    }
  };

  const inputClass =
    'h-11 w-full rounded-[14px] border border-[var(--border-line)] bg-[var(--bg-inset)] px-3.5 text-[14px] text-[var(--ink-primary)] placeholder:text-[var(--ink-soft)] outline-none focus:border-[var(--border-strong)]';

  return (
    <div className="min-h-screen pb-24 lg:pb-12">
      <AppNavbar
        profile={profile}
        traders={traders}
        selectedTraderId="all"
        onSelectTrader={(id) => router.push(id === 'all' ? '/' : `/?trader=${id}`)}
        datePreset="all"
        onChangeDatePreset={() => {}}
        isNavigating={isPending}
      />

      <main className="mx-auto flex max-w-[1160px] flex-col gap-7 px-4 py-7 sm:px-6 lg:px-8 lg:py-8">
        <div>
          <h1 className="text-[28px] font-semibold leading-[1.1] tracking-[-0.035em] text-[var(--ink-primary)] sm:text-[32px]">
            Settings
          </h1>
          <p className="mt-1.5 text-[14px] text-[var(--ink-soft)]">
            {isAdmin
              ? 'Manage private desk access, trader profiles, and account security.'
              : 'Manage your account password.'}
          </p>
        </div>

        {/* Admin Section 1: Users & Access */}
        {isAdmin && (
          <section className="bento-card p-6 sm:p-7">
            <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <h2 className="text-[18px] font-semibold tracking-[-0.03em] text-[var(--ink-primary)]">
                  Users &amp; Access
                </h2>
                <p className="mt-1 text-[13px] text-[var(--ink-soft)]">
                  Manage private desk accounts. Standard users have read-only access scoped to
                  their assigned trader ID.
                </p>
              </div>

              <button
                type="button"
                onClick={openCreateUser}
                className="pill-primary inline-flex h-10 shrink-0 items-center gap-2 self-start px-5 text-[13px] font-medium cursor-pointer sm:self-auto"
              >
                <Plus className="h-4 w-4" />
                <span>Create User</span>
              </button>
            </div>

            <div className="overflow-hidden rounded-[18px] border border-[var(--border-line)]">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[600px] border-collapse text-left">
                  <thead>
                    <tr className="border-b border-[var(--border-line)] bg-[var(--bg-inset)] font-mono text-[10px] font-semibold uppercase tracking-[0.06em] text-[var(--ink-soft)]">
                      <th className="px-5 py-3.5">Username</th>
                      <th className="px-5 py-3.5">Role</th>
                      <th className="px-5 py-3.5">Assigned Trader</th>
                      <th className="px-5 py-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-line)] text-[14px]">
                    {users.map((u) => {
                      const isSelf = u.id === profile.id;
                      return (
                        <tr key={u.id} className="hover:bg-[var(--bg-inset)]/60">
                          <td className="px-5 py-4 font-medium text-[var(--ink-primary)]">
                            {u.username}
                            {isSelf && (
                              <span className="ml-2 text-[12px] font-normal text-[var(--ink-soft)]">
                                (you)
                              </span>
                            )}
                          </td>
                          <td className="px-5 py-4 text-[13px] text-[var(--ink-body)]">
                            <span className="inline-flex items-center gap-2">
                              <span
                                className="h-1.5 w-1.5 rounded-full"
                                style={{
                                  backgroundColor:
                                    u.role === 'admin'
                                      ? 'var(--pastel-mint)'
                                      : 'var(--pastel-sky)',
                                }}
                              />
                              {u.role === 'admin' ? 'Admin' : 'User · Read-only'}
                            </span>
                          </td>
                          <td className="px-5 py-4 text-[13px] text-[var(--ink-soft)]">
                            {u.role === 'admin'
                              ? 'All Traders'
                              : (u.trader_id && traderMap.get(u.trader_id)) || 'Unassigned'}
                          </td>
                          <td className="whitespace-nowrap px-5 py-4 text-right">
                            <div className="inline-flex items-center gap-3 text-[12px] font-medium text-[var(--ink-soft)]">
                              <button
                                type="button"
                                onClick={() => {
                                  setResetTarget(u);
                                  setResetPasswordVal('');
                                  setResetError('');
                                }}
                                className="inline-flex items-center gap-1 hover:text-[var(--ink-primary)] cursor-pointer"
                              >
                                <KeyRound className="h-3.5 w-3.5" />
                                <span>Reset Password</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => openEditUser(u)}
                                className="inline-flex items-center gap-1 hover:text-[var(--ink-primary)] cursor-pointer"
                              >
                                <Edit3 className="h-3.5 w-3.5" />
                                <span>Edit</span>
                              </button>
                              {!isSelf && (
                                <button
                                  type="button"
                                  onClick={() => handleDeleteUser(u)}
                                  className="inline-flex items-center gap-1 hover:text-[var(--loss-ink)] cursor-pointer"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                  <span>Delete</span>
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        )}

        {/* Admin Section 2: Trader Profiles */}
        {isAdmin && (
          <section className="bento-card p-6 sm:p-7">
            <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <h2 className="text-[18px] font-semibold tracking-[-0.03em] text-[var(--ink-primary)]">
                  Trader Profiles
                </h2>
                <p className="mt-1 text-[13px] text-[var(--ink-soft)]">
                  Add, rename, or remove prop firm trader identities.
                </p>
              </div>

              <form onSubmit={handleAddTrader} className="flex items-center gap-2.5">
                <input
                  type="text"
                  value={newTraderName}
                  onChange={(e) => setNewTraderName(e.target.value)}
                  placeholder="New trader name..."
                  className="h-10 w-52 rounded-[14px] border border-[var(--border-line)] bg-[var(--bg-inset)] px-3.5 text-[13px] text-[var(--ink-primary)] placeholder:text-[var(--ink-soft)] outline-none focus:border-[var(--border-strong)]"
                />
                <button
                  type="submit"
                  disabled={busy || !newTraderName.trim()}
                  className="pill-secondary inline-flex h-10 items-center gap-1.5 px-4 text-[13px] font-medium cursor-pointer disabled:opacity-50"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add Trader</span>
                </button>
              </form>
            </div>

            {traderError && (
              <div className="mb-4 rounded-[14px] border border-[#f27482]/30 bg-[#f27482]/10 px-4 py-3 text-[13px] text-[var(--loss-ink)]">
                {traderError}
              </div>
            )}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {traders.map((t) => {
                const isEditing = editingTrader?.id === t.id;
                return (
                  <div
                    key={t.id}
                    className="inset-tile flex items-center justify-between gap-3 px-4 py-3.5"
                  >
                    {isEditing ? (
                      <form onSubmit={handleRenameTrader} className="flex flex-1 items-center gap-2">
                        <input
                          type="text"
                          value={renameVal}
                          onChange={(e) => setRenameVal(e.target.value)}
                          autoFocus
                          className="h-9 flex-1 rounded-[10px] border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-[13px] text-[var(--ink-primary)] outline-none"
                        />
                        <button
                          type="submit"
                          disabled={busy}
                          className="pill-primary h-9 px-3.5 text-[12px] font-medium cursor-pointer"
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingTrader(null)}
                          className="pill-secondary h-9 px-3 text-[12px] cursor-pointer"
                        >
                          Cancel
                        </button>
                      </form>
                    ) : (
                      <>
                        <div className="min-w-0">
                          <p className="truncate text-[14px] font-medium text-[var(--ink-primary)]">
                            {t.name}
                          </p>
                          <p className="mt-0.5 font-mono text-[11px] tabular-nums text-[var(--ink-soft)]">
                            {t.challengeCount} account{t.challengeCount === 1 ? '' : 's'}
                          </p>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingTrader(t);
                              setRenameVal(t.name);
                            }}
                            title="Rename"
                            className="rounded-lg p-2 text-[var(--ink-soft)] hover:bg-[var(--bg-surface)] hover:text-[var(--ink-primary)] cursor-pointer"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteTrader(t)}
                            title="Delete"
                            className="rounded-lg p-2 text-[var(--ink-soft)] hover:bg-[var(--bg-surface)] hover:text-[var(--loss-ink)] cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Section 3: Security (All Authenticated Users) */}
        <section className="bento-card p-6 sm:p-7">
          <div className="mb-6">
            <h2 className="text-[18px] font-semibold tracking-[-0.03em] text-[var(--ink-primary)]">
              Security
            </h2>
            <p className="mt-1 text-[13px] text-[var(--ink-soft)]">
              Update the password for <span className="font-medium text-[var(--ink-body)]">{profile.username}</span>.
            </p>
          </div>

          {pwMessage && (
            <div
              className={`mb-5 flex items-center gap-2 rounded-[14px] border px-4 py-3 text-[13px] ${
                pwMessage.type === 'ok'
                  ? 'border-[#61c985]/30 bg-[#61c985]/10 text-[var(--pastel-mint)]'
                  : 'border-[#f27482]/30 bg-[#f27482]/10 text-[var(--loss-ink)]'
              }`}
            >
              {pwMessage.type === 'ok' ? (
                <Check className="h-4 w-4 shrink-0" />
              ) : (
                <AlertCircle className="h-4 w-4 shrink-0" />
              )}
              <span>{pwMessage.text}</span>
            </div>
          )}

          <form
            onSubmit={handleChangeOwnPassword}
            className="grid grid-cols-1 gap-4 sm:grid-cols-3 sm:items-end"
          >
            <div>
              <label className="mb-1.5 block text-[12px] font-medium text-[var(--ink-soft)]">
                Current Password
              </label>
              <div className="relative">
                <input
                  type={showCurrentPw ? 'text' : 'password'}
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Enter current password"
                  className={`${inputClass} pr-10`}
                />
                <button
                  type="button"
                  onClick={() => setShowCurrentPw((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--ink-soft)] cursor-pointer"
                >
                  {showCurrentPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-[12px] font-medium text-[var(--ink-soft)]">
                New Password
              </label>
              <div className="relative">
                <input
                  type={showNewPw ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  className={`${inputClass} pr-10`}
                />
                <button
                  type="button"
                  onClick={() => setShowNewPw((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--ink-soft)] cursor-pointer"
                >
                  {showNewPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={busy}
              className="pill-primary h-11 px-6 text-[13px] font-medium cursor-pointer disabled:opacity-50"
            >
              Update Password
            </button>
          </form>
        </section>
      </main>

      {/* Modal: Create / Edit User */}
      {userModalMode && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-md"
          onClick={() => setUserModalMode(null)}
        >
          <div
            className="bento-card w-full max-w-md overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[var(--border-line)] px-6 py-5">
              <h3 className="text-[18px] font-semibold tracking-[-0.03em] text-[var(--ink-primary)]">
                {userModalMode === 'create' ? 'Create User' : `Edit ${selectedUser?.username}`}
              </h3>
              <button
                type="button"
                onClick={() => setUserModalMode(null)}
                className="pill-secondary inline-flex h-9 w-9 items-center justify-center text-[var(--ink-soft)] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleUserSubmit} className="space-y-4 p-6">
              {uError && (
                <div className="rounded-[14px] border border-[#f27482]/30 bg-[#f27482]/10 px-4 py-3 text-[13px] text-[var(--loss-ink)]">
                  {uError}
                </div>
              )}

              {userModalMode === 'create' && (
                <>
                  <div>
                    <label className="mb-1.5 block text-[12px] font-medium text-[var(--ink-soft)]">
                      Username
                    </label>
                    <input
                      type="text"
                      required
                      value={uUsername}
                      onChange={(e) => setUUsername(e.target.value)}
                      placeholder="e.g. marcus"
                      className={inputClass}
                      autoFocus
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-[12px] font-medium text-[var(--ink-soft)]">
                      Password
                    </label>
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={uPassword}
                      onChange={(e) => setUPassword(e.target.value)}
                      placeholder="At least 6 characters"
                      className={inputClass}
                    />
                  </div>
                </>
              )}

              <div>
                <label className="mb-1.5 block text-[12px] font-medium text-[var(--ink-soft)]">
                  Role
                </label>
                <select
                  value={uRole}
                  onChange={(e) => setURole(e.target.value as UserRole)}
                  className={inputClass}
                >
                  <option value="user">User (Read-only)</option>
                  <option value="admin">Admin (Full access)</option>
                </select>
              </div>

              {uRole === 'user' && (
                <div>
                  <label className="mb-1.5 block text-[12px] font-medium text-[var(--ink-soft)]">
                    Assigned Trader
                  </label>
                  <select
                    value={uTraderId}
                    onChange={(e) => setUTraderId(e.target.value)}
                    required
                    className={inputClass}
                  >
                    {traders.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setUserModalMode(null)}
                  className="pill-secondary h-10 px-5 text-[13px] font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="pill-primary h-10 px-5 text-[13px] font-medium cursor-pointer disabled:opacity-50"
                >
                  {busy ? 'Saving...' : userModalMode === 'create' ? 'Create User' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Reset User Password */}
      {resetTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-md"
          onClick={() => setResetTarget(null)}
        >
          <div
            className="bento-card w-full max-w-md overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[var(--border-line)] px-6 py-5">
              <h3 className="text-[18px] font-semibold tracking-[-0.03em] text-[var(--ink-primary)]">
                Reset Password · {resetTarget.username}
              </h3>
              <button
                type="button"
                onClick={() => setResetTarget(null)}
                className="pill-secondary inline-flex h-9 w-9 items-center justify-center text-[var(--ink-soft)] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleResetPassword} className="space-y-4 p-6">
              {resetError && (
                <div className="rounded-[14px] border border-[#f27482]/30 bg-[#f27482]/10 px-4 py-3 text-[13px] text-[var(--loss-ink)]">
                  {resetError}
                </div>
              )}

              <div>
                <label className="mb-1.5 block text-[12px] font-medium text-[var(--ink-soft)]">
                  New Password
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={resetPasswordVal}
                  onChange={(e) => setResetPasswordVal(e.target.value)}
                  placeholder="At least 6 characters"
                  className={inputClass}
                  autoFocus
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setResetTarget(null)}
                  className="pill-secondary h-10 px-5 text-[13px] font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="pill-primary h-10 px-5 text-[13px] font-medium cursor-pointer disabled:opacity-50"
                >
                  {busy ? 'Resetting...' : 'Reset Password'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
