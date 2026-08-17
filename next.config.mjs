/**
 * Next.js configuration for AmpleCare AI.
 *
 * App Router is enabled by default in Next 14. Image domains for Supabase
 * Storage are whitelisted so we can render uploads from the avatars / docs /
 * photos buckets without proxying through our origin.
 *
 * The bundle analyser is wrapped behind the ANALYZE env flag so it stays out
 * of the normal build path:
 *
 *   ANALYZE=true npm run build
 *
 * Will open an interactive treemap of every chunk after the build finishes.
 *
 * Env validation runs at module import time via `@/lib/env` (imported from
 * the root layout). A misconfigured deploy fails loudly on the first request
 * instead of silently 500ing somewhere deep in a feature.
 */

import bundleAnalyzer from '@next/bundle-analyzer';

const withBundleAnalyzer = bundleAnalyzer({
  enabled: process.env.ANALYZE === 'true',
  openAnalyzer: true,
});

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '*.supabase.co',
        pathname: '/storage/v1/object/**',
      },
    ],
  },
  experimental: {
    serverActions: {
      bodySizeLimit: '10mb',
    },
  },
};

export default withBundleAnalyzer(nextConfig);
