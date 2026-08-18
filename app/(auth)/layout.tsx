/**
 * Auth route group layout — split-screen with branding on the left, the form
 * on the right. On mobile, the branding panel collapses into a slim header
 * above the form so the auth experience never feels visually empty.
 *
 * The right column is `bg-bone` (warm off-white) because every form primitive
 * here renders `text-slate-900`. The left column keeps the dark Linear-style
 * palette from the landing page so the logged-out experience still feels like
 * one product — and carries `.scheme-dark` so the browser only renders native
 * controls dark on that half.
 *
 * Note: `bone` was referenced here long before it was added to the Tailwind
 * palette, so the class compiled to nothing and this "light" panel rendered
 * near-black — dark text on a dark ground. Keep the token and the usage in
 * sync; an undefined Tailwind colour fails silently rather than loudly.
 */

import Link from 'next/link';

const valueProps = [
  {
    title: 'One place for the whole service',
    body: 'Rotas, care records, eMAR and staff compliance, instead of four systems and a spreadsheet.',
  },
  {
    title: 'It drafts, you decide',
    body: 'Care plans and family updates come to you as drafts. Nothing reaches a record unsigned.',
  },
  {
    title: 'Ready for inspection day',
    body: 'Your evidence pack builds itself as you work, so the folder is never a weekend job.',
  },
];

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    // The shell is bone, not bg: on mobile the dark branding panel is hidden
    // entirely, so a dark shell would flash behind the light form on load.
    <div className="min-h-screen bg-bone text-slate-900 lg:grid lg:grid-cols-2">

      {/* ── Left: dark branding panel ───────────────────────────────────── */}
      <aside className="scheme-dark relative overflow-hidden hidden lg:flex flex-col justify-between p-12 xl:p-16 bg-bg text-fg">
        {/* Background flourishes */}
        <div className="pointer-events-none absolute inset-0" aria-hidden>
          <div className="absolute inset-0 grid-pattern opacity-40 gradient-fade-bottom" />
          <div className="absolute -top-32 -left-20 h-[420px] w-[420px] rounded-full bg-emerald-500/[0.10] blur-3xl" />
          <div className="absolute -bottom-32 -right-20 h-[380px] w-[380px] rounded-full bg-violet-500/[0.08] blur-3xl" />
        </div>

        {/* Top: wordmark */}
        <div className="relative z-10">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-md bg-gradient-to-br from-emerald-400 to-emerald-600 text-bg font-extrabold text-sm tracking-tight">
              CM
            </span>
            <span className="text-lg font-semibold tracking-tight">CareMango</span>
          </Link>
        </div>

        {/* Middle: tagline + value props */}
        <div className="relative z-10 max-w-md">
          <p className="text-xs font-mono uppercase tracking-widest text-emerald-400 mb-5">
            [ Manager · Guided · Optimised ]
          </p>
          <h2
            className="font-semibold tracking-[-0.03em] leading-[1.05]"
            style={{ fontSize: 'clamp(2rem, 3.4vw, 3.25rem)' }}
          >
            Built around
            <br />
            <span className="text-gradient">the registered manager.</span>
          </h2>

          <ul className="mt-10 space-y-5">
            {valueProps.map(({ title, body }, i) => (
              <li key={title} className="flex gap-4">
                <span className="numeral font-mono text-xs text-emerald-400 pt-1 w-6 flex-shrink-0">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <div>
                  <p className="text-sm font-semibold text-fg">{title}</p>
                  <p className="mt-0.5 text-sm text-fg-muted leading-relaxed">{body}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        {/* Bottom: trust line */}
        <div className="relative z-10 text-xs font-mono text-fg-dim">
          [ UK data residency · GDPR &amp; CQC ready ]
        </div>
      </aside>

      {/* ── Right: form panel ───────────────────────────────────────────── */}
      <main className="flex flex-col bg-bone text-slate-900 min-h-screen lg:min-h-0">

        {/* Mobile-only top brand bar (since the left panel is hidden) */}
        <div className="lg:hidden border-b border-slate-200 bg-white px-5 py-4 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-md bg-teal-600 text-white font-extrabold text-xs tracking-tight">
              CM
            </span>
            <span className="text-lg font-semibold text-slate-900 tracking-tight">
              CareMango
            </span>
          </Link>
          <Link href="/" className="text-xs font-medium text-slate-500 hover:text-slate-900">
            ← Home
          </Link>
        </div>

        {/* Centered form column */}
        <div className="flex-1 flex items-center justify-center px-5 sm:px-10 py-12 lg:py-16">
          <div className="w-full max-w-md">
            {children}
          </div>
        </div>

        {/* Footer line (mobile + desktop) */}
        <div className="border-t border-slate-200 bg-white px-5 py-4 text-center text-xs text-slate-500">
          © {new Date().getFullYear()} CareMango Ltd · {' '}
          <Link href="/privacy" className="hover:text-slate-900">Privacy</Link>{' · '}
          <Link href="/terms" className="hover:text-slate-900">Terms</Link>
        </div>
      </main>
    </div>
  );
}
