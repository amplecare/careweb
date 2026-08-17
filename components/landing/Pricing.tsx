'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';

const tiers = [
  {
    name: 'Basic',
    price: '£147.99',
    period: '/mo',
    desc: 'For smaller agencies starting their digital journey.',
    cta: 'Start free trial',
    href: '/signup',
    highlight: false,
    features: [
      'Up to 50 service users',
      'Scheduling & rostering',
      'Digital care plans',
      'GPS visit verification',
      'Basic reporting',
      'Homecareconnect listing',
      'Email support',
    ],
  },
  {
    name: 'Business',
    price: '£279.99',
    period: '/mo',
    desc: 'Everything above, plus the full AI suite, eMAR, and CQC tools.',
    cta: 'Start free trial',
    href: '/signup',
    highlight: true,
    features: [
      'Unlimited service users',
      'Everything in Basic',
      'eMAR & medication tracking',
      'HR, DBS & training matrix',
      'CQC compliance dashboard',
      '8 Business AI features',
      'Carer app (iOS & Android)',
      'Family portal',
      'Priority support',
    ],
  },
  {
    name: 'Enterprise',
    price: 'Custom',
    period: '',
    desc: 'For care groups, multi-branch operators, and bespoke needs.',
    cta: 'Contact sales',
    href: '#contact',
    highlight: false,
    features: [
      'Everything in Business',
      'All 12 AI features',
      'Multi-branch management',
      'Custom integrations (API)',
      'Dedicated account manager',
      'White-label option',
      'Custom SLA',
      'On-site onboarding',
    ],
  },
];

export function Pricing() {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      (entries) => { const e = entries[0]; if (e?.isIntersecting) { setVisible(true); obs.disconnect(); } },
      { threshold: 0.05 },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  return (
    <section id="pricing" className="relative bg-bg py-24 sm:py-32">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">

        {/* Header */}
        <div
          ref={ref}
          className={`reveal ${visible ? 'in' : ''} text-center max-w-3xl mx-auto mb-16`}
        >
          <p className="text-xs font-mono uppercase tracking-widest text-emerald-400 mb-5">
            [ 04 · Pricing ]
          </p>
          <h2
            className="font-semibold tracking-[-0.035em] leading-[1.02]"
            style={{ fontSize: 'clamp(2.25rem, 5vw, 4rem)' }}
          >
            <span className="text-fg">Simple pricing.</span>
            <br />
            <span className="text-fg-dim">No contracts.</span>
          </h2>
          <p className="mt-6 text-base sm:text-lg text-fg-muted">
            14-day free trial on every plan. No credit card required.
          </p>
        </div>

        {/* Tiers */}
        <div className="grid lg:grid-cols-3 gap-4 items-stretch">
          {tiers.map(({ name, price, period, desc, cta, href, highlight, features }, i) => (
            <div
              key={name}
              className={`reveal ${visible ? 'in' : ''} relative flex flex-col rounded-2xl border p-7 sm:p-8 ${
                highlight
                  ? 'border-emerald-500/30 bg-gradient-to-b from-emerald-500/[0.06] to-bg-card'
                  : 'border-line bg-bg-card'
              }`}
              style={{ transitionDelay: `${i * 100}ms` }}
            >
              {highlight && (
                <div className="absolute -top-px left-1/2 -translate-x-1/2 h-px w-32 bg-gradient-to-r from-transparent via-emerald-400 to-transparent" />
              )}

              <div className="flex items-center justify-between mb-2">
                <p className="text-sm font-semibold text-fg">{name}</p>
                {highlight && (
                  <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-1 rounded bg-emerald-500/10 text-emerald-300 border border-emerald-500/20">
                    Most popular
                  </span>
                )}
              </div>
              <p className="text-sm text-fg-muted leading-relaxed mb-6">{desc}</p>

              <div className="flex items-baseline gap-1 mb-7">
                <span className="numeral text-4xl sm:text-5xl font-semibold text-fg tracking-tight">
                  {price}
                </span>
                {period && (
                  <span className="text-sm text-fg-dim font-mono">{period}</span>
                )}
              </div>

              <Link
                href={href}
                className={`group inline-flex items-center justify-center gap-2 rounded-full py-2.5 text-sm font-semibold transition-colors mb-7 ${
                  highlight
                    ? 'bg-fg text-bg hover:bg-emerald-200 shadow-[0_0_40px_-12px_rgba(255,255,255,0.4)]'
                    : 'bg-bg-elev border border-line text-fg hover:border-line-bright hover:bg-bg-hover'
                }`}
              >
                {cta}
                <span className={`${highlight ? 'text-bg/70' : 'text-fg-dim'} group-hover:translate-x-0.5 transition-transform`}>→</span>
              </Link>

              <div className="divider mb-6" />

              <ul className="flex-1 space-y-3">
                {features.map((f) => (
                  <li key={f} className="flex items-start gap-2.5 text-sm">
                    <span className="flex h-4 w-4 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-400 text-[10px] font-bold flex-shrink-0 mt-0.5">✓</span>
                    <span className="text-fg-muted">{f}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <p className="mt-10 text-center text-xs font-mono text-fg-dim">
          All prices ex. VAT · Billed monthly · Cancel anytime
        </p>
      </div>
    </section>
  );
}
