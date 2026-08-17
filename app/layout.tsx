import type { Metadata, Viewport } from 'next';
import { GeistSans } from 'geist/font/sans';
import { GeistMono } from 'geist/font/mono';
import '@/lib/env';
import './globals.css';

export const metadata: Metadata = {
  title: {
    default: 'AmpleCare AI',
    template: '%s · AmpleCare AI',
  },
  description:
    'The all-in-one care management platform for UK domiciliary and supported living agencies. Powered by AI. Controlled by you.',
  applicationName: 'AmpleCare AI',
  authors: [{ name: 'AmpleCare AI' }],
  creator: 'AmpleCare AI',
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000',
  ),
  openGraph: {
    type: 'website',
    siteName: 'AmpleCare AI',
    title: 'AmpleCare AI — Powered by AI. Controlled by You.',
    description:
      'The all-in-one care management platform for UK domiciliary and supported living agencies.',
  },
};

export const viewport: Viewport = {
  themeColor: [{ media: '(prefers-color-scheme: dark)', color: '#08090A' }],
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en-GB"
      suppressHydrationWarning
      className={`${GeistSans.variable} ${GeistMono.variable}`}
      style={
        {
          '--font-geist': 'var(--font-geist-sans)',
          '--font-geist-mono': 'var(--font-geist-mono)',
        } as React.CSSProperties
      }
    >
      <body className="font-sans bg-bg text-fg antialiased">{children}</body>
    </html>
  );
}
