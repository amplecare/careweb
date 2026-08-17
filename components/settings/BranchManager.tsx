'use client';

/**
 * Branch management — list, add, edit and remove the agency's locations.
 *
 * Three rules this UI has to make obvious, because getting them wrong has
 * real consequences for a care agency:
 *
 *   1. One branch is always "main". Promoting another demotes the incumbent,
 *      so the toggle is phrased as a promotion, never as a free-standing
 *      checkbox you can untick into an invalid state.
 *   2. Deleting a branch doesn't delete its people — clients and staff fall
 *      back to unassigned. The confirm step says so with exact counts, since
 *      "12 clients will be unassigned" is a very different decision from "0".
 *   3. A second branch is an Enterprise feature. The button stays visible but
 *      explains itself rather than vanishing — a hidden feature is one the
 *      customer never upgrades for.
 *
 * The server re-validates every one of these; this component is the fast,
 * legible path, not the enforcement point.
 */

import { useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Building2,
  Pencil,
  Plus,
  Star,
  Trash2,
  Users,
  UserRound,
  X,
  Lock,
} from 'lucide-react';
import { createBranch, deleteBranch, updateBranch } from '@/app/actions/branches';
import type { BranchInput } from '@/lib/validations/branches';
import type { BranchDetail } from '@/types/branches';
import { cn } from '@/lib/utils';

interface BranchManagerProps {
  branches: BranchDetail[];
  /** False for Basic/Business orgs that already have their one branch. */
  canAddMore: boolean;
  /** Manager or above. Read-only for everyone else. */
  canEdit: boolean;
}

type Mode = { kind: 'idle' } | { kind: 'new' } | { kind: 'edit'; id: string };

export function BranchManager({ branches, canAddMore, canEdit }: BranchManagerProps) {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>({ kind: 'idle' });
  const [pendingDelete, setPendingDelete] = useState<BranchDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSave(input: BranchInput, id?: string) {
    setError(null);
    startTransition(async () => {
      const result = id ? await updateBranch(id, input) : await createBranch(input);
      if (!result.ok) {
        setError(result.error ?? 'Something went wrong. Please try again.');
        return;
      }
      setMode({ kind: 'idle' });
      router.refresh();
    });
  }

  function handleDelete(branch: BranchDetail) {
    setError(null);
    startTransition(async () => {
      const result = await deleteBranch(branch.id);
      if (!result.ok) {
        setError(result.error ?? 'Could not remove that branch.');
        setPendingDelete(null);
        return;
      }
      setPendingDelete(null);
      router.refresh();
    });
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Branches</h1>
          <p className="mt-1 text-sm text-slate-500">
            Every location your agency delivers care from. Clients and staff are
            assigned to a branch, and CQC registers each location separately.
          </p>
        </div>

        {canEdit && mode.kind !== 'new' && (
          <AddBranchButton
            canAddMore={canAddMore}
            onClick={() => {
              setError(null);
              setMode({ kind: 'new' });
            }}
          />
        )}
      </div>

      {error && (
        <p
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
        >
          {error}
        </p>
      )}

      {/* New-branch form */}
      {mode.kind === 'new' && (
        <BranchForm
          key="new"
          heading="Add a branch"
          isFirst={branches.length === 0}
          submitting={isPending}
          onCancel={() => setMode({ kind: 'idle' })}
          onSubmit={(input) => handleSave(input)}
        />
      )}

      {/* Branch list */}
      {branches.length === 0 && mode.kind !== 'new' ? (
        <EmptyState canEdit={canEdit} onAdd={() => setMode({ kind: 'new' })} />
      ) : (
        <ul className="space-y-3">
          {branches.map((branch) =>
            mode.kind === 'edit' && mode.id === branch.id ? (
              <li key={branch.id}>
                <BranchForm
                  heading={`Edit ${branch.name}`}
                  initial={branch}
                  isFirst={branches.length === 1}
                  submitting={isPending}
                  onCancel={() => setMode({ kind: 'idle' })}
                  onSubmit={(input) => handleSave(input, branch.id)}
                />
              </li>
            ) : (
              <li key={branch.id}>
                <BranchCard
                  branch={branch}
                  canEdit={canEdit}
                  onEdit={() => {
                    setError(null);
                    setMode({ kind: 'edit', id: branch.id });
                  }}
                  onDelete={() => setPendingDelete(branch)}
                />
              </li>
            ),
          )}
        </ul>
      )}

      {pendingDelete && (
        <DeleteDialog
          branch={pendingDelete}
          submitting={isPending}
          onCancel={() => setPendingDelete(null)}
          onConfirm={() => handleDelete(pendingDelete)}
        />
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Add button — entitled or not
// ---------------------------------------------------------------------------

function AddBranchButton({
  canAddMore,
  onClick,
}: {
  canAddMore: boolean;
  onClick: () => void;
}) {
  if (canAddMore) {
    return (
      <button
        type="button"
        onClick={onClick}
        className={cn(
          'inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-teal-700 px-3.5 py-2',
          'text-sm font-bold text-white transition-colors hover:bg-teal-800',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 focus-visible:ring-offset-2',
        )}
      >
        <Plus size={15} strokeWidth={3} />
        Add branch
      </button>
    );
  }

  return (
    <Link
      href="/dashboard/settings/billing?feature=multi_branch_management"
      className={cn(
        'inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2',
        'text-sm font-bold text-slate-500 transition-colors hover:border-teal-300 hover:text-teal-700',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500',
      )}
      title="Multiple branches are an Enterprise feature"
    >
      <Lock size={14} strokeWidth={2.5} />
      Add branch
      <span className="rounded-full bg-slate-100 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-slate-500">
        Ent
      </span>
    </Link>
  );
}

// ---------------------------------------------------------------------------
// One branch
// ---------------------------------------------------------------------------

function BranchCard({
  branch,
  canEdit,
  onEdit,
  onDelete,
}: {
  branch: BranchDetail;
  canEdit: boolean;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <span
            className="shrink-0 rounded-lg bg-teal-50 p-2 text-teal-700"
            aria-hidden
          >
            <Building2 size={16} strokeWidth={2.5} />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="truncate text-base font-bold text-slate-900">
                {branch.name}
              </h2>
              {branch.isMain && (
                <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-700">
                  <Star size={9} fill="currentColor" strokeWidth={0} />
                  Main
                </span>
              )}
            </div>
            <p className="mt-0.5 text-sm text-slate-500">
              {branch.address ?? 'No address on file'}
            </p>
            {branch.phone && (
              <p className="mt-0.5 text-xs text-slate-400">{branch.phone}</p>
            )}
            {branch.cqcLocationId && (
              <p className="mt-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                CQC location {branch.cqcLocationId}
              </p>
            )}
          </div>
        </div>

        {canEdit && (
          <div className="flex shrink-0 gap-1">
            <button
              type="button"
              onClick={onEdit}
              aria-label={`Edit ${branch.name}`}
              className="rounded-lg border border-slate-200 p-2 text-slate-500 transition-colors hover:border-teal-300 hover:bg-teal-50 hover:text-teal-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500"
            >
              <Pencil size={13} />
            </button>
            <button
              type="button"
              onClick={onDelete}
              aria-label={`Remove ${branch.name}`}
              className="rounded-lg border border-slate-200 p-2 text-slate-500 transition-colors hover:border-red-300 hover:bg-red-50 hover:text-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
            >
              <Trash2 size={13} />
            </button>
          </div>
        )}
      </div>

      {/* Assignment counts */}
      <div className="mt-3 flex flex-wrap gap-4 border-t border-slate-100 pt-3">
        <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
          <Users size={13} className="text-slate-400" aria-hidden />
          <strong className="font-bold tabular-nums text-slate-900">
            {branch.clientCount}
          </strong>
          {branch.clientCount === 1 ? 'client' : 'clients'}
        </span>
        <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
          <UserRound size={13} className="text-slate-400" aria-hidden />
          <strong className="font-bold tabular-nums text-slate-900">
            {branch.staffCount}
          </strong>
          {branch.staffCount === 1 ? 'staff member' : 'staff'}
        </span>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Add / edit form
// ---------------------------------------------------------------------------

function BranchForm({
  heading,
  initial,
  isFirst,
  submitting,
  onCancel,
  onSubmit,
}: {
  heading: string;
  initial?: BranchDetail;
  /** The only branch — the main toggle is meaningless and stays hidden. */
  isFirst: boolean;
  submitting: boolean;
  onCancel: () => void;
  onSubmit: (input: BranchInput) => void;
}) {
  const [name, setName] = useState(initial?.name ?? '');
  const [address, setAddress] = useState(initial?.address ?? '');
  const [phone, setPhone] = useState(initial?.phone ?? '');
  const [cqcLocationId, setCqcLocationId] = useState(initial?.cqcLocationId ?? '');
  const [isMain, setIsMain] = useState(initial?.isMain ?? false);

  const alreadyMain = initial?.isMain === true;

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit({ name, address, phone, cqcLocationId, isMain });
      }}
      className="rounded-2xl border-2 border-teal-200 bg-white p-5"
    >
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-sm font-bold text-slate-900">{heading}</h2>
        <button
          type="button"
          onClick={onCancel}
          aria-label="Cancel"
          className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
        >
          <X size={14} />
        </button>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <Field label="Branch name" required className="sm:col-span-2">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            maxLength={100}
            placeholder="e.g. Manchester North"
            className={inputClass}
          />
        </Field>

        <Field label="Address" className="sm:col-span-2">
          <input
            type="text"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            maxLength={300}
            placeholder="e.g. 14 Oldham Road, Manchester, M4 5EE"
            className={inputClass}
          />
        </Field>

        <Field label="Phone">
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="0161 123 4567"
            className={inputClass}
          />
        </Field>

        <Field label="CQC location ID">
          <input
            type="text"
            value={cqcLocationId}
            onChange={(e) => setCqcLocationId(e.target.value)}
            maxLength={50}
            placeholder="1-123456789"
            className={inputClass}
          />
        </Field>
      </div>

      {/* Main-branch promotion */}
      {!isFirst && (
        <label
          className={cn(
            'mt-4 flex items-start gap-2.5 rounded-xl border p-3',
            alreadyMain
              ? 'border-slate-100 bg-slate-50'
              : 'border-slate-200 hover:border-teal-300',
          )}
        >
          <input
            type="checkbox"
            checked={alreadyMain || isMain}
            disabled={alreadyMain}
            onChange={(e) => setIsMain(e.target.checked)}
            className="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-300 text-teal-700 focus:ring-teal-500 disabled:opacity-50"
          />
          <span className="text-xs leading-relaxed text-slate-600">
            <strong className="font-bold text-slate-900">Make this the main branch</strong>
            <br />
            {alreadyMain
              ? 'This is already your main branch. Promote another branch to move it.'
              : 'Your current main branch will be demoted. Only one branch can be main.'}
          </span>
        </label>
      )}

      <div className="mt-4 flex justify-end gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-lg border border-slate-200 px-3.5 py-2 text-sm font-semibold text-slate-600 transition-colors hover:bg-slate-50"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={submitting || !name.trim()}
          className={cn(
            'rounded-lg bg-teal-700 px-3.5 py-2 text-sm font-bold text-white',
            'transition-colors hover:bg-teal-800',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 focus-visible:ring-offset-2',
            'disabled:cursor-not-allowed disabled:opacity-40',
          )}
        >
          {submitting ? 'Saving…' : initial ? 'Save changes' : 'Add branch'}
        </button>
      </div>
    </form>
  );
}

const inputClass = cn(
  'mt-1 block h-9 w-full rounded-md border border-slate-200 bg-white px-3 text-sm',
  'placeholder:text-slate-400',
  'focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500',
);

function Field({
  label,
  required,
  className,
  children,
}: {
  label: string;
  required?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <label className={cn('block', className)}>
      <span className="text-xs font-semibold text-slate-700">
        {label}
        {required && <span className="ml-0.5 text-red-500">*</span>}
      </span>
      {children}
    </label>
  );
}

// ---------------------------------------------------------------------------
// Delete confirmation
// ---------------------------------------------------------------------------

function DeleteDialog({
  branch,
  submitting,
  onCancel,
  onConfirm,
}: {
  branch: BranchDetail;
  submitting: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const affected = branch.clientCount + branch.staffCount;

  return (
    <>
      <div
        className="fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-sm"
        onClick={onCancel}
        aria-hidden
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Remove ${branch.name}`}
        className="fixed left-1/2 top-1/2 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
      >
        <h2 className="text-base font-bold text-slate-900">Remove {branch.name}?</h2>

        {affected > 0 ? (
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            {branch.clientCount > 0 && (
              <>
                <strong className="font-bold text-slate-900">
                  {branch.clientCount} {branch.clientCount === 1 ? 'client' : 'clients'}
                </strong>
                {branch.staffCount > 0 ? ' and ' : ' '}
              </>
            )}
            {branch.staffCount > 0 && (
              <>
                <strong className="font-bold text-slate-900">
                  {branch.staffCount} {branch.staffCount === 1 ? 'staff member' : 'staff'}
                </strong>{' '}
              </>
            )}
            will become unassigned. Nothing is deleted — you can reassign them to
            another branch afterwards.
          </p>
        ) : (
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Nothing is assigned to this branch, so nothing else changes.
          </p>
        )}

        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg border border-slate-200 px-3.5 py-2 text-sm font-semibold text-slate-600 transition-colors hover:bg-slate-50"
          >
            Keep it
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={submitting}
            className="rounded-lg bg-red-600 px-3.5 py-2 text-sm font-bold text-white transition-colors hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {submitting ? 'Removing…' : 'Remove branch'}
          </button>
        </div>
      </div>
    </>
  );
}

// ---------------------------------------------------------------------------

function EmptyState({ canEdit, onAdd }: { canEdit: boolean; onAdd: () => void }) {
  return (
    <div className="rounded-2xl border-2 border-dashed border-slate-200 bg-white px-6 py-14 text-center">
      <span
        className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-teal-50 text-teal-700"
        aria-hidden
      >
        <Building2 size={20} />
      </span>
      <p className="mt-4 text-base font-bold text-slate-900">No branches yet</p>
      <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">
        Add your registered location so clients and staff can be assigned to it.
        Most agencies start with one and add more as they grow.
      </p>
      {canEdit && (
        <button
          type="button"
          onClick={onAdd}
          className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-3.5 py-2 text-sm font-bold text-white transition-colors hover:bg-teal-800"
        >
          <Plus size={15} strokeWidth={3} />
          Add your first branch
        </button>
      )}
    </div>
  );
}
