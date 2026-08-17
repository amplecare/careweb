'use client';

/**
 * ProgressBar — visual indicator for the onboarding wizard's 5 steps.
 *
 * Layout:
 *   ── ●━━━━━○────────○────────○────────○──
 *      Org   Branch   Manager  Team     Ready
 *
 * The bar fills as the user advances. Completed steps are filled, the current
 * step is highlighted with a brighter ring, and upcoming steps are dimmed.
 * Mobile collapses to a compact "Step X of 5" label so the form has room.
 */

interface ProgressBarProps {
  currentStep: number;
  steps: string[];
}

export function ProgressBar({ currentStep, steps }: ProgressBarProps) {
  const total = steps.length;
  const pctFill = total <= 1 ? 100 : (currentStep / (total - 1)) * 100;

  return (
    <div className="space-y-3" aria-label="Onboarding progress">
      {/* Compact label — visible on mobile only */}
      <div className="flex items-center justify-between text-xs sm:hidden">
        <span className="font-semibold text-teal-700">
          Step {currentStep + 1} of {total}
        </span>
        <span className="text-slate-500">{steps[currentStep]}</span>
      </div>

      {/* Track + dots */}
      <div className="relative">
        {/* Background track */}
        <div className="absolute top-1/2 left-0 right-0 h-px bg-slate-200 -translate-y-1/2" />
        {/* Fill */}
        <div
          className="absolute top-1/2 left-0 h-px bg-teal-600 -translate-y-1/2 transition-all duration-500"
          style={{ width: `${pctFill}%` }}
        />

        {/* Step dots + labels */}
        <ol className="relative flex items-start justify-between">
          {steps.map((label, i) => {
            const isComplete = i < currentStep;
            const isCurrent = i === currentStep;

            return (
              <li
                key={label}
                className="flex flex-col items-center gap-2"
                aria-current={isCurrent ? 'step' : undefined}
              >
                <span
                  className={[
                    'flex h-7 w-7 items-center justify-center rounded-full border-2 text-[11px] font-semibold transition-all',
                    isComplete
                      ? 'bg-teal-600 border-teal-600 text-white'
                      : isCurrent
                        ? 'bg-white border-teal-600 text-teal-700 ring-4 ring-teal-100'
                        : 'bg-white border-slate-300 text-slate-400',
                  ].join(' ')}
                >
                  {isComplete ? '✓' : i + 1}
                </span>
                <span
                  className={[
                    'hidden sm:block text-[11px] font-medium text-center max-w-[5rem]',
                    isComplete || isCurrent ? 'text-slate-900' : 'text-slate-400',
                  ].join(' ')}
                >
                  {label}
                </span>
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}
