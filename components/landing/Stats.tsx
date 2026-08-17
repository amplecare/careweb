'use client';

import { useEffect, useRef, useState } from 'react';

const stats = [
  { value: '500+', label: 'UK care agencies' },
  { value: '2M+',  label: 'Visits logged' },
  { value: '14hrs', label: 'Saved per week' },
  { value: '98%',  label: 'CQC pass rate' },
];

export function Stats() {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      (entries) => { const e = entries[0]; if (e?.isIntersecting) { setVisible(true); obs.disconnect(); } },
      { threshold: 0.2 },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  return (
    <section className="relative bg-bg py-20 sm:py-24 border-y border-line" ref={ref}>
      <div className="mx-auto max-w-6xl px-5 sm:px-8">

        <p className={`reveal ${visible ? 'in' : ''} text-center text-xs font-mono uppercase tracking-widest text-fg-dim mb-12`}>
          [ Trusted by care professionals across the UK ]
        </p>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-line">
          {stats.map(({ value, label }, i) => (
            <div
              key={label}
              className={`reveal ${visible ? 'in' : ''} bg-bg py-8 sm:py-10 px-4 text-center`}
              style={{ transitionDelay: `${i * 100}ms` }}
            >
              <p className="numeral text-4xl sm:text-5xl lg:text-6xl font-semibold text-gradient-subtle tracking-tight">
                {value}
              </p>
              <p className="mt-2 text-xs sm:text-sm font-medium text-fg-muted">
                {label}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
