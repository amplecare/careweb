/**
 * /terms — placeholder ahead of the real terms of service.
 *
 * Same reasoning as `/privacy`: a fabricated contract is worse than a 404,
 * because someone might rely on it. Phase 10 covers the drafted documents.
 */

// The root layout's title template appends '· CareMango', so the brand must
// not be repeated here.
export const metadata = {
  title: 'Terms',
};

export default function TermsPage() {
  return (
    <article className="space-y-5">
      <div>
        <span className="inline-flex rounded-full bg-amber-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-amber-700 ring-1 ring-amber-200">
          Draft pending — not yet in force
        </span>
        <h1 className="mt-3 text-3xl font-bold tracking-tight">Terms of service</h1>
      </div>

      <p className="leading-relaxed text-slate-600">
        CareMango has not launched. Our terms of service, acceptable use
        policy and service-level commitments are being drafted for review
        before the platform opens to customers. This page is a placeholder, not
        a contract, and creates no obligations on either side.
      </p>

      <section className="space-y-2">
        <h2 className="text-sm font-bold uppercase tracking-widest text-slate-500">
          Using the platform today
        </h2>
        <p className="leading-relaxed text-slate-600">
          Access at this stage is for development and evaluation. Data entered
          now may be removed as the platform changes, so please don&apos;t treat
          it as a system of record for live care delivery.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-sm font-bold uppercase tracking-widest text-slate-500">
          Getting in touch
        </h2>
        <p className="leading-relaxed text-slate-600">
          For commercial terms ahead of launch, email{' '}
          <a
            href="mailto:hello@caremango.co.uk"
            className="font-semibold text-teal-700 hover:underline"
          >
            hello@caremango.co.uk
          </a>
          .
        </p>
      </section>
    </article>
  );
}
