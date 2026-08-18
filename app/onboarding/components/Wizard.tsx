'use client';

/**
 * Onboarding Wizard — client-side state machine for the 5-step flow.
 *
 * Responsibilities:
 *   - Track which step is active.
 *   - Persist the active step to localStorage so a refresh resumes in place.
 *   - Hand each step a `next()` callback that runs the step's server action,
 *     surfaces field errors, and only advances on `ok: true`.
 *   - Allow back navigation (no server call — local state only).
 *   - Allow skip-to-dashboard after step 2 (FirstBranch). Skip just calls
 *     `completeOnboarding()` so the user lands on /dashboard properly.
 *
 * Each step component is responsible for collecting its own form data and
 * calling `onNext(formData)` when the user submits.
 */

import { useEffect, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { ProgressBar } from './ProgressBar';
import { OrganisationDetails } from '../steps/OrganisationDetails';
import { FirstBranch } from '../steps/FirstBranch';
import { RegisteredManager } from '../steps/RegisteredManager';
import { InviteTeam } from '../steps/InviteTeam';
import { Ready } from '../steps/Ready';
import {
  saveOrganisationDetails,
  saveFirstBranch,
  saveRegisteredManager,
  inviteTeamMembers,
  completeOnboarding,
} from '@/app/actions/onboarding';
import type { TeamInviteInput } from '@/lib/validations/onboarding';
import type { AuthActionResult } from '@/types/auth';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface OnboardingState {
  organisation: {
    id: string;
    name: string;
    orgType: 'domiciliary' | 'supported_living' | 'both';
    cqcLocationId: string;
    phone: string;
    email: string;
    address: string;
    logoUrl: string | null;
  };
  branch: {
    id: string | null;
    name: string;
    address: string;
    phone: string;
  };
  registeredManager: {
    iAmRegisteredManager: boolean;
    isLinked: boolean;
  };
  currentUser: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
  };
  team: Array<{
    id: string;
    email: string;
    role: 'admin' | 'manager' | 'coordinator' | 'carer' | 'family';
    name: string;
  }>;
}

export const STEPS = [
  { key: 'organisation', label: 'Organisation' },
  { key: 'branch',       label: 'Branch' },
  { key: 'manager',      label: 'Manager' },
  { key: 'team',         label: 'Team' },
  { key: 'ready',        label: 'Ready' },
] as const;

const LS_KEY = 'caremango:onboarding-step';

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

interface WizardProps {
  initialState: OnboardingState;
  initialStep: number;
}

export function Wizard({ initialState, initialStep }: WizardProps) {
  const router = useRouter();
  const [state, setState] = useState<OnboardingState>(initialState);
  const [step, setStep] = useState<number>(initialStep);
  const [pending, startTransition] = useTransition();
  const [globalError, setGlobalError] = useState<string | null>(null);

  // ── Resume on refresh: prefer localStorage if it's a valid step index. ─
  useEffect(() => {
    try {
      const raw = localStorage.getItem(LS_KEY);
      if (raw == null) return;
      const n = Number.parseInt(raw, 10);
      if (Number.isFinite(n) && n >= 0 && n < STEPS.length) {
        setStep(n);
      }
    } catch {
      // localStorage disabled — fall back to the server-derived initialStep.
    }
  }, []);

  // Persist on each step change so a refresh comes back to the same place.
  useEffect(() => {
    try {
      localStorage.setItem(LS_KEY, String(step));
    } catch {
      /* ignore */
    }
  }, [step]);

  // ── Step transition with smooth fade. ───────────────────────────────────
  const [transitioning, setTransitioning] = useState(false);
  const goTo = (next: number) => {
    if (next === step) return;
    setTransitioning(true);
    setGlobalError(null);
    setTimeout(() => {
      setStep(Math.max(0, Math.min(STEPS.length - 1, next)));
      setTransitioning(false);
    }, 160);
  };

  function handleStepResult<T>(
    res: AuthActionResult<T> | undefined,
    onSuccess: () => void,
  ) {
    if (!res) return;
    if (res.ok) {
      onSuccess();
    } else {
      setGlobalError(res.error);
    }
  }

  // ── Step submit handlers ────────────────────────────────────────────────
  // Each handler returns a Promise<{ ok, fieldErrors? }> so the step can
  // show inline messages while the wizard handles top-level errors and
  // navigation.

  async function submitOrganisation(formData: FormData): Promise<AuthActionResult> {
    const res = await saveOrganisationDetails(formData);
    if (res.ok) {
      // Optimistically update local state so step 5's summary is accurate.
      setState((s) => ({
        ...s,
        organisation: {
          ...s.organisation,
          name: String(formData.get('name') ?? s.organisation.name),
          orgType: (formData.get('orgType') as OnboardingState['organisation']['orgType']) ?? s.organisation.orgType,
          cqcLocationId: String(formData.get('cqcLocationId') ?? ''),
          phone: String(formData.get('phone') ?? s.organisation.phone),
          address: String(formData.get('address') ?? s.organisation.address),
          logoUrl: (formData.get('logoUrl') as string | null) || s.organisation.logoUrl,
        },
      }));
      handleStepResult(res, () => goTo(1));
    } else {
      handleStepResult(res, () => {});
    }
    return res;
  }

  async function submitBranch(formData: FormData): Promise<AuthActionResult> {
    const res = await saveFirstBranch(formData);
    if (res.ok) {
      setState((s) => ({
        ...s,
        branch: {
          ...s.branch,
          name: String(formData.get('name') ?? s.branch.name),
          address: String(formData.get('address') ?? s.branch.address),
          phone: String(formData.get('phone') ?? s.branch.phone),
        },
      }));
      handleStepResult(res, () => goTo(2));
    } else {
      handleStepResult(res, () => {});
    }
    return res;
  }

  async function submitManager(formData: FormData): Promise<AuthActionResult> {
    const res = await saveRegisteredManager(formData);
    if (res.ok) {
      setState((s) => ({
        ...s,
        registeredManager: {
          iAmRegisteredManager: formData.get('iAmRegisteredManager') === 'true',
          isLinked: true,
        },
      }));
      handleStepResult(res, () => goTo(3));
    } else {
      handleStepResult(res, () => {});
    }
    return res;
  }

  async function submitTeam(
    members: TeamInviteInput[],
  ): Promise<AuthActionResult<{ outcomes: Array<{ email: string; status: string }> }>> {
    const res = await inviteTeamMembers(members);
    if (res.ok) {
      const outcomes = res.data?.outcomes ?? [];
      const invited = outcomes
        .filter((o) => o.status === 'invited')
        .map((o) => o.email);
      const newMembers = members
        .filter((m) => invited.includes(m.email))
        .map((m) => ({
          id: `pending:${m.email}`,
          email: m.email,
          role: m.role,
          name: m.email,
        }));
      setState((s) => ({ ...s, team: [...s.team, ...newMembers] }));
      handleStepResult(res, () => goTo(4));
    } else {
      handleStepResult(res, () => {});
    }
    return res;
  }

  function skipTeamStep() {
    goTo(4);
  }

  function finish() {
    startTransition(async () => {
      try {
        localStorage.removeItem(LS_KEY);
      } catch {
        /* ignore */
      }
      await completeOnboarding();
      // `completeOnboarding()` redirects to /dashboard. If we somehow get
      // here without a redirect, do it on the client.
      router.push('/dashboard');
    });
  }

  // "Skip to dashboard" is allowed after step 2 (FirstBranch). It marks
  // onboarding complete and bounces the user — same as the Finish button.
  const canSkipToDashboard = step >= 2;

  return (
    <div className="space-y-10">
      {/* Header */}
      <div className="space-y-3">
        <p className="text-xs font-semibold uppercase tracking-widest text-teal-700">
          Welcome to Caremango
        </p>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
          {step === STEPS.length - 1
            ? "You're all set. Let's go."
            : 'A few quick details to get your agency live.'}
        </h1>
        <p className="text-sm text-slate-600 max-w-xl">
          {step === STEPS.length - 1
            ? 'Review what you’ve set up and jump into the dashboard.'
            : 'Each step saves as you go — you can pause and come back any time.'}
        </p>
      </div>

      {/* Progress bar */}
      <ProgressBar currentStep={step} steps={STEPS.map((s) => s.label)} />

      {/* Skip / sign-out row */}
      <div className="flex items-center justify-between text-xs">
        <button
          type="button"
          onClick={() => step > 0 && goTo(step - 1)}
          disabled={step === 0 || pending}
          className="font-medium text-slate-500 hover:text-slate-900 disabled:opacity-30 disabled:hover:text-slate-500"
        >
          ← Back
        </button>
        {canSkipToDashboard && step < STEPS.length - 1 && (
          <button
            type="button"
            onClick={finish}
            disabled={pending}
            className="font-medium text-slate-500 hover:text-teal-700 transition-colors"
          >
            Skip to dashboard →
          </button>
        )}
      </div>

      {/* Global error */}
      {globalError && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {globalError}
        </div>
      )}

      {/* Step body — smooth fade between steps */}
      <div
        className={`transition-all duration-200 ${
          transitioning ? 'opacity-0 translate-y-2' : 'opacity-100 translate-y-0'
        }`}
      >
        {step === 0 && (
          <OrganisationDetails initial={state.organisation} onSubmit={submitOrganisation} />
        )}
        {step === 1 && <FirstBranch initial={state.branch} onSubmit={submitBranch} />}
        {step === 2 && (
          <RegisteredManager
            initial={state.registeredManager}
            currentUser={state.currentUser}
            onSubmit={submitManager}
          />
        )}
        {step === 3 && (
          <InviteTeam
            existingTeam={state.team}
            onSubmit={submitTeam}
            onSkip={skipTeamStep}
          />
        )}
        {step === 4 && (
          <Ready state={state} onFinish={finish} finishing={pending} />
        )}
      </div>
    </div>
  );
}
