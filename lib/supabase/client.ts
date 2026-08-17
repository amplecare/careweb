/**
 * Supabase browser client.
 *
 * Use this in `'use client'` components / hooks where the request originates
 * in the browser. It reads/writes the session cookie via the browser document,
 * so calls are made AS the signed-in user and obey RLS policies.
 *
 * Do NOT use this in Server Components, Route Handlers, or Server Actions —
 * use `lib/supabase/server.ts` instead so cookies are handled correctly.
 */

import { createBrowserClient } from '@supabase/ssr';
import type { SupabaseClient } from '@supabase/supabase-js';
import { publicEnv } from '@/lib/env';
import type { Database } from '@/types/database';

export function createClient(): SupabaseClient<Database> {
  return createBrowserClient<Database>(
    publicEnv.NEXT_PUBLIC_SUPABASE_URL,
    publicEnv.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  );
}
