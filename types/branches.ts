/**
 * Shape types for branch management. Kept out of the `'use server'` actions
 * file because Next.js only allows async function exports from those.
 */

export interface BranchDetail {
  id: string;
  name: string;
  address: string | null;
  phone: string | null;
  cqcLocationId: string | null;
  isMain: boolean;
  createdAt: string;
  /** Service users currently assigned to this branch. */
  clientCount: number;
  /** Staff currently assigned to this branch. */
  staffCount: number;
}
