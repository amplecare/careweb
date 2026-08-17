/**
 * Supabase session-refresh helper for Next.js middleware.
 *
 * Server Components can't write cookies, so Supabase sessions would slowly
 * expire from the user's perspective unless something refreshes them on every
 * request. This helper does exactly that — it's called from the root
 * `middleware.ts` on every matched route.
 *
 * Returns the (possibly-mutated) NextResponse so the caller can continue the
 * request pipeline, plus the resolved user for downstream auth checks.
 */

import { createServerClient, type CookieOptions } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { publicEnv } from '@/lib/env';
import type { Database } from '@/types/database';

export async function updateSession(request: NextRequest) {
  // Start with a response that mirrors the incoming request — we'll mutate
  // cookies on it as Supabase refreshes the session.
  let response = NextResponse.next({
    request: { headers: request.headers },
  });

  const supabase = createServerClient<Database>(
    publicEnv.NEXT_PUBLIC_SUPABASE_URL,
    publicEnv.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        get(name: string) {
          return request.cookies.get(name)?.value;
        },
        set(name: string, value: string, options: CookieOptions) {
          // Mutate both the incoming request (so downstream handlers see it)
          // and the outgoing response (so the browser persists it).
          request.cookies.set({ name, value, ...options });
          response = NextResponse.next({ request: { headers: request.headers } });
          response.cookies.set({ name, value, ...options });
        },
        remove(name: string, options: CookieOptions) {
          request.cookies.set({ name, value: '', ...options });
          response = NextResponse.next({ request: { headers: request.headers } });
          response.cookies.set({ name, value: '', ...options });
        },
      },
    },
  );

  // Touching `getUser()` forces Supabase to refresh the access token if it's
  // expired and write a new cookie via the setter above.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return { response, user, supabase };
}
