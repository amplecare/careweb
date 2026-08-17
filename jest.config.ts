/**
 * Jest config — uses Next.js's `next/jest` preset so we get the same SWC
 * transform Next uses for the app (no ts-jest, no separate Babel config).
 *
 * Two flavours of tests live under __tests__/:
 *   - Unit / component tests (default) — jsdom environment, no DB. Fast.
 *   - Integration tests (filename suffix `.integration.test.ts` OR opt-in
 *     via `RUN_DB_TESTS=1`) — run against the live Supabase project.
 *
 * Coverage threshold is 70% per the Phase 1 brief; raised over time.
 */

import type { Config } from 'jest';
import nextJest from 'next/jest.js';

const createJestConfig = nextJest({ dir: './' });

const config: Config = {
  testEnvironment: 'jsdom',
  setupFilesAfterEnv: ['<rootDir>/jest.setup.ts'],
  setupFiles: ['<rootDir>/jest.env.ts'],
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/$1',
  },
  testMatch: [
    '<rootDir>/__tests__/**/*.test.ts',
    '<rootDir>/__tests__/**/*.test.tsx',
  ],
  // Integration tests that touch the live DB are gated by RUN_DB_TESTS so
  // CI without secrets doesn't fail. Locally: `RUN_DB_TESTS=1 npm test`.
  testPathIgnorePatterns:
    process.env.RUN_DB_TESTS === '1'
      ? ['/node_modules/']
      : [
          '/node_modules/',
          '\\.integration\\.test\\.',
          '/__tests__/phase1/(auth|schema)\\.test\\.',
        ],
  collectCoverageFrom: [
    'lib/**/*.{ts,tsx}',
    'components/features/**/*.{ts,tsx}',
    '!**/*.d.ts',
    '!**/node_modules/**',
    '!lib/supabase/admin.ts',
  ],
  // 70% threshold per Phase 1 brief — raised over time as more code lands
  // under test. Only counts against files matched by collectCoverageFrom.
  coverageThreshold: {
    global: {
      statements: 70,
      branches: 70,
      functions: 70,
      lines: 70,
    },
  },
};

export default createJestConfig(config);
