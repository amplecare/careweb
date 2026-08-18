'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

/**
 * The headline alternates between two statements of what Caremango is.
 *
 * Each is split across two lines so both render at exactly the same height —
 * swapping text in the largest element on the page would otherwise shift
 * everything below it on every cycle, which reads as a glitch and hurts CLS.
 */
const HEADLINES = [
  { lead: 'Built around', accent: 'the registered manager.' },
  { lead: 'The care platform built', accent: 'for the future.' },
] as const;

/** Long enough to read twice without noticing the loop. */
const HEADLINE_MS = 4500;
const FADE_MS = 500;

function useRotatingHeadline() {
  const [index, setIndex] = useState(0);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    // Honour the OS setting: for anyone with vestibular sensitivity, text
    // that changes on its own is exactly the kind of motion to suppress. They
    // simply keep the first headline.
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;

    let fadeTimer: ReturnType<typeof setTimeout>;

    const cycle = setInterval(() => {
      setVisible(false);
      fadeTimer = setTimeout(() => {
        setIndex((i) => (i + 1) % HEADLINES.length);
        setVisible(true);
      }, FADE_MS);
    }, HEADLINE_MS);

    return () => {
      clearInterval(cycle);
      clearTimeout(fadeTimer);
    };
  }, []);

  return { headline: HEADLINES[index]!, visible };
}

export function Hero() {
  const { headline, visible } = useRotatingHeadline();

  return (
    <section className="relative overflow-hidden bg-bg pt-32 sm:pt-40 pb-12 sm:pb-20">
      {/* Background layers */}
      <div className="pointer-events-none absolute inset-0 hero-glow" aria-hidden />
      <div className="pointer-events-none absolute inset-0 grid-pattern opacity-50 gradient-fade-bottom" aria-hidden />

      <div className="relative z-10 mx-auto max-w-6xl px-5 sm:px-8">

        {/* Badge */}
        <div className="flex justify-center animate-rise" style={{ animationDelay: '0ms' }}>
          <Link
            href="#ai"
            className="group inline-flex items-center gap-2 rounded-full bg-bg-elev border border-line px-3 py-1 text-xs font-medium text-fg-muted hover:border-line-strong transition-colors"
          >
            <span className="flex h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse-dot" />
            <span className="text-fg">New</span>
            <span className="h-3 w-px bg-line" />
            <span>Inspection evidence pack, built as you work</span>
            <span className="text-fg-dim group-hover:translate-x-0.5 transition-transform">→</span>
          </Link>
        </div>

        {/* Massive headline */}
        <h1
          className="mt-8 text-center animate-rise font-semibold tracking-[-0.04em] leading-[0.98]"
          style={{ fontSize: 'clamp(2.75rem, 7.5vw, 6.5rem)', animationDelay: '100ms' }}
        >
          {/* aria-live is deliberately off: a headline that re-announces
              itself every few seconds would be miserable with a screen
              reader. The text is present and readable at all times. */}
          <span
            className="block transition-opacity ease-out"
            style={{ opacity: visible ? 1 : 0, transitionDuration: `${FADE_MS}ms` }}
          >
            <span className="text-fg">{headline.lead}</span>
            <br />
            <span className="text-gradient">{headline.accent}</span>
          </span>
        </h1>

        {/* Subtitle */}
        <p
          className="mt-7 text-center animate-rise text-base sm:text-lg lg:text-xl text-fg-muted max-w-2xl mx-auto leading-relaxed"
          style={{ animationDelay: '200ms' }}
        >
          Rotas, care records, eMAR, DBS renewals and CQC evidence, in one place.
          CareMango tells you what needs you today and takes the paperwork off
          your desk — so you can get back to care.
        </p>

        {/* CTAs */}
        <div
          className="mt-9 flex flex-col sm:flex-row gap-3 justify-center items-center animate-rise"
          style={{ animationDelay: '300ms' }}
        >
          <Link
            href="/signup"
            className="group inline-flex items-center gap-2 rounded-full bg-fg text-bg px-5 py-3 text-sm font-semibold hover:bg-emerald-200 transition-colors shadow-[0_0_40px_-12px_rgba(255,255,255,0.4)]"
          >
            Start your 14-day trial
            <span className="text-bg/70 group-hover:translate-x-0.5 transition-transform">→</span>
          </Link>
          <Link
            href="#features"
            className="inline-flex items-center gap-2 rounded-full bg-bg-elev border border-line text-fg px-5 py-3 text-sm font-medium hover:border-line-bright hover:bg-bg-hover transition-all"
          >
            See how it works
          </Link>
        </div>

        {/* Trust line */}
        <p
          className="mt-6 text-center animate-rise text-xs text-fg-dim font-mono"
          style={{ animationDelay: '400ms' }}
        >
          14 days free · No card needed · Your data stays yours
        </p>

        {/* Product mockup */}
        <div
          className="mt-16 sm:mt-20 animate-rise"
          style={{ animationDelay: '500ms' }}
        >
          <ProductMockup />
        </div>
      </div>

      {/* Bottom fade */}
      <div className="pointer-events-none absolute bottom-0 inset-x-0 h-32 bg-gradient-to-t from-bg to-transparent" />
    </section>
  );
}

function ProductMockup() {
  return (
    <div className="relative max-w-5xl mx-auto">
      {/* Outer glow */}
      <div className="absolute -inset-x-12 -inset-y-8 bg-gradient-to-b from-emerald-500/20 via-violet-500/10 to-transparent blur-3xl" />

      {/* Browser frame */}
      <div className="relative rounded-xl border border-line bg-bg-card overflow-hidden shadow-[0_30px_80px_-20px_rgba(0,0,0,0.7),0_0_0_1px_rgba(255,255,255,0.04)]">

        {/* Title bar */}
        <div className="flex items-center gap-2 border-b border-line bg-bg-elev px-4 py-2.5">
          <div className="flex gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-line-strong" />
            <span className="h-2.5 w-2.5 rounded-full bg-line-strong" />
            <span className="h-2.5 w-2.5 rounded-full bg-line-strong" />
          </div>
          <div className="ml-3 flex-1 max-w-sm mx-auto rounded-md bg-bg border border-line px-3 py-1 text-[11px] text-fg-dim font-mono text-center">
            app.caremango.ai/dashboard
          </div>
        </div>

        {/* App body */}
        <div className="flex h-[420px] sm:h-[480px]">

          {/* Sidebar */}
          <aside className="hidden sm:flex w-48 border-r border-line bg-bg p-4 flex-col">
            <div className="flex items-center gap-2 mb-6">
              <span className="flex h-8 w-8 items-center justify-center rounded-md bg-gradient-to-br from-emerald-400 to-emerald-600 text-bg font-extrabold text-[11px] tracking-tight">CM</span>
              <span className="text-base font-semibold text-fg">CareMango</span>
            </div>
            <nav className="space-y-1">
              {[
                { label: 'Dashboard', active: true },
                { label: 'Schedule', active: false },
                { label: 'Service Users', active: false },
                { label: 'Care Plans', active: false },
                { label: 'eMAR', active: false },
                { label: 'Staff', active: false },
                { label: 'Compliance', active: false },
                { label: 'Reports', active: false },
              ].map(({ label, active }) => (
                <div
                  key={label}
                  className={`flex items-center gap-2 px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors ${
                    active
                      ? 'bg-bg-card text-fg border border-line'
                      : 'text-fg-muted hover:text-fg'
                  }`}
                >
                  <span className={`h-1.5 w-1.5 rounded-full ${active ? 'bg-emerald-400' : 'bg-line-bright'}`} />
                  {label}
                </div>
              ))}
            </nav>
            <div className="mt-auto pt-4 border-t border-line">
              <div className="flex items-center gap-2 text-xs">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-violet-500/20 text-violet-400 text-[10px] font-bold">SM</span>
                <div className="flex-1 min-w-0">
                  <p className="text-fg font-medium truncate">Sarah M.</p>
                  <p className="text-fg-dim text-[10px] truncate">Manager</p>
                </div>
              </div>
            </div>
          </aside>

          {/* Main */}
          <main className="flex-1 p-5 sm:p-6 overflow-hidden">
            {/* Header */}
            <div className="flex items-start justify-between mb-5">
              <div>
                <p className="text-[11px] font-mono text-fg-dim uppercase tracking-wider">Tuesday, 12 May 2026</p>
                <h2 className="mt-0.5 text-lg sm:text-xl font-semibold text-fg tracking-tight">Today&apos;s Overview</h2>
              </div>
              <div className="flex items-center gap-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1 text-[10px] font-medium text-emerald-300">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse-dot" />
                Live
              </div>
            </div>

            {/* Stat cards */}
            <div className="grid grid-cols-3 gap-3 mb-5">
              {[
                { label: 'Visits today', val: '24', sub: '+12% vs yesterday', tone: 'emerald' },
                { label: 'Staff on duty', val: '12', sub: '2 on break', tone: 'fg' },
                { label: 'Alerts', val: '03', sub: 'Needs attention', tone: 'violet' },
              ].map(({ label, val, sub, tone }) => (
                <div key={label} className="rounded-lg border border-line bg-bg p-3">
                  <p className="text-[10px] text-fg-muted font-medium uppercase tracking-wider">{label}</p>
                  <p className={`numeral text-2xl sm:text-3xl font-semibold mt-1 ${
                    tone === 'emerald' ? 'text-emerald-400' :
                    tone === 'violet' ? 'text-violet-400' : 'text-fg'
                  }`}>{val}</p>
                  <p className="text-[10px] text-fg-dim mt-0.5">{sub}</p>
                </div>
              ))}
            </div>

            {/* Schedule */}
            <div className="rounded-lg border border-line bg-bg p-4">
              <div className="flex items-center justify-between mb-3">
                <p className="text-xs font-semibold text-fg">Upcoming visits</p>
                <p className="text-[10px] font-mono text-fg-dim">View all →</p>
              </div>
              <div className="space-y-2.5">
                {[
                  { time: '08:00', name: 'Margaret Thompson', type: 'Personal care', carer: 'Emma B.', status: 'confirmed' },
                  { time: '09:30', name: 'Robert Khan', type: 'Medication', carer: 'James L.', status: 'in-progress' },
                  { time: '11:00', name: 'Susan Hughes', type: 'Companionship', carer: 'Maria P.', status: 'scheduled' },
                ].map(({ time, name, type, carer, status }) => (
                  <div key={name} className="flex items-center gap-3 text-xs">
                    <span className="font-mono text-fg-muted w-10">{time}</span>
                    <span className={`h-1.5 w-1.5 rounded-full flex-shrink-0 ${
                      status === 'in-progress' ? 'bg-emerald-400 animate-pulse-dot' :
                      status === 'confirmed' ? 'bg-fg-muted' : 'bg-line-bright'
                    }`} />
                    <span className="font-medium text-fg flex-1 truncate">{name}</span>
                    <span className="text-fg-dim hidden sm:inline">{type}</span>
                    <span className="text-fg-muted hidden md:inline">{carer}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* AI banner */}
            <div className="mt-4 rounded-lg border border-emerald-500/20 bg-gradient-to-r from-emerald-500/5 to-transparent p-3 flex items-start gap-3">
              <span className="flex h-6 w-6 items-center justify-center rounded-md bg-gradient-to-br from-emerald-400 to-emerald-600 text-bg text-[10px] font-bold flex-shrink-0">AI</span>
              <div className="flex-1 min-w-0">
                <p className="text-xs text-fg">
                  <span className="font-medium">3 new insights generated.</span>
                  <span className="text-fg-muted"> Margaret&apos;s medication adherence dropped 18% this week — review suggested.</span>
                </p>
              </div>
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}
