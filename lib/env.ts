/**
 * Runtime environment validation.
 *
 * Every required environment variable is declared here and validated with Zod.
 * If any required value is missing or malformed, the import throws immediately
 * with a clear, multi-line message listing every problem at once — so we never
 * boot a half-configured server or ship a build that silently misses a key.
 *
 * Conventions:
 *  - `NEXT_PUBLIC_*` variables are inlined into the browser bundle. Safe to expose.
 *  - Anything else is server-only. Importing this module from a `'use client'`
 *    file will only expose `publicEnv`; server-only fields are stripped at build.
 *
 * Usage:
 *   import { env } from '@/lib/env';        // server-side, full access
 *   import { publicEnv } from '@/lib/env';  // safe in client components
 */

import { z } from 'zod';

// --- Schemas -----------------------------------------------------------------

const publicSchema = z.object({
  NEXT_PUBLIC_APP_URL: z.string().url(),
  NEXT_PUBLIC_APP_ENV: z.enum(['development', 'staging', 'production']),
  NEXT_PUBLIC_SUPABASE_URL: z.string().url(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1, 'Supabase anon key required'),
  NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY: z
    .string()
    .min(1, 'Stripe publishable key required')
    .optional(),
});

const serverSchema = z.object({
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1, 'Supabase service role key required'),
  STRIPE_SECRET_KEY: z.string().min(1).optional(),
  STRIPE_WEBHOOK_SECRET: z.string().min(1).optional(),
  STRIPE_PRICE_ID_BASIC: z.string().min(1).optional(),
  STRIPE_PRICE_ID_BUSINESS: z.string().min(1).optional(),
  STRIPE_PRICE_ID_ENTERPRISE: z.string().min(1).optional(),
  OPENAI_API_KEY: z.string().min(1).optional(),
  ANTHROPIC_API_KEY: z.string().min(1).optional(),
  RESEND_API_KEY: z.string().min(1).optional(),
  RESEND_FROM_EMAIL: z.string().email().optional(),
  GOOGLE_MAPS_API_KEY: z.string().min(1).optional(),
});

// --- Parse + report ----------------------------------------------------------

// `process.env` reads aren't tree-shaken if we use bracket access, so we
// destructure each var explicitly. Next.js inlines these at build time.
const rawPublic = {
  NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
  NEXT_PUBLIC_APP_ENV: process.env.NEXT_PUBLIC_APP_ENV,
  NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY: process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY,
};

const rawServer = {
  SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
  STRIPE_SECRET_KEY: process.env.STRIPE_SECRET_KEY,
  STRIPE_WEBHOOK_SECRET: process.env.STRIPE_WEBHOOK_SECRET,
  STRIPE_PRICE_ID_BASIC: process.env.STRIPE_PRICE_ID_BASIC,
  STRIPE_PRICE_ID_BUSINESS: process.env.STRIPE_PRICE_ID_BUSINESS,
  STRIPE_PRICE_ID_ENTERPRISE: process.env.STRIPE_PRICE_ID_ENTERPRISE,
  OPENAI_API_KEY: process.env.OPENAI_API_KEY,
  ANTHROPIC_API_KEY: process.env.ANTHROPIC_API_KEY,
  RESEND_API_KEY: process.env.RESEND_API_KEY,
  RESEND_FROM_EMAIL: process.env.RESEND_FROM_EMAIL,
  GOOGLE_MAPS_API_KEY: process.env.GOOGLE_MAPS_API_KEY,
};

const publicParsed = publicSchema.safeParse(rawPublic);

// Only validate server vars when actually running on the server. During the
// browser bundle pass, `typeof window !== 'undefined'` is true and server vars
// would always be undefined — we don't want to throw in that pass.
const isServer = typeof window === 'undefined';
const serverParsed = isServer
  ? serverSchema.safeParse(rawServer)
  : { success: true as const, data: {} as z.infer<typeof serverSchema> };

if (!publicParsed.success || !serverParsed.success) {
  const issues: string[] = [];
  if (!publicParsed.success) {
    for (const issue of publicParsed.error.issues) {
      issues.push(`  - ${issue.path.join('.')}: ${issue.message}`);
    }
  }
  if (!serverParsed.success) {
    for (const issue of serverParsed.error.issues) {
      issues.push(`  - ${issue.path.join('.')}: ${issue.message}`);
    }
  }

  throw new Error(
    [
      '',
      '❌ Invalid or missing environment variables for AmpleCare AI:',
      ...issues,
      '',
      '👉 Copy .env.example to .env.local and fill in real values.',
      '',
    ].join('\n'),
  );
}

// --- Exports -----------------------------------------------------------------

/** Browser-safe env vars (NEXT_PUBLIC_* only). Importable from client code. */
export const publicEnv = publicParsed.data;

/**
 * Full env including server secrets. Importing this from a client component
 * will leak nothing at runtime (it'll just be undefined in the browser bundle),
 * but treat it as server-only for clarity.
 */
export const env = {
  ...publicParsed.data,
  ...(serverParsed.success ? serverParsed.data : ({} as z.infer<typeof serverSchema>)),
};

export type PublicEnv = typeof publicEnv;
export type Env = typeof env;
