'use client';

/**
 * Branch selector — used in the header when an org has 2+ branches.
 *
 * The current implementation is a simple native `<select>`; we don't pull in
 * a heavy combobox library for what's currently a small list. When a branch
 * is picked, the parent persists the choice to localStorage and downstream
 * pages can read it (the data layer for branch-scoped queries lands later).
 */

import { ChevronsUpDown } from 'lucide-react';
import type { BranchSummary } from './DashboardShell';

interface BranchSelectorProps {
  branches: BranchSummary[];
  activeBranchId: string | null;
  onChange: (id: string) => void;
}

export function BranchSelector({ branches, activeBranchId, onChange }: BranchSelectorProps) {
  const active = branches.find((b) => b.id === activeBranchId) ?? branches[0];

  return (
    <label className="relative flex items-center gap-1.5 group cursor-pointer">
      <span className="text-[10px] font-bold uppercase tracking-widest text-slate-500">
        Branch
      </span>
      <span className="text-sm font-medium text-slate-900 max-w-[140px] truncate">
        {active?.name ?? '—'}
      </span>
      <ChevronsUpDown size={13} className="text-slate-400" aria-hidden />
      <select
        value={active?.id ?? ''}
        onChange={(e) => onChange(e.target.value)}
        className="absolute inset-0 opacity-0 cursor-pointer w-full"
        aria-label="Select active branch"
      >
        {branches.map((b) => (
          <option key={b.id} value={b.id}>
            {b.name}
            {b.isMain ? ' (Main)' : ''}
          </option>
        ))}
      </select>
    </label>
  );
}
