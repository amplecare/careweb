'use client';

import { useEffect, useRef, useState, MouseEvent } from 'react';

const features = [
  {
    n: '01',
    title: 'Smart Scheduling',
    desc: 'AI builds rosters in seconds. Factors in travel time, staff skills, continuity of care.',
    span: 'lg:col-span-2',
    accent: 'emerald',
  },
  {
    n: '02',
    title: 'Digital Care Plans',
    desc: 'Person-centred plans drafted in minutes. Your team reviews and signs off before they go live.',
    span: '',
    accent: 'violet',
  },
  {
    n: '03',
    title: 'eMAR',
    desc: 'Electronic medication records. Real-time alerts. PRN tracking. Controlled drug logs.',
    span: '',
    accent: 'emerald',
  },
  {
    n: '04',
    title: 'Staff & HR',
    desc: 'DBS, training matrix, supervisions, appraisals — with automatic expiry alerts.',
    span: '',
    accent: 'violet',
  },
  {
    n: '05',
    title: 'CQC Compliance',
    desc: 'Live dashboard scoring against all 5 CQC key questions. Inspection-ready evidence packs.',
    span: 'lg:col-span-2',
    accent: 'emerald',
  },
  {
    n: '06',
    title: 'Carer Mobile App',
    desc: 'iOS &amp; Android. Offline-capable. One-tap visit logging. Voice-to-care-note.',
    span: 'lg:col-span-2',
    accent: 'emerald',
  },
  {
    n: '07',
    title: 'GPS Verification',
    desc: 'Real-time check-in/out. Know which visits are late or missed instantly.',
    span: '',
    accent: 'violet',
  },
  {
    n: '08',
    title: 'Family Portal',
    desc: 'Real-time updates &amp; AI-written summaries. Two-way messaging built in.',
    span: '',
    accent: 'emerald',
  },
];

export function Features() {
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

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--x', `${e.clientX - rect.left}px`);
    e.currentTarget.style.setProperty('--y', `${e.clientY - rect.top}px`);
  };

  return (
    <section id="features" className="relative bg-bg py-24 sm:py-32">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">

        {/* Header */}
        <div ref={ref} className={`reveal ${visible ? 'in' : ''} max-w-3xl mb-16`}>
          <p className="text-xs font-mono uppercase tracking-widest text-emerald-400 mb-5">
            [ 02 · The platform ]
          </p>
          <h2
            className="font-semibold tracking-[-0.03em] leading-[1.02]"
            style={{ fontSize: 'clamp(2.25rem, 5vw, 4rem)' }}
          >
            <span className="text-fg">Everything the service</span>
            <br />
            <span className="text-fg-dim">needs, in one place.</span>
          </h2>
          <p className="mt-6 text-base sm:text-lg text-fg-muted max-w-xl leading-relaxed">
            No more rota on a whiteboard, MAR charts in a folder, training dates in a
            spreadsheet and evidence scattered across three drives. Caremango keeps
            them together and tells you what needs you first.
          </p>
        </div>

        {/* Bento grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 sm:gap-4">
          {features.map(({ n, title, desc, span, accent }, i) => (
            <div
              key={n}
              onMouseMove={handleMouseMove}
              className={`card-glow reveal ${visible ? 'in' : ''} relative rounded-2xl border border-line bg-bg-card p-6 sm:p-7 ${span}`}
              style={{ transitionDelay: `${Math.min(i * 50, 400)}ms` }}
            >
              <div className="relative flex items-start justify-between mb-8">
                <span className={`numeral text-sm font-mono ${accent === 'emerald' ? 'text-emerald-400' : 'text-violet-400'}`}>
                  {n}
                </span>
                <span className="h-1.5 w-1.5 rounded-full bg-line-bright" />
              </div>
              <h3 className="relative text-lg sm:text-xl font-semibold text-fg tracking-tight mb-1.5">
                {title}
              </h3>
              <p className="relative text-sm text-fg-muted leading-relaxed" dangerouslySetInnerHTML={{ __html: desc }} />
            </div>
          ))}
        </div>

        {/* Footer link */}
        <div className={`reveal ${visible ? 'in' : ''} mt-10 text-center`} style={{ transitionDelay: '200ms' }}>
          <p className="text-sm text-fg-muted">
            And much more.{' '}
            <a href="#pricing" className="text-fg hover:text-emerald-400 underline underline-offset-4 decoration-line-bright hover:decoration-emerald-400 transition-colors">
              See full feature list
            </a>
          </p>
        </div>
      </div>
    </section>
  );
}
