/**
 * Service-user status pill. Same colour vocabulary across list, profile, and
 * any future surface that needs to render a client's status at a glance.
 */

import {
  CLIENT_STATUS_LABELS,
  FUNDING_TYPE_LABELS,
  type ClientListItem,
} from '@/types/clients';

type Status = ClientListItem['status'];
type Funding = ClientListItem['funding_type'];

const STATUS_STYLES: Record<Status, string> = {
  active:     'bg-emerald-50 text-emerald-700 border-emerald-200',
  on_hold:    'bg-amber-50 text-amber-700 border-amber-200',
  discharged: 'bg-slate-100 text-slate-600 border-slate-200',
  deceased:   'bg-slate-200 text-slate-700 border-slate-300',
};

const FUNDING_STYLES: Record<Funding, string> = {
  council:     'bg-sky-50 text-sky-700 border-sky-200',
  nhs:         'bg-rose-50 text-rose-700 border-rose-200',
  private:     'bg-purple-50 text-purple-700 border-purple-200',
  mixed:       'bg-indigo-50 text-indigo-700 border-indigo-200',
  self_funded: 'bg-teal-50 text-teal-700 border-teal-200',
};

export function StatusBadge({ status, className = '' }: { status: Status; className?: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-bold uppercase tracking-wider ${STATUS_STYLES[status]} ${className}`}
    >
      <span className="h-1 w-1 rounded-full bg-current opacity-70" aria-hidden />
      {CLIENT_STATUS_LABELS[status]}
    </span>
  );
}

export function FundingBadge({
  fundingType,
  className = '',
}: {
  fundingType: Funding;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-full border text-[10px] font-bold uppercase tracking-wider ${FUNDING_STYLES[fundingType]} ${className}`}
    >
      {FUNDING_TYPE_LABELS[fundingType]}
    </span>
  );
}
