/**
 * Supabase server client (App Router).
 *
 * Use this in Server Components, Server Actions, and Route Handlers. It reads
 * and writes the session cookie via Next's `cookies()` helper so the session
 * stays in sync across the server and the browser.
 *
 * `cookies()` is read-only inside Server Components — the `set()` and
 * `remove()` paths swallow errors in that context, which is correct: cookie
 * mutations only happen during Server Actions, Route Handlers, or the
 * middleware (see `lib/supabase/middleware.ts`).
 */

import { createServerClient, type CookieOptions } from '@supabase/ssr';
import { cookies } from 'next/headers';
import type { SupabaseClient } from '@supabase/supabase-js';
import { publicEnv } from '@/lib/env';
import type { Database } from '@/types/database';

export function createClient(): SupabaseClient<Database> {
  const cookieStore = cookies();

  return createServerClient<Database>(
    publicEnv.NEXT_PUBLIC_SUPABASE_URL,
    publicEnv.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        get(name: string) {
          return cookieStore.get(name)?.value;
        },
        set(name: string, value: string, options: CookieOptions) {
          try {
            cookieStore.set({ name, value, ...options });
          } catch {
            // `set` called from a Server Component — ignored. The cookie will be
            // refreshed on the next request that hits the middleware.
          }
        },
        remove(name: string, options: CookieOptions) {
          try {
            cookieStore.set({ name, value: '', ...options });
          } catch {
            // Same reason as above.
          }
        },
      },
    },
  );
}
