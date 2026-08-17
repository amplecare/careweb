/**
 * /dashboard/settings/branches — manage the agency's registered locations.
 *
 * Read access is open to any signed-in user (the branch list is already
 * visible to them through the branch selector and client filters); write
 * access is manager-and-above, enforced again inside each server action.
 *
 * Adding a SECOND branch is gated on `multi_branch_management` (Enterprise).
 * The entitlement is resolved here so the button can explain itself, and
 * re-checked in `createBranch` so the gate can't be bypassed by posting
 * directly to the action.
 */

import { getBranches } from '@/app/actions/branches';
import { requireUser } from '@/lib/auth/rbac';
import { getCurrentTier } from '@/lib/auth/tier';
import { hasFeature } from '@/lib/features/check';
import { roleAtLeast } from '@/lib/auth/rbac';
import { BranchManager } from '@/components/settings/BranchManager';

export default async function BranchesSettingsPage() {
  const ctx = await requireUser();
  const [branches, tier] = await Promise.all([getBranches(), getCurrentTier()]);

  const canEdit = roleAtLeast('manager', ctx.role);
  const multiBranch = hasFeature(tier ?? 'basic', 'multi_branch_management');
  // The first branch is always free — you can't run an agency without one.
  const canAddMore = canEdit && (branches.length === 0 || multiBranch);

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-10">
      <BranchManager branches={branches} canAddMore={canAddMore} canEdit={canEdit} />
    </div>
  );
}
