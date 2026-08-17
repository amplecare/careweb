'use client';

/**
 * Family Portal tab — list of `family_members` rows, with per-row portal
 * access toggle and notification preferences. "Invite family member" sends
 * a Supabase magic-link invite using the existing inviteUserByEmail flow
 * (added later in Phase 9 — the button is wired up but currently shows a
 * "coming soon" toast).
 */

import { Mail, Bell, BellOff, Plus } from 'lucide-react';
import type { ClientWithRelations } from '@/types/clients';

export function FamilyPortalTab({ client }: { client: ClientWithRelations }) {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-500">
          {client.family_members.length === 0
            ? 'No family members linked yet.'
            : `${client.family_members.length} family ${client.family_members.length === 1 ? 'member has' : 'members have'} portal access.`}
        </p>
        <button
          type="button"
          onClick={() => alert('Sending family-portal invites lands in Phase 9. For now, give a contact "portal access" in the Contacts tab.')}
          className="inline-flex items-center gap-1.5 rounded-full bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-teal-600 transition-colors"
        >
          <Plus size={14} />
          Invite family member
        </button>
      </div>

      {client.family_members.length === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-slate-200 bg-white py-12 px-6 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-teal-50 text-teal-700">
            <Mail size={20} aria-hidden />
          </div>
          <p className="mt-3 text-sm font-bold text-slate-900">
            No family members linked
          </p>
          <p className="mt-1 text-xs text-slate-500 max-w-md mx-auto">
            Tick &quot;Grant family-portal access&quot; on a contact in the Contacts tab
            and they&apos;ll appear here with their notification preferences.
          </p>
        </div>
      ) : (
        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {client.family_members.map((f) => (
            <li key={f.id} className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-semibold text-slate-900 truncate">{f.full_name}</p>
                  <p className="text-xs text-slate-500">{f.relationship ?? 'Family member'}</p>
                  {f.email && (
                    <p className="mt-1 text-xs text-slate-600 truncate">{f.email}</p>
                  )}
                </div>
                <PortalToggle on={f.portal_access} />
              </div>

              <div className="border-t border-slate-100 pt-3 space-y-1">
                <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500 mb-1">
                  Notify them about
                </p>
                {([
                  ['visits',     'Visits'],
                  ['incidents',  'Incidents'],
                  ['medication', 'Medication'],
                ] as const).map(([key, label]) => {
                  const on = !!f.notification_preferences[key];
                  return (
                    <div key={key} className="flex items-center justify-between text-xs">
                      <span className="text-slate-700">{label}</span>
                      <span
                        className={[
                          'inline-flex items-center gap-1 px-1.5 py-0.5 rounded font-bold uppercase tracking-wider text-[9px]',
                          on
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-slate-100 text-slate-500',
                        ].join(' ')}
                      >
                        {on ? <Bell size={9} /> : <BellOff size={9} />}
                        {on ? 'On' : 'Off'}
                      </span>
                    </div>
                  );
                })}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function PortalToggle({ on }: { on: boolean }) {
  // Read-only display for now — the wire-up to toggle on/off lives with the
  // Phase 9 family-portal work.
  return (
    <span
      className={[
        'inline-flex items-center px-2 py-0.5 rounded-full border text-[10px] font-bold uppercase tracking-wider',
        on ? 'bg-teal-50 text-teal-700 border-teal-200' : 'bg-slate-100 text-slate-500 border-slate-200',
      ].join(' ')}
    >
      Portal {on ? 'on' : 'off'}
    </span>
  );
}
