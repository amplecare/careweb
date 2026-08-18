'use client';

import { useEffect, useRef, useState } from 'react';

/**
 * ⚠️ PLACEHOLDER CONTENT — MUST NOT SHIP ON caremango.co.uk
 *
 * These people, agencies and outcomes are invented. Publishing invented
 * reviews attributed to named individuals is a banned practice under the
 * Digital Markets, Competition and Consumers Act 2024, and for a CQC-facing
 * product a fabricated "rated us Outstanding" claim is worse still.
 *
 * Replace with real, permissioned quotes before launch, or remove the section.
 * The brand name has been updated only so nothing on the site still reads
 * "AmpleCare AI"; the copy itself has deliberately not been polished.
 */
const testimonials = [
  {
    quote: 'Caremango completely transformed how we run our agency. The AI care plan feature alone saves my coordinators 3 hours a day. CQC rated us Outstanding last inspection.',
    name: 'Sarah Mitchell',
    role: 'Registered Manager',
    agency: 'Sunrise Homecare',
    location: 'Manchester',
    initials: 'SM',
  },
  {
    quote: 'We replaced four separate systems with Caremango. The cost savings are significant and the team actually enjoys using it. Best investment we made this year.',
    name: 'David Okonkwo',
    role: 'Director',
    agency: 'Golden Care Services',
    location: 'Birmingham',
    initials: 'DO',
  },
  {
    quote: 'The family portal is a game-changer. Families finally get real-time updates and the AI summaries mean we spend less time writing and more time actually caring.',
    name: 'Patricia Hughes',
    role: 'Care Manager',
    agency: 'Caring Hands',
    location: 'Bristol',
    initials: 'PH',
  },
];

export function Testimonials() {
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
    <section id="reviews" className="relative bg-bg py-24 sm:py-32 border-y border-line">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">

        {/* Header */}
        <div
          ref={ref}
          className={`reveal ${visible ? 'in' : ''} max-w-3xl mb-16`}
        >
          <p className="text-xs font-mono uppercase tracking-widest text-emerald-400 mb-5">
            [ 05 · Customers ]
          </p>
          <h2
            className="font-semibold tracking-[-0.035em] leading-[1.02]"
            style={{ fontSize: 'clamp(2.25rem, 5vw, 4rem)' }}
          >
            <span className="text-fg">From the people</span>
            <br />
            <span className="text-fg-dim">already using it.</span>
          </h2>
        </div>

        {/* Cards */}
        <div className="grid md:grid-cols-3 gap-4">
          {testimonials.map(({ quote, name, role, agency, location, initials }, i) => (
            <figure
              key={name}
              className={`reveal ${visible ? 'in' : ''} relative rounded-2xl border border-line bg-bg-card p-7 flex flex-col`}
              style={{ transitionDelay: `${i * 120}ms` }}
            >
              {/* Stars */}
              <div className="flex gap-0.5 mb-5">
                {[...Array(5)].map((_, j) => (
                  <span key={j} className="text-emerald-400 text-sm">★</span>
                ))}
              </div>

              <blockquote className="flex-1 text-[15px] text-fg leading-relaxed mb-6">
                {quote}
              </blockquote>

              <figcaption className="flex items-center gap-3 pt-5 border-t border-line">
                <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-bg-elev border border-line text-fg text-xs font-semibold">
                  {initials}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-fg truncate">{name}</p>
                  <p className="text-xs text-fg-muted truncate">{role} · {agency}</p>
                  <p className="text-[10px] font-mono text-fg-dim mt-0.5">{location}</p>
                </div>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}
