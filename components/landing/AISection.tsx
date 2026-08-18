'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';

const aiFeatures = [
  { label: 'Voice-to-care-note dictation', tier: 'Business' },
  { label: 'AI care plan generation', tier: 'Business' },
  { label: 'Proactive risk detection', tier: 'Business' },
  { label: 'Compliance gap analysis', tier: 'Business' },
  { label: 'AI-written family updates', tier: 'Business' },
  { label: 'Visit anomaly detection', tier: 'Business' },
  { label: 'Auto incident report drafting', tier: 'Business' },
  { label: 'Medication pattern analysis', tier: 'Business' },
  { label: 'Predictive staff scheduling', tier: 'Enterprise' },
  { label: 'Invoice anomaly detection', tier: 'Enterprise' },
  { label: 'AI call transcription', tier: 'Enterprise' },
  { label: 'CQC Outstanding predictor', tier: 'Enterprise' },
];

export function AISection() {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      (entries) => { const e = entries[0]; if (e?.isIntersecting) { setVisible(true); obs.disconnect(); } },
      { threshold: 0.1 },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  return (
    <section id="ai" className="relative overflow-hidden bg-bg py-24 sm:py-32 border-y border-line">
      {/* Glow backdrop */}
      <div className="pointer-events-none absolute inset-0" aria-hidden>
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-[800px] w-[800px] rounded-full bg-emerald-500/[0.04] blur-3xl" />
        <div className="absolute inset-0 dot-pattern opacity-40" />
      </div>

      <div className="relative z-10 mx-auto max-w-6xl px-5 sm:px-8">

        {/* Header */}
        <div ref={ref} className={`reveal ${visible ? 'in' : ''} text-center max-w-3xl mx-auto mb-16`}>
          <p className="text-xs font-mono uppercase tracking-widest text-emerald-400 mb-5">
            [ 03 · Your guide, not your replacement ]
          </p>
          <h2
            className="font-semibold tracking-[-0.035em] leading-[1.02]"
            style={{ fontSize: 'clamp(2.25rem, 5.5vw, 4.5rem)' }}
          >
            <span className="text-fg">It drafts. You decide.</span>
            <br />
            <span className="text-gradient">Always, without exception.</span>
          </h2>
          <p className="mt-6 text-base sm:text-lg text-fg-muted leading-relaxed">
            A care plan drafted from a hospital discharge letter. A week of visit
            notes summarised for a family. A quiet flag that someone's DBS lapses
            in 30 days. Nothing reaches a care record until you have read it and
            signed it off — that is not a setting, it is how it is built.
          </p>
        </div>

        {/* Feature list */}
        <div className={`reveal ${visible ? 'in' : ''} max-w-4xl mx-auto`} style={{ transitionDelay: '150ms' }}>
          <div className="rounded-2xl border border-line bg-bg-card overflow-hidden">
            {aiFeatures.map(({ label, tier }, i) => (
              <div
                key={label}
                className="group flex items-center gap-4 sm:gap-6 px-5 sm:px-7 py-4 border-b border-line last:border-b-0 hover:bg-bg-hover transition-colors"
              >
                <span className="numeral font-mono text-xs text-fg-dim w-8 flex-shrink-0">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <span className="flex-1 text-sm sm:text-base font-medium text-fg">
                  {label}
                </span>
                <span className={`text-[10px] font-mono uppercase tracking-wider px-2 py-1 rounded ${
                  tier === 'Enterprise'
                    ? 'bg-violet-500/10 text-violet-300 border border-violet-500/20'
                    : 'bg-emerald-500/10 text-emerald-300 border border-emerald-500/20'
                }`}>
                  {tier}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* CTA */}
        <div className={`reveal ${visible ? 'in' : ''} mt-12 text-center`} style={{ transitionDelay: '300ms' }}>
          <Link
            href="/signup"
            className="group inline-flex items-center gap-2 rounded-full bg-fg text-bg px-5 py-3 text-sm font-semibold hover:bg-emerald-200 transition-colors shadow-[0_0_50px_-12px_rgba(255,255,255,0.4)]"
          >
            See what it drafts for you
            <span className="text-bg/70 group-hover:translate-x-0.5 transition-transform">→</span>
          </Link>
        </div>
      </div>
    </section>
  );
}
