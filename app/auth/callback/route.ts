/**
 * Supabase auth callback.
 *
 * Handles three flows that all funnel through here:
 *   - Email confirmation after signup
 *   - Password recovery link
 *   - OAuth (when we add Google / Apple etc.)
 *
 * Supabase puts a `code` (PKCE) on the URL; we exchange it for a session
 * cookie and redirect to either the recovery page (if the magic link was a
 * password reset) or the dashboard.
 */

import { NextResponse, type NextRequest } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get('code');
  const next = searchParams.get('next') ?? '/dashboard';
  const type = searchParams.get('type'); // 'recovery' | 'signup' | 'email_change' | …

  if (code) {
    const supabase = createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) {
      return NextResponse.redirect(
        `${origin}/login?error=${encodeURIComponent(error.message)}`,
      );
    }
  }

  // Password recovery sends users to the reset form; everything else goes to
  // the requested destination (default: dashboard).
  const destination = type === 'recovery' ? '/reset-password' : next;
  return NextResponse.redirect(`${origin}${destination}`);
}
