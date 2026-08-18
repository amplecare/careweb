/**
 * Layout for the public legal pages (/privacy, /terms).
 *
 * Both are linked from the auth footer and the landing footer, and both were
 * 404ing. They render light and text-first — a legal page has no reason to
 * inherit the marketing site's dark treatment.
 */

import Link from 'next/link';

export default function LegalLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-bone text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-5 py-4">
          <Link href="/" className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-md bg-teal-600 text-xs font-extrabold tracking-tight text-white">
              CM
            </span>
            <span className="text-lg font-semibold tracking-tight">CareMango</span>
          </Link>
          <Link href="/" className="text-xs font-medium text-slate-500 hover:text-slate-900">
            ← Home
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-5 py-12">{children}</main>

      <footer className="border-t border-slate-200 bg-white px-5 py-4 text-center text-xs text-slate-500">
        © {new Date().getFullYear()} CareMango Ltd ·{' '}
        <Link href="/privacy" className="hover:text-slate-900">
          Privacy
        </Link>
        {' · '}
        <Link href="/terms" className="hover:text-slate-900">
          Terms
        </Link>
      </footer>
    </div>
  );
}
