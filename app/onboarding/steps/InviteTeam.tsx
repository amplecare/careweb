'use client';

/**
 * Step 4 — Invite team.
 *
 * Up to 5 invites in a single batch. Each row is one team member: email +
 * role. We deliberately don't ask for names — the invitee fills those in
 * when they accept the invite. The "Skip" button advances to the Ready step
 * without sending anything.
 */

import { useState, useTransition } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { FieldError } from '@/components/ui/field-error';
import { Select } from '@/components/ui/select';
import {
  TEAM_INVITE_ROLES,
  type TeamInviteRole,
  type TeamInviteInput,
} from '@/lib/validations/onboarding';
import type { AuthActionResult } from '@/types/auth';

const ROLE_LABELS: Record<TeamInviteRole, string> = {
  manager: 'Manager',
  coordinator: 'Coordinator',
  carer: 'Carer',
};

interface DraftMember {
  email: string;
  role: TeamInviteRole;
}

interface Props {
  existingTeam: Array<{ id: string; email: string; role: string; name: string }>;
  onSubmit: (
    members: TeamInviteInput[],
  ) => Promise<AuthActionResult<{ outcomes: Array<{ email: string; status: string }> }>>;
  onSkip: () => void;
}

const MAX_INVITES = 5;
const blankMember = (): DraftMember => ({ email: '', role: 'carer' });

export function InviteTeam({ existingTeam, onSubmit, onSkip }: Props) {
  const [members, setMembers] = useState<DraftMember[]>([blankMember()]);
  const [pending, startTransition] = useTransition();
  const [globalError, setGlobalError] = useState<string | null>(null);
  const [rowErrors, setRowErrors] = useState<Record<number, string>>({});
  const [outcomeBanner, setOutcomeBanner] = useState<string | null>(null);

  function update(i: number, patch: Partial<DraftMember>) {
    setMembers((rows) => rows.map((r, idx) => (idx === i ? { ...r, ...patch } : r)));
    setRowErrors((e) => {
      const next = { ...e };
      delete next[i];
      return next;
    });
  }

  function add() {
    if (members.length >= MAX_INVITES) return;
    setMembers((rows) => [...rows, blankMember()]);
  }

  function remove(i: number) {
    setMembers((rows) => (rows.length === 1 ? rows : rows.filter((_, idx) => idx !== i)));
    setRowErrors((e) => {
      const next = { ...e };
      delete next[i];
      return next;
    });
  }

  function validate(): { ok: boolean; cleaned: TeamInviteInput[] } {
    const errs: Record<number, string> = {};
    const cleaned: TeamInviteInput[] = [];
    const seen = new Set<string>();

    members.forEach((m, i) => {
      const email = m.email.trim().toLowerCase();
      if (!email) return; // skip blank rows
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        errs[i] = 'Enter a valid email';
        return;
      }
      if (seen.has(email)) {
        errs[i] = 'Duplicate email';
        return;
      }
      seen.add(email);
      cleaned.push({ email, role: m.role });
    });

    setRowErrors(errs);
    return { ok: Object.keys(errs).length === 0, cleaned };
  }

  function handleSend() {
    setGlobalError(null);
    setOutcomeBanner(null);
    const { ok, cleaned } = validate();
    if (!ok) return;
    if (cleaned.length === 0) {
      setGlobalError('Add at least one email, or click "Skip for now".');
      return;
    }
    startTransition(async () => {
      const res = await onSubmit(cleaned);
      if (!res.ok) {
        setGlobalError(res.error);
        return;
      }
      const outcomes = (res as { ok: true; data?: { outcomes: Array<{ email: string; status: string }> } })
        .data?.outcomes ?? [];
      const invited = outcomes.filter((o) => o.status === 'invited').length;
      const skipped = outcomes.filter((o) => o.status === 'skipped_existing').length;
      const errored = outcomes.filter((o) => o.status === 'error');
      const summary = [
        invited ? `${invited} invited` : null,
        skipped ? `${skipped} already on the team` : null,
        errored.length ? `${errored.length} failed` : null,
      ]
        .filter(Boolean)
        .join(' · ');
      setOutcomeBanner(summary || 'Done.');
    });
  }

  const seatsLeft = MAX_INVITES - members.length;

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h2 className="text-xl font-bold text-slate-900">Invite your team</h2>
        <p className="text-sm text-slate-500">
          Add up to 5 people now — you can invite more later from Settings.
        </p>
      </header>

      {existingTeam.length > 0 && (
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
            Already on the team
          </p>
          <ul className="space-y-1.5">
            {existingTeam.map((m) => (
              <li key={m.id} className="flex items-center justify-between text-sm">
                <span className="text-slate-900">{m.name}</span>
                <span className="text-xs text-slate-500 capitalize">{m.role}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="space-y-3">
        {members.map((m, i) => (
          <div
            key={i}
            className="grid grid-cols-12 gap-2 sm:gap-3 items-start"
          >
            <div className="col-span-12 sm:col-span-7">
              {i === 0 && <Label htmlFor={`email-${i}`}>Email</Label>}
              <Input
                id={`email-${i}`}
                type="email"
                autoComplete="off"
                placeholder="colleague@agency.co.uk"
                invalid={!!rowErrors[i]}
                value={m.email}
                onChange={(e) => update(i, { email: e.target.value })}
              />
              <FieldError message={rowErrors[i]} />
            </div>
            <div className="col-span-9 sm:col-span-4">
              {i === 0 && <Label htmlFor={`role-${i}`}>Role</Label>}
              <Select
                id={`role-${i}`}
                value={m.role}
                onChange={(e) => update(i, { role: e.target.value as TeamInviteRole })}
              >
                {TEAM_INVITE_ROLES.map((r) => (
                  <option key={r} value={r}>{ROLE_LABELS[r]}</option>
                ))}
              </Select>
            </div>
            <div className="col-span-3 sm:col-span-1 flex">
              {i === 0 && <Label htmlFor={`remove-${i}`}>&nbsp;</Label>}
              <button
                type="button"
                id={`remove-${i}`}
                onClick={() => remove(i)}
                disabled={members.length === 1}
                aria-label="Remove row"
                className="h-10 w-full sm:w-10 rounded-md border border-slate-200 bg-white text-slate-500 hover:text-red-600 hover:border-red-200 disabled:opacity-30 disabled:hover:text-slate-500 disabled:hover:border-slate-200 transition-colors"
              >
                ×
              </button>
            </div>
          </div>
        ))}

        <button
          type="button"
          onClick={add}
          disabled={seatsLeft <= 0}
          className="flex items-center gap-1.5 text-sm font-medium text-teal-700 hover:text-teal-900 disabled:text-slate-400 disabled:hover:text-slate-400"
        >
          <span className="text-base leading-none">+</span>
          Add another
          <span className="text-xs text-slate-400">({seatsLeft} seat{seatsLeft === 1 ? '' : 's'} left)</span>
        </button>
      </div>

      {globalError && (
        <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {globalError}
        </div>
      )}
      {outcomeBanner && (
        <div className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
          {outcomeBanner}
        </div>
      )}

      <div className="pt-2 flex flex-col-reverse sm:flex-row sm:justify-between items-stretch sm:items-center gap-3">
        <button
          type="button"
          onClick={onSkip}
          disabled={pending}
          className="text-sm font-medium text-slate-500 hover:text-slate-900 underline underline-offset-4 decoration-slate-300"
        >
          I&apos;ll invite my team later — skip for now
        </button>
        <Button type="button" size="lg" disabled={pending} onClick={handleSend}>
          {pending ? 'Sending invites…' : 'Send invites and continue →'}
        </Button>
      </div>
    </div>
  );
}
