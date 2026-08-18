import type { Metadata, Viewport } from 'next';
import { GeistSans } from 'geist/font/sans';
import { GeistMono } from 'geist/font/mono';
import '@/lib/env';
import './globals.css';

export const metadata: Metadata = {
  title: {
    default: 'Caremango — guided, optimised care management',
    template: '%s · Caremango',
  },
  description:
    'Care management built around the registered manager. Caremango guides you ' +
    'through CQC readiness, rotas and care records, and takes the admin off your ' +
    'desk so you can get back to care.',
  applicationName: 'Caremango',
  authors: [{ name: 'Caremango' }],
  creator: 'Caremango',
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_APP_URL ?? 'https://caremango.co.uk',
  ),
  openGraph: {
    type: 'website',
    siteName: 'Caremango',
    url: 'https://caremango.co.uk',
    locale: 'en_GB',
    title: 'Caremango — guided, optimised care management for the people who run it',
    description:
      'For registered managers of domiciliary and supported living services. ' +
      'Rotas, CQC evidence, eMAR and staff compliance in one place, with an ' +
      'assistant that guides you rather than one more thing to manage.',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Caremango — guided, optimised care management',
    description:
      'Care management built around the registered manager. Rotas, CQC ' +
      'readiness and care records, guided end to end.',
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
