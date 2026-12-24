'use client';

import { useActionState, useState } from 'react';
import { Eye, EyeOff, Loader2 } from 'lucide-react';
import { loginAction, type LoginActionState } from '@/app/auth-actions';

const initialState: LoginActionState = { error: null };

export function LoginForm() {
  const [state, formAction, isPending] = useActionState(loginAction, initialState);
  const [showPassword, setShowPassword] = useState(false);

  return (
    <form action={formAction} className="space-y-5">
      {state.error && (
        <div
          role="alert"
          className="rounded-[14px] border border-[#f27482]/30 bg-[#f27482]/10 px-4 py-3 text-[13px] font-medium text-[var(--loss-ink)]"
        >
          {state.error}
        </div>
      )}

      <div className="space-y-2">
        <label
          htmlFor="username"
          className="block text-[13px] font-medium text-[var(--ink-body)]"
        >
          Username
        </label>
        <input
          id="username"
          name="username"
          type="text"
          autoComplete="username"
          required
          autoFocus
          placeholder="Enter username"
          className="h-12 w-full rounded-[14px] border border-[var(--border-line)] bg-[var(--bg-inset)] px-4 text-[15px] text-[var(--ink-primary)] placeholder:text-[var(--ink-soft)] outline-none transition-[border-color] duration-150 focus:border-[var(--border-strong)]"
        />
      </div>

      <div className="space-y-2">
        <label
          htmlFor="password"
          className="block text-[13px] font-medium text-[var(--ink-body)]"
        >
          Password
        </label>
        <div className="relative">
          <input
            id="password"
            name="password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="current-password"
            required
            placeholder="Enter password"
            className="h-12 w-full rounded-[14px] border border-[var(--border-line)] bg-[var(--bg-inset)] pl-4 pr-12 text-[15px] text-[var(--ink-primary)] placeholder:text-[var(--ink-soft)] outline-none transition-[border-color] duration-150 focus:border-[var(--border-strong)]"
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-2 text-[var(--ink-soft)] transition-colors hover:text-[var(--ink-primary)] cursor-pointer"
          >
            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
      </div>

      <button
        type="submit"
        disabled={isPending}
        className="pill-primary mt-2 inline-flex h-12 w-full items-center justify-center gap-2 text-[15px] font-medium cursor-pointer disabled:opacity-60"
      >
        {isPending ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            <span>Signing in...</span>
          </>
        ) : (
          <span>Sign in</span>
        )}
      </button>
    </form>
  );
}
