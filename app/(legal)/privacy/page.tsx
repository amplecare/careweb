/**
 * /privacy — placeholder ahead of the real policy.
 *
 * Deliberately NOT a fabricated privacy policy. Inventing GDPR commitments on
 * behalf of a real company would be worse than the 404 this replaces: an
 * agency could read it, believe it, and rely on it. Phase 10 covers the
 * drafted-and-reviewed documents.
 *
 * What it does give is the factually true part — the platform is pre-launch,
 * where data is stored, and who to ask.
 */

// The root layout's title template appends '· CareMango', so the brand must
// not be repeated here.
export const metadata = {
  title: 'Privacy',
};

export default function PrivacyPage() {
  return (
    <article className="space-y-5">
      <div>
        <span className="inline-flex rounded-full bg-amber-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-amber-700 ring-1 ring-amber-200">
          Draft pending — not yet in force
        </span>
        <h1 className="mt-3 text-3xl font-bold tracking-tight">Privacy</h1>
      </div>

      <p className="leading-relaxed text-slate-600">
        CareMango is in development and not yet open to the public. Our full
        privacy policy and Data Processing Agreement are being drafted for
        review before launch, so this page is not a legal document and nothing
        on it should be relied upon as one.
      </p>

      <section className="space-y-2">
        <h2 className="text-sm font-bold uppercase tracking-widest text-slate-500">
          What the platform is built to hold
        </h2>
        <p className="leading-relaxed text-slate-600">
          CareMango is care management software. By design it stores
          personal and special-category data on behalf of the care agency using
          it: service-user records, medical details, medication administration,
          visit logs, incidents, and staff HR records including DBS status.
          The agency is the data controller; CareMango is the processor.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-sm font-bold uppercase tracking-widest text-slate-500">
          Where data is stored
        </h2>
        <p className="leading-relaxed text-slate-600">
          Data is held in the European Economic Area. Every table is protected
          by row-level security scoped to a single organisation, so one
          agency&apos;s records are not reachable from another&apos;s session.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-sm font-bold uppercase tracking-widest text-slate-500">
          Questions before launch
        </h2>
        <p className="leading-relaxed text-slate-600">
          If you need our data-protection position in writing ahead of the
          published policy — for a procurement process or a DPIA — email{' '}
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
