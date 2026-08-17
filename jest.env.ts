/**
 * Pre-framework setup — runs before Jest's test framework loads.
 *
 * The `@/lib/env` module validates env at import time, so we provide
 * placeholder values for unit tests that touch it indirectly. Integration
 * tests override these with real Supabase keys from `.env.local`.
 */

import { config as loadEnv } from 'dotenv';

// Load real keys for integration tests when available; harmless for unit tests.
loadEnv({ path: '.env.local' });

process.env.NEXT_PUBLIC_APP_URL ??= 'http://localhost:3000';
// `NEXT_PUBLIC_APP_ENV` is constrained to dev/staging/production by env.ts —
// pick development for the test process so the schema validation passes.
process.env.NEXT_PUBLIC_APP_ENV ??= 'development';
process.env.NEXT_PUBLIC_SUPABASE_URL ??= 'http://localhost:54321';
process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??= 'test-anon-key';
process.env.SUPABASE_SERVICE_ROLE_KEY ??= 'test-service-role-key';
process.env.STRIPE_SECRET_KEY ??= 'sk_test_placeholder';
process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY ??= 'pk_test_placeholder';
process.env.STRIPE_WEBHOOK_SECRET ??= 'whsec_test_placeholder';
process.env.STRIPE_PRICE_ID_BASIC ??= 'price_test_basic';
process.env.STRIPE_PRICE_ID_BUSINESS ??= 'price_test_business';
process.env.STRIPE_PRICE_ID_ENTERPRISE ??= 'price_test_enterprise';
process.env.OPENAI_API_KEY ??= 'sk-test';
process.env.ANTHROPIC_API_KEY ??= 'sk-ant-test';
process.env.RESEND_API_KEY ??= 're_test';
process.env.RESEND_FROM_EMAIL ??= 'test@amplecare.test';
process.env.GOOGLE_MAPS_API_KEY ??= 'test-maps-key';
