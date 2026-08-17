/**
 * Login page.
 *
 * `redirect` is forwarded by middleware when an unauthenticated user tries to
 * reach a /dashboard route; the form re-includes it on submit so we can
 * bounce them back to where they were going.
 *
 * `reset` query param ("success") is set by the updatePassword action so we
 * can show a green confirmation banner above the form.
 */

import Link from 'next/link';
import { AuthCard } from '@/components/ui/auth-card';
import { LoginForm } from '@/components/forms/login-form';

export default function LoginPage({
  searchParams,
}: {
  searchParams: { redirect?: string; reset?: string };
}) {
  const notice =
    searchParams.reset === 'success'
      ? 'Password updated. Sign in with your new password to continue.'
      : null;

  return (
    <AuthCard
      title="Welcome back"
      subtitle="Sign in to get back to your dashboard."
      footer={
        <span>
          New to AmpleCare AI?{' '}
          <Link href="/signup" className="font-medium text-brand-600 hover:underline">
            Start your 14-day trial
          </Link>
        </span>
      }
    >
      <LoginForm redirect={searchParams.redirect} notice={notice} />
    </AuthCard>
  );
}
