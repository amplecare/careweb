'use client';

/**
 * Edit an existing client.
 *
 * The intake wizard (`NewClientForm`) is deliberately a separate component:
 * creating a client is a guided, three-step, one-time task, whereas editing is
 * a single dense form a coordinator opens to change one field and leave. Same
 * validation schema underneath (`updateClientSchema` = the wizard's step 1 +
 * step 2, both partial), so the rules can't drift apart.
 *
 * Everything `updateClient` accepts is editable here, including the three
 * things that were previously impossible after intake:
 *
 *   - `status` — putting a client on hold (hospital admission, respite) is a
 *     weekly occurrence, and archive-to-discharged was the only status change
 *     the UI offered before this screen existed.
 *   - `branch_id` — clients move between locations.
 *   - `photo_url` — the wizard could set one; nothing could ever change it.
 */

import { useMemo, useRef, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Camera, Loader2, Plus, X } from 'lucide-react';
import { updateClient } from '@/app/actions/clients';
import { createClient as createSupabaseClient } from '@/lib/supabase/client';
import {
  CARE_GENDER_PREFS,
  FUNDING_TYPES,
  SERVICE_USER_STATUSES,
} from '@/lib/validations/clients';
import {
  CLIENT_STATUS_LABELS,
  FUNDING_TYPE_LABELS,
  type ClientWithRelations,
} from '@/types/clients';
import { cn } from '@/lib/utils';

interface EditClientFormProps {
  client: ClientWithRelations;
  branches: Array<{ id: string; name: string; isMain: boolean }>;
}

const GENDER_LABELS: Record<string, string> = {
  male: 'Male',
  female: 'Female',
  no_preference: 'No preference',
};

/** Matches the wizard's cap on secondary conditions. */
const MAX_CONDITIONS = 20;

export function EditClientForm({ client, branches }: EditClientFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  const supabase = useMemo(() => createSupabaseClient(), []);
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  // One state object rather than a form library: this form is flat, and the
  // server action is the validation authority either way.
  const [form, setForm] = useState({
    firstName: client.first_name,
    lastName: client.last_name,
    dob: client.dob ?? '',
    address: client.address ?? '',
    phone: client.phone ?? '',
    email: client.email ?? '',
    preferredCarerGender: client.preferred_carer_gender,
    culturalReligiousNotes: client.cultural_religious_notes ?? '',
    photoUrl: client.photo_url ?? '',
    primaryDiagnosis: client.primary_diagnosis ?? '',
    gpName: client.gp_name ?? '',
    gpPhone: client.gp_phone ?? '',
    fundingType: client.funding_type,
    keySafeCode: client.key_safe_code ?? '',
    branchId: client.branch_id ?? '',
    status: client.status,
  });
  const [conditions, setConditions] = useState<string[]>(client.secondary_conditions ?? []);
  const [conditionDraft, setConditionDraft] = useState('');

  function set<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (fieldErrors[key]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[key as string];
        return next;
      });
    }
  }

  function addCondition() {
    const value = conditionDraft.trim();
    if (!value || conditions.length >= MAX_CONDITIONS) return;
    if (conditions.some((c) => c.toLowerCase() === value.toLowerCase())) {
      setConditionDraft('');
      return;
    }
    setConditions((prev) => [...prev, value]);
    setConditionDraft('');
  }

  async function handlePhoto(file: File) {
    setUploading(true);
    setError(null);
    try {
      const ext = file.name.split('.').pop() ?? 'jpg';
      const path = `${client.organisation_id}/${client.id}-${Date.now()}.${ext}`;
      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(path, file, { upsert: true });
      if (uploadError) {
        setError(`Photo upload failed: ${uploadError.message}`);
        return;
      }
      const { data } = supabase.storage.from('avatars').getPublicUrl(path);
      // Cache-bust so the new image shows immediately rather than the old one.
      set('photoUrl', `${data.publicUrl}?t=${Date.now()}`);
    } finally {
      setUploading(false);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setFieldErrors({});

    startTransition(async () => {
      const result = await updateClient(client.id, {
        ...form,
        // Empty strings mean "cleared" for optional fields; the schema
        // transforms them to null. `dob` is the exception — it must be a real
        // date or absent entirely.
        dob: form.dob || undefined,
        secondaryConditions: conditions,
      });

      if (!result.ok) {
        setError(result.error ?? 'Could not save changes.');
        setFieldErrors(result.fieldErrors ?? {});
        return;
      }
      router.push(`/dashboard/clients/${client.id}`);
      router.refresh();
    });
  }

  const name = `${client.first_name} ${client.last_name}`.trim();

  return (
    <form onSubmit={handleSubmit} className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-10">
      {/* Header */}
      <div className="mb-6">
        <Link
          href={`/dashboard/clients/${client.id}`}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900"
        >
          <ArrowLeft size={13} />
          Back to {name}
        </Link>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
          Edit {name}
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Every change is recorded in this client&apos;s audit trail.
        </p>
      </div>

      {error && (
        <p
          role="alert"
          className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
        >
          {error}
        </p>
      )}

      <div className="space-y-4">
        {/* ── Status & placement ─────────────────────────────────────── */}
        <Card
          title="Status & placement"
          hint="Put a client on hold while they're in hospital or on respite — their records and history stay exactly as they are."
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Status" error={fieldErrors.status}>
              <select
                value={form.status}
                onChange={(e) => set('status', e.target.value as typeof form.status)}
                className={selectClass}
              >
                {SERVICE_USER_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {CLIENT_STATUS_LABELS[s]}
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Branch" error={fieldErrors.branchId}>
              <select
                value={form.branchId}
                onChange={(e) => set('branchId', e.target.value)}
                className={selectClass}
              >
                <option value="">Unassigned</option>
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                    {b.isMain ? ' (Main)' : ''}
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Funding type" error={fieldErrors.fundingType}>
              <select
                value={form.fundingType}
                onChange={(e) => set('fundingType', e.target.value as typeof form.fundingType)}
                className={selectClass}
              >
                {FUNDING_TYPES.map((f) => (
                  <option key={f} value={f}>
                    {FUNDING_TYPE_LABELS[f]}
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Preferred carer gender" error={fieldErrors.preferredCarerGender}>
              <select
                value={form.preferredCarerGender}
                onChange={(e) =>
                  set('preferredCarerGender', e.target.value as typeof form.preferredCarerGender)
                }
                className={selectClass}
              >
                {CARE_GENDER_PREFS.map((g) => (
                  <option key={g} value={g}>
                    {GENDER_LABELS[g]}
                  </option>
                ))}
              </select>
            </Field>
          </div>
        </Card>

        {/* ── Personal details ───────────────────────────────────────── */}
        <Card title="Personal details">
          {/* Photo */}
          <div className="mb-4 flex items-center gap-4">
            <span className="relative flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full border border-slate-200 bg-teal-50 text-lg font-bold text-teal-700">
              {form.photoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={form.photoUrl} alt="" className="h-full w-full object-cover" />
              ) : (
                (client.first_name[0] ?? '?').toUpperCase()
              )}
            </span>
            <div>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void handlePhoto(file);
                }}
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                disabled={uploading}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 transition-colors hover:border-teal-300 hover:bg-teal-50 disabled:opacity-50"
              >
                {uploading ? <Loader2 size={13} className="animate-spin" /> : <Camera size={13} />}
                {uploading ? 'Uploading…' : form.photoUrl ? 'Change photo' : 'Add photo'}
              </button>
              {form.photoUrl && (
                <button
                  type="button"
                  onClick={() => set('photoUrl', '')}
                  className="ml-2 text-xs font-semibold text-slate-400 hover:text-red-600"
                >
                  Remove
                </button>
              )}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="First name" required error={fieldErrors.firstName}>
              <input
                value={form.firstName}
                onChange={(e) => set('firstName', e.target.value)}
                maxLength={60}
                className={inputClass}
              />
            </Field>
            <Field label="Last name" required error={fieldErrors.lastName}>
              <input
                value={form.lastName}
                onChange={(e) => set('lastName', e.target.value)}
                maxLength={60}
                className={inputClass}
              />
            </Field>
            <Field label="Date of birth" error={fieldErrors.dob}>
              <input
                type="date"
                value={form.dob}
                onChange={(e) => set('dob', e.target.value)}
                className={inputClass}
              />
            </Field>
            <Field label="Phone" error={fieldErrors.phone}>
              <input
                type="tel"
                value={form.phone}
                onChange={(e) => set('phone', e.target.value)}
                placeholder="07700 900000"
                className={inputClass}
              />
            </Field>
            <Field label="Email" error={fieldErrors.email} className="sm:col-span-2">
              <input
                type="email"
                value={form.email}
                onChange={(e) => set('email', e.target.value)}
                className={inputClass}
              />
            </Field>
            <Field label="Address" required error={fieldErrors.address} className="sm:col-span-2">
              <input
                value={form.address}
                onChange={(e) => set('address', e.target.value)}
                maxLength={400}
                className={inputClass}
              />
            </Field>
            <Field label="Key safe code" error={fieldErrors.keySafeCode}>
              <input
                value={form.keySafeCode}
                onChange={(e) => set('keySafeCode', e.target.value)}
                className={inputClass}
              />
            </Field>
          </div>
        </Card>

        {/* ── Medical ────────────────────────────────────────────────── */}
        <Card title="Medical">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Primary diagnosis" error={fieldErrors.primaryDiagnosis} className="sm:col-span-2">
              <input
                value={form.primaryDiagnosis}
                onChange={(e) => set('primaryDiagnosis', e.target.value)}
                className={inputClass}
              />
            </Field>
            <Field label="GP name" error={fieldErrors.gpName}>
              <input
                value={form.gpName}
                onChange={(e) => set('gpName', e.target.value)}
                className={inputClass}
              />
            </Field>
            <Field label="GP phone" error={fieldErrors.gpPhone}>
              <input
                type="tel"
                value={form.gpPhone}
                onChange={(e) => set('gpPhone', e.target.value)}
                className={inputClass}
              />
            </Field>
          </div>

          {/* Secondary conditions */}
          <div className="mt-4">
            <span className="text-xs font-semibold text-slate-700">
              Secondary conditions
            </span>
            <ul className="mt-1.5 flex flex-wrap gap-1.5">
              {conditions.length === 0 && (
                <li className="text-xs text-slate-400">None recorded</li>
              )}
              {conditions.map((c) => (
                <li key={c}>
                  <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 py-0.5 pl-2.5 pr-1 text-xs font-medium text-slate-700">
                    {c}
                    <button
                      type="button"
                      onClick={() => setConditions((prev) => prev.filter((x) => x !== c))}
                      aria-label={`Remove ${c}`}
                      className="rounded-full p-0.5 text-slate-400 hover:bg-slate-200 hover:text-slate-700"
                    >
                      <X size={10} strokeWidth={3} />
                    </button>
                  </span>
                </li>
              ))}
            </ul>
            <div className="mt-2 flex gap-2">
              <input
                value={conditionDraft}
                onChange={(e) => setConditionDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addCondition();
                  }
                }}
                disabled={conditions.length >= MAX_CONDITIONS}
                placeholder={
                  conditions.length >= MAX_CONDITIONS
                    ? `Maximum ${MAX_CONDITIONS} conditions`
                    : 'e.g. Osteoarthritis'
                }
                aria-label="Add a secondary condition"
                className={cn(inputClass, 'flex-1')}
              />
              <button
                type="button"
                onClick={addCondition}
                disabled={!conditionDraft.trim() || conditions.length >= MAX_CONDITIONS}
                className="inline-flex shrink-0 items-center gap-1 rounded-md bg-slate-900 px-3 text-xs font-bold text-white transition-colors hover:bg-slate-700 disabled:opacity-40"
              >
                <Plus size={13} strokeWidth={3} />
                Add
              </button>
            </div>
          </div>
        </Card>

        {/* ── Cultural ───────────────────────────────────────────────── */}
        <Card
          title="Cultural & religious needs"
          hint="Dietary requirements, observances, language preferences — anything a carer arriving for the first time should know."
        >
          <textarea
            value={form.culturalReligiousNotes}
            onChange={(e) => set('culturalReligiousNotes', e.target.value)}
            rows={3}
            aria-label="Cultural and religious notes"
            className={cn(inputClass, 'h-auto py-2')}
          />
        </Card>
      </div>

      {/* Actions */}
      <div className="mt-6 flex justify-end gap-2">
        <Link
          href={`/dashboard/clients/${client.id}`}
          className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 transition-colors hover:bg-slate-50"
        >
          Cancel
        </Link>
        <button
          type="submit"
          disabled={isPending || uploading}
          className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-4 py-2 text-sm font-bold text-white transition-colors hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {isPending && <Loader2 size={14} className="animate-spin" />}
          {isPending ? 'Saving…' : 'Save changes'}
        </button>
      </div>
    </form>
  );
}

// ---------------------------------------------------------------------------

const inputClass =
  'mt-1 block h-9 w-full rounded-md border border-slate-200 bg-white px-3 text-sm placeholder:text-slate-400 focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500 disabled:bg-slate-50';

const selectClass = inputClass;

function Card({
  title,
  hint,
  children,
}: {
  title: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5">
      <h2 className="text-[10px] font-bold uppercase tracking-widest text-slate-500">
        {title}
      </h2>
      {hint && <p className="mt-1 text-xs leading-relaxed text-slate-500">{hint}</p>}
      <div className="mt-3">{children}</div>
    </section>
  );
}

function Field({
  label,
  required,
  error,
  className,
  children,
}: {
  label: string;
  required?: boolean;
  error?: string[];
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
      {error && error.length > 0 && (
        <span className="mt-1 block text-xs font-medium text-red-600">{error[0]}</span>
      )}
    </label>
  );
}
