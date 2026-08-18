/**
 * Onboarding layout — auth gate + light frame.
 *
 * Mirrors the (auth) split-screen on the left for brand continuity but uses
 * the full width on the right since the wizard's forms are bigger than the
 * login/signup ones. Auth is enforced by `requireUser()`; users already
 * past onboarding are bounced to /dashboard.
 */

import { redirect } from 'next/navigation';
import Link from 'next/link';
import { requireUser } from '@/lib/auth/rbac';
import { createAdminClient } from '@/lib/supabase/admin';
import { SignOutButton } from '@/components/forms/sign-out-button';

export default async function OnboardingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const ctx = await requireUser();

  // If the org has already finished onboarding, don't let admins land here
  // again — bounce them to the dashboard.
  const admin = createAdminClient();
  const { data: org } = await admin
    .from('organisations')
    .select('onboarding_completed_at')
    .eq('id', ctx.organisationId)
    .single();
  if (org?.onboarding_completed_at) {
    redirect('/dashboard');
  }

  return (
    <div className="min-h-screen bg-bone text-slate-900 flex flex-col">

      {/* Slim top bar — wordmark left, signed-in identity right */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-5 sm:px-8 py-4">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-md bg-teal-600 text-white font-extrabold text-xs tracking-tight">
              CM
            </span>
            <span className="text-lg font-semibold text-slate-900 tracking-tight">
              CareMango
            </span>
          </Link>

          <div className="flex items-center gap-4 text-xs text-slate-500">
            <span className="hidden sm:inline">{ctx.email}</span>
            <SignOutButton />
          </div>
        </div>
      </header>

      <main className="flex-1 flex flex-col">
        <div className="mx-auto w-full max-w-3xl px-5 sm:px-8 py-10 sm:py-14 flex-1">
          {children}
        </div>
      </main>

      <footer className="border-t border-slate-200 bg-white px-5 py-4 text-center text-xs text-slate-500">
        © {new Date().getFullYear()} CareMango Ltd · Need help?{' '}
        <a href="mailto:support@caremango.ai" className="text-teal-700 hover:underline">
          support@caremango.ai
        </a>
      </footer>
    </div>
  );
}
