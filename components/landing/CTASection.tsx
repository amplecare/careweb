'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';

export function CTASection() {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      (entries) => { const e = entries[0]; if (e?.isIntersecting) { setVisible(true); obs.disconnect(); } },
      { threshold: 0.3 },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  return (
    <section className="relative bg-bg py-24 sm:py-32 overflow-hidden" ref={ref}>
      {/* Backdrop */}
      <div className="pointer-events-none absolute inset-0" aria-hidden>
        <div className="absolute inset-0 grid-pattern opacity-40 gradient-fade-top gradient-fade-bottom" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-[600px] w-[600px] rounded-full bg-emerald-500/[0.08] blur-3xl" />
      </div>

      <div className={`reveal ${visible ? 'in' : ''} relative z-10 mx-auto max-w-3xl px-5 sm:px-8 text-center`}>

        <h2
          className="font-semibold tracking-[-0.035em] leading-[1.02]"
          style={{ fontSize: 'clamp(2.5rem, 6vw, 5rem)' }}
        >
          <span className="text-fg">Get your evenings</span>
          <br />
          <span className="text-gradient">back.</span>
        </h2>
        <p className="mt-7 text-base sm:text-lg text-fg-muted leading-relaxed max-w-xl mx-auto">
          Caremango is built for registered managers of domiciliary and supported
          living services. Set it up in an afternoon, and let it carry the admin
          from there.
        </p>

        <div className="mt-10 flex flex-col sm:flex-row gap-3 justify-center items-center">
          <Link
            href="/signup"
            className="group inline-flex items-center gap-2 rounded-full bg-fg text-bg px-6 py-3 text-sm font-semibold hover:bg-emerald-200 transition-colors shadow-[0_0_60px_-12px_rgba(255,255,255,0.5)]"
          >
            Start your 14-day trial
            <span className="text-bg/70 group-hover:translate-x-0.5 transition-transform">→</span>
          </Link>
          <Link
            href="#contact"
            className="inline-flex items-center gap-2 rounded-full bg-bg-elev border border-line text-fg px-6 py-3 text-sm font-medium hover:border-line-bright hover:bg-bg-hover transition-all"
          >
            Book a demo
          </Link>
        </div>

        <p className="mt-8 text-xs font-mono text-fg-dim">
          14-day trial · No credit card · Cancel anytime
        </p>
      </div>
    </section>
  );
}
