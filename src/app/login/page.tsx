import { ThemeToggle } from '@/components/ThemeToggle';
import { LoginForm } from '@/components/LoginForm';

export const dynamic = 'force-dynamic';

export default function LoginPage() {
  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center px-5 py-10">
      <div className="fixed right-5 top-5 z-20 sm:right-8 sm:top-8">
        <ThemeToggle />
      </div>

      <div className="bento-card w-full max-w-[420px] p-7 sm:p-10">
        <div className="mb-8 space-y-2">
          <h1 className="text-[28px] font-semibold leading-[1.15] tracking-[-0.035em] text-[var(--ink-primary)]">
            Hedge Terminal
          </h1>
          <p className="text-[15px] leading-[1.55] text-[var(--ink-soft)]">
            Sign in with your username and password.
          </p>
        </div>

        <LoginForm />
      </div>
    </main>
  );
}
