import Link from 'next/link';
import { Bot, BrainCircuit, Sparkles, Workflow } from 'lucide-react';

const infrastructure = [
  'ai_jobs queue with status pipeline and audit logs',
  'Feature gate and cost guardrails by tier',
  'Human review queue before activation',
  'Immutable AI audit trails and failure handling',
  'Webhook output layer for enterprise integrations',
];

const aiFeatures = [
  'Care plan generator',
  'Voice-to-care note AI',
  'AI compliance monitor',
  'Smart scheduling AI',
  'AI anomaly detection',
  'AI reporting assistant',
  'AI risk assessment generator',
  'AI family update generator',
  'AI invoice anomaly detection',
  'AI carer wellbeing monitor',
];

export default function AILayerPage() {
  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 sm:py-10">
      <header className="space-y-2">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-fuchsia-700">
          Phase 8 foundation
        </p>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">AI layer</h1>
        <p className="max-w-2xl text-sm text-slate-600">
          AmpleCare AI becomes the intelligence layer behind care delivery, safety, and operations,
          with every AI action reviewed, auditable, and controlled by the agency.
        </p>
      </header>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-3 flex items-center gap-2">
            <BrainCircuit className="h-5 w-5 text-fuchsia-600" />
            <h2 className="text-lg font-semibold text-slate-900">AI infrastructure</h2>
          </div>
          <ul className="space-y-2 text-sm text-slate-700">
            {infrastructure.map((item) => (
              <li key={item} className="flex items-start gap-3">
                <span className="mt-1.5 h-2 w-2 rounded-full bg-fuchsia-500" aria-hidden />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-3 flex items-center gap-2">
            <Workflow className="h-5 w-5 text-violet-600" />
            <h2 className="text-lg font-semibold text-slate-900">AI workflow controls</h2>
          </div>
          <ul className="space-y-2 text-sm text-slate-700">
            <li className="flex items-start gap-3">
              <span className="mt-1.5 h-2 w-2 rounded-full bg-violet-500" aria-hidden />
              <span>Human review gates before activation or sending to families</span>
            </li>
            <li className="flex items-start gap-3">
              <span className="mt-1.5 h-2 w-2 rounded-full bg-violet-500" aria-hidden />
              <span>Deterministic explanations for AI-ranked scheduling decisions</span>
            </li>
            <li className="flex items-start gap-3">
              <span className="mt-1.5 h-2 w-2 rounded-full bg-violet-500" aria-hidden />
              <span>Cost guards, hold states, and audit logs for every AI job</span>
            </li>
          </ul>
        </section>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-3 flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-amber-600" />
          <h2 className="text-lg font-semibold text-slate-900">Major AI features</h2>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {aiFeatures.map((item) => (
            <div key={item} className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700">
              {item}
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-5">
        <div className="flex items-center gap-2">
          <Bot className="h-5 w-5 text-slate-600" />
          <h2 className="text-lg font-semibold text-slate-900">Operational promise</h2>
        </div>
        <p className="mt-3 text-sm text-slate-700">
          AI is there to reduce admin burden, improve safety, and surface issues earlier — never to
          replace staff judgment or skip critical human review.
        </p>
      </section>

      <div className="flex gap-3">
        <Link
          href="/dashboard"
          className="inline-flex items-center rounded-md bg-slate-900 px-3 py-2 text-sm font-medium text-white hover:bg-slate-800"
        >
          Back to dashboard
        </Link>
        <Link
          href="/dashboard/reports"
          className="inline-flex items-center rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
        >
          View reporting
        </Link>
      </div>
    </div>
  );
}
