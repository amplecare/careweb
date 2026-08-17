/**
 * Supabase admin client — uses the SERVICE ROLE key.
 *
 * ⚠️ SERVER-ONLY. NEVER IMPORT FROM CLIENT CODE.
 *
 * This client bypasses Row Level Security and has full access to every table.
 * Use it sparingly, only for:
 *   - Organisation provisioning (creating the org + first admin user)
 *   - Background workers (AI jobs, compliance scans, document expiry checks)
 *   - Admin scripts run from the CLI
 *   - Stripe webhook handlers that write subscription state
 *
 * For anything done on behalf of a signed-in user, prefer `lib/supabase/server.ts`
 * — it respects RLS and prevents accidental cross-tenant leaks.
 *
 * The `server-only` import below makes Next.js error at build time if any
 * client component ever tries to pull this file in.
 */

import 'server-only';
import { createClient } from '@supabase/supabase-js';
import { env } from '@/lib/env';
import type { Database } from '@/types/database';

export function createAdminClient() {
  return createClient<Database>(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: {
      // No sessions, no auto-refresh — this client is for one-shot privileged
      // operations on the server. We don't want it persisting anything.
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false,
    },
  });
}
