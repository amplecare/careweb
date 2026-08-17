'use client';

/**
 * NewClientForm — three-step intake wizard.
 *
 * Step 1: personal details (name, DOB, address, photo, preferences)
 * Step 2: medical (diagnosis, conditions, GP, funding, key safe, branch)
 * Step 3: contacts (≥1 row, exactly one NOK)
 *
 * Draft is autosaved to localStorage as the user types so a refresh doesn't
 * wipe the form. On final submit the wizard calls the server action which
 * inserts the service_user + contacts + family_members in one go.
 */

import { useEffect, useMemo, useState, useTransition, type ChangeEvent } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Plus, Trash2, Check } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { FieldError } from '@/components/ui/field-error';
import { Select } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { createClient } from '@/lib/supabase/client';
import {
  clientStep1Schema,
  clientStep2Schema,
  type ClientStep1Input,
  type ClientStep2Input,
  type ContactInput,
  CARE_GENDER_PREFS,
  FUNDING_TYPES,
  SERVICE_USER_STATUSES,
} from '@/lib/validations/clients';
import { createClient as createClientAction } from '@/app/actions/clients';
import type { OrganisationData } from '@/lib/features/context';
import { useOrganisation } from '@/lib/features/context';

const STEPS = ['Personal', 'Medical & Care', 'Contacts'] as const;
const DRAFT_KEY = 'amplecare:new-client-draft';

interface NewClientFormProps {
  branches: Array<{ id: string; name: string; isMain: boolean }>;
  defaultBranchId: string | undefined;
}

interface DraftShape {
  step1?: Partial<ClientStep1Input>;
  step2?: Partial<ClientStep2Input>;
  contacts?: ContactInput[];
  step?: number;
}

const EMPTY_CONTACT: ContactInput = {
  fullName: '',
  relationship: null,
  phone: null,
  email: null,
  isNok: false,
  hasPortalAccess: false,
};

export function NewClientForm({ branches, defaultBranchId }: NewClientFormProps) {
  const router = useRouter();
  const { organisation } = useOrganisation();
  const [pending, startTransition] = useTransition();
  const [serverError, setServerError] = useState<string | null>(null);

  // -- Step + per-step values --------------------------------------------
  const [step, setStep] = useState(0);
  const [step1, setStep1] = useState<ClientStep1Input | null>(null);
  const [step2, setStep2] = useState<ClientStep2Input | null>(null);
  const [contacts, setContacts] = useState<ContactInput[]>([{ ...EMPTY_CONTACT, isNok: true }]);

  // -- Hydrate from localStorage on mount --------------------------------
  useEffect(() => {
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (!raw) return;
      const draft = JSON.parse(raw) as DraftShape;
      if (draft.contacts && draft.contacts.length > 0) setContacts(draft.contacts);
      if (draft.step != null) setStep(Math.min(STEPS.length - 1, Math.max(0, draft.step)));
    } catch {
      /* ignore — corrupt draft just gets ignored */
    }
  }, []);

  function persistDraft(patch: Partial<DraftShape>) {
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      const existing = raw ? (JSON.parse(raw) as DraftShape) : {};
      localStorage.setItem(
        DRAFT_KEY,
        JSON.stringify({ ...existing, ...patch }),
      );
    } catch {
      /* ignore */
    }
  }

  // -- Final submit ------------------------------------------------------
  function submitAll() {
    if (!step1 || !step2) return;
    setServerError(null);
    startTransition(async () => {
      const res = await createClientAction({
        ...step1,
        ...step2,
        contacts,
      });
      if (!res.ok) {
        setServerError(res.error);
        return;
      }
      try { localStorage.removeItem(DRAFT_KEY); } catch {}
      router.push(`/dashboard/clients/${res.data!.id}`);
    });
  }

  return (
    <div className="space-y-7">
      <Progress current={step} steps={STEPS as unknown as string[]} />

      <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-7">
        {step === 0 && (
          <Step1
            initial={step1}
            organisation={organisation}
            onSubmit={(values) => {
              setStep1(values);
              persistDraft({ step1: values, step: 1 });
              setStep(1);
            }}
          />
        )}
        {step === 1 && (
          <Step2
            initial={step2 ?? { branchId: defaultBranchId, status: 'active', fundingType: 'private', secondaryConditions: [] }}
            branches={branches}
            onBack={() => setStep(0)}
            onSubmit={(values) => {
              setStep2(values);
              persistDraft({ step2: values, step: 2 });
              setStep(2);
            }}
          />
        )}
        {step === 2 && (
          <Step3
            contacts={contacts}
            onContactsChange={(next) => {
              setContacts(next);
              persistDraft({ contacts: next });
            }}
            onBack={() => setStep(1)}
            onSubmit={submitAll}
            pending={pending}
            serverError={serverError}
          />
        )}
      </div>
    </div>
  );
}

/* ----------------------------------------------------------------------- */
/* Progress                                                                */
/* ----------------------------------------------------------------------- */

function Progress({ current, steps }: { current: number; steps: string[] }) {
  const pct = ((current + 1) / steps.length) * 100;
  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between text-xs font-medium text-slate-500">
        <span>
          Step <span className="font-bold text-teal-700">{current + 1}</span> of {steps.length}
        </span>
        <span>{steps[current]}</span>
      </div>
      <div className="h-1 rounded-full bg-slate-100 overflow-hidden">
        <div
          className="h-full bg-teal-600 transition-all duration-500"
          style={{ width: `${pct}%` }}
        />
      </div>
      <ol className="hidden sm:flex justify-between text-[10px] uppercase tracking-widest font-bold">
        {steps.map((s, i) => (
          <li
            key={s}
            className={i <= current ? 'text-teal-700' : 'text-slate-400'}
          >
            {i < current ? <Check className="inline -mt-0.5" size={11} /> : i + 1}{' '}{s}
          </li>
        ))}
      </ol>
    </div>
  );
}

/* ----------------------------------------------------------------------- */
/* Step 1 — Personal                                                       */
/* ----------------------------------------------------------------------- */

interface Step1Props {
  initial: ClientStep1Input | null;
  organisation: OrganisationData | null;
  onSubmit: (values: ClientStep1Input) => void;
}

function Step1({ initial, organisation, onSubmit }: Step1Props) {
  const {
    register,
    handleSubmit,
    formState: { errors },
    watch,
    setValue,
  } = useForm<ClientStep1Input>({
    resolver: zodResolver(clientStep1Schema),
    defaultValues:
      initial ?? {
        firstName: '',
        lastName: '',
        dob: '',
        address: '',
        phone: null,
        email: null,
        preferredCarerGender: 'no_preference',
        culturalReligiousNotes: null,
        photoUrl: null,
      },
  });

  const [photoUploading, setPhotoUploading] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const photoUrl = watch('photoUrl');

  async function handlePhoto(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !organisation) return;
    setPhotoError(null);

    if (file.size > 5 * 1024 * 1024) {
      setPhotoError('Photo must be 5 MB or smaller.');
      return;
    }
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setPhotoError('Photo must be JPG, PNG, or WEBP.');
      return;
    }

    setPhotoUploading(true);
    try {
      const supabase = createClient();
      const ext = file.name.split('.').pop()?.toLowerCase() ?? 'jpg';
      const draftId = `draft-${Date.now()}`;
      const path = `${organisation.id}/${draftId}/photo.${ext}`;

      const { error } = await supabase.storage
        .from('avatars')
        .upload(path, file, { upsert: true, contentType: file.type });
      if (error) {
        setPhotoError(error.message);
        return;
      }
      const { data } = supabase.storage.from('avatars').getPublicUrl(path);
      setValue('photoUrl', `${data.publicUrl}?t=${Date.now()}`, { shouldValidate: true });
    } finally {
      setPhotoUploading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
      <h2 className="text-lg font-bold text-slate-900">Personal details</h2>

      {/* Photo */}
      <div>
        <Label htmlFor="photo">Photo <span className="text-slate-400 font-normal">(optional)</span></Label>
        <div className="mt-1.5 flex items-center gap-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-full border border-slate-200 bg-slate-50 overflow-hidden">
            {photoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={photoUrl} alt="" className="h-full w-full object-cover" />
            ) : (
              <span className="text-[10px] text-slate-400">No photo</span>
            )}
          </div>
          <div>
            <input
              id="photo"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handlePhoto}
              disabled={photoUploading}
              className="block text-sm text-slate-700 file:mr-3 file:py-1.5 file:px-3 file:rounded-md file:border-0 file:bg-teal-600 file:text-white file:text-sm file:font-semibold file:cursor-pointer hover:file:bg-teal-700 cursor-pointer"
            />
            {photoUploading && <p className="mt-1 text-xs text-slate-500">Uploading…</p>}
            {photoError && <p className="mt-1 text-xs text-red-600">{photoError}</p>}
          </div>
        </div>
      </div>

      {/* Name */}
      <div className="grid sm:grid-cols-2 gap-3">
        <div>
          <Label htmlFor="firstName">First name</Label>
          <Input id="firstName" invalid={!!errors.firstName} {...register('firstName')} />
          <FieldError message={errors.firstName?.message} />
        </div>
        <div>
          <Label htmlFor="lastName">Last name</Label>
          <Input id="lastName" invalid={!!errors.lastName} {...register('lastName')} />
          <FieldError message={errors.lastName?.message} />
        </div>
      </div>

      <div className="grid sm:grid-cols-2 gap-3">
        <div>
          <Label htmlFor="dob">Date of birth</Label>
          <Input id="dob" type="date" invalid={!!errors.dob} {...register('dob')} />
          <FieldError message={errors.dob?.message} />
        </div>
        <div>
          <Label htmlFor="preferredCarerGender">Preferred carer gender</Label>
          <Select id="preferredCarerGender" {...register('preferredCarerGender')}>
            {CARE_GENDER_PREFS.map((g) => (
              <option key={g} value={g}>
                {g === 'no_preference' ? 'No preference' : g.charAt(0).toUpperCase() + g.slice(1)}
              </option>
            ))}
          </Select>
        </div>
      </div>

      <div>
        <Label htmlFor="address">Address</Label>
        <textarea
          id="address"
          rows={3}
          className={[
            'block w-full rounded-md border bg-white px-3 py-2 text-sm text-slate-900',
            'shadow-sm focus:outline-none focus:ring-2 focus:ring-teal-600/40',
            errors.address ? 'border-red-400' : 'border-slate-300',
          ].join(' ')}
          {...register('address')}
        />
        <FieldError message={errors.address?.message} />
      </div>

      <div className="grid sm:grid-cols-2 gap-3">
        <div>
          <Label htmlFor="phone">Phone <span className="text-slate-400 font-normal">(optional)</span></Label>
          <Input id="phone" type="tel" inputMode="tel" {...register('phone')} />
          <FieldError message={errors.phone?.message} />
        </div>
        <div>
          <Label htmlFor="email">Email <span className="text-slate-400 font-normal">(optional)</span></Label>
          <Input id="email" type="email" {...register('email')} />
          <FieldError message={errors.email?.message} />
        </div>
      </div>

      <div>
        <Label htmlFor="culturalReligiousNotes">
          Cultural &amp; religious considerations <span className="text-slate-400 font-normal">(optional)</span>
        </Label>
        <textarea
          id="culturalReligiousNotes"
          rows={3}
          className="block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm focus:outline-none focus:ring-2 focus:ring-teal-600/40"
          placeholder="Dietary needs, faith, language, anything carers should be aware of…"
          {...register('culturalReligiousNotes')}
        />
      </div>

      <div className="flex justify-end pt-2">
        <Button type="submit" size="lg">Save and continue →</Button>
      </div>
    </form>
  );
}

/* ----------------------------------------------------------------------- */
/* Step 2 — Medical & Care                                                 */
/* ----------------------------------------------------------------------- */

interface Step2Props {
  initial: Partial<ClientStep2Input>;
  branches: Array<{ id: string; name: string; isMain: boolean }>;
  onBack: () => void;
  onSubmit: (values: ClientStep2Input) => void;
}

function Step2({ initial, branches, onBack, onSubmit }: Step2Props) {
  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
  } = useForm<ClientStep2Input>({
    resolver: zodResolver(clientStep2Schema),
    defaultValues: {
      primaryDiagnosis: null,
      secondaryConditions: [],
      gpName: null,
      gpPhone: null,
      fundingType: 'private',
      keySafeCode: null,
      branchId: undefined,
      status: 'active',
      ...initial,
    },
  });

  const conditions = watch('secondaryConditions') ?? [];
  const [conditionInput, setConditionInput] = useState('');
  function addCondition() {
    const v = conditionInput.trim();
    if (!v) return;
    if (conditions.includes(v)) {
      setConditionInput('');
      return;
    }
    setValue('secondaryConditions', [...conditions, v], { shouldValidate: true });
    setConditionInput('');
  }
  function removeCondition(c: string) {
    setValue('secondaryConditions', conditions.filter((x) => x !== c), { shouldValidate: true });
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
      <h2 className="text-lg font-bold text-slate-900">Medical &amp; care</h2>

      <div>
        <Label htmlFor="primaryDiagnosis">Primary diagnosis</Label>
        <Input id="primaryDiagnosis" placeholder="e.g. Alzheimer's disease" {...register('primaryDiagnosis')} />
        <FieldError message={errors.primaryDiagnosis?.message} />
      </div>

      <div>
        <Label htmlFor="secondaryCondition">Secondary conditions</Label>
        <div className="flex gap-2">
          <Input
            id="secondaryCondition"
            value={conditionInput}
            onChange={(e) => setConditionInput(e.target.value)}
            placeholder="Type a condition and press Enter"
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                addCondition();
              }
            }}
          />
          <button
            type="button"
            onClick={addCondition}
            className="px-3 py-2 rounded-md bg-slate-900 text-white text-sm font-semibold hover:bg-teal-600"
          >
            <Plus size={14} />
          </button>
        </div>
        {conditions.length > 0 && (
          <ul className="mt-2 flex flex-wrap gap-1.5">
            {conditions.map((c) => (
              <li
                key={c}
                className="inline-flex items-center gap-1 bg-slate-100 text-slate-700 rounded-full pl-3 pr-1 py-0.5 text-xs font-medium"
              >
                {c}
                <button
                  type="button"
                  onClick={() => removeCondition(c)}
                  className="p-0.5 rounded-full hover:bg-slate-200"
                  aria-label={`Remove ${c}`}
                >
                  <Trash2 size={10} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="grid sm:grid-cols-2 gap-3">
        <div>
          <Label htmlFor="gpName">GP name</Label>
          <Input id="gpName" {...register('gpName')} />
        </div>
        <div>
          <Label htmlFor="gpPhone">GP phone</Label>
          <Input id="gpPhone" type="tel" inputMode="tel" {...register('gpPhone')} />
          <FieldError message={errors.gpPhone?.message} />
        </div>
      </div>

      <div className="grid sm:grid-cols-2 gap-3">
        <div>
          <Label htmlFor="fundingType">Funding type</Label>
          <Select id="fundingType" {...register('fundingType')}>
            {FUNDING_TYPES.map((f) => (
              <option key={f} value={f}>
                {f === 'self_funded' ? 'Self-funded' : f.charAt(0).toUpperCase() + f.slice(1)}
              </option>
            ))}
          </Select>
        </div>
        <div>
          <Label htmlFor="status">Status</Label>
          <Select id="status" {...register('status')}>
            {SERVICE_USER_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s === 'on_hold' ? 'On hold' : s.charAt(0).toUpperCase() + s.slice(1)}
              </option>
            ))}
          </Select>
        </div>
      </div>

      <div className="grid sm:grid-cols-2 gap-3">
        <div>
          <Label htmlFor="keySafeCode">Key safe code <span className="text-slate-400 font-normal">(optional)</span></Label>
          <Input id="keySafeCode" {...register('keySafeCode')} />
        </div>
        <div>
          <Label htmlFor="branchId">Branch</Label>
          <Select id="branchId" {...register('branchId')}>
            <option value="">— pick a branch —</option>
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}{b.isMain ? ' (Main)' : ''}
              </option>
            ))}
          </Select>
          <FieldError message={errors.branchId?.message} />
        </div>
      </div>

      <div className="flex justify-between pt-2">
        <button
          type="button"
          onClick={onBack}
          className="px-4 py-2 rounded-md text-sm font-semibold text-slate-700 border border-slate-200 bg-white hover:bg-slate-50"
        >
          ← Back
        </button>
        <Button type="submit" size="lg">Save and continue →</Button>
      </div>
    </form>
  );
}

/* ----------------------------------------------------------------------- */
/* Step 3 — Contacts                                                       */
/* ----------------------------------------------------------------------- */

interface Step3Props {
  contacts: ContactInput[];
  onContactsChange: (next: ContactInput[]) => void;
  onBack: () => void;
  onSubmit: () => void;
  pending: boolean;
  serverError: string | null;
}

function Step3({ contacts, onContactsChange, onBack, onSubmit, pending, serverError }: Step3Props) {
  // Local validation — at least one NOK, no empty names.
  const nokCount = useMemo(() => contacts.filter((c) => c.isNok).length, [contacts]);
  const blanks = useMemo(() => contacts.some((c) => !c.fullName.trim()), [contacts]);
  const valid = nokCount === 1 && !blanks;

  function update(i: number, patch: Partial<ContactInput>) {
    onContactsChange(contacts.map((c, idx) => (idx === i ? { ...c, ...patch } : c)));
  }
  function add() {
    onContactsChange([...contacts, { ...EMPTY_CONTACT }]);
  }
  function remove(i: number) {
    if (contacts.length === 1) return;
    onContactsChange(contacts.filter((_, idx) => idx !== i));
  }
  function setNok(i: number) {
    // Exactly one NOK.
    onContactsChange(contacts.map((c, idx) => ({ ...c, isNok: idx === i })));
  }

  return (
    <div className="space-y-5">
      <h2 className="text-lg font-bold text-slate-900">Contacts</h2>
      <p className="text-sm text-slate-500">
        Add at least the Next of Kin. Tick &quot;Family portal&quot; on anyone you
        want to see live updates after this client&apos;s set up.
      </p>

      <ul className="space-y-3">
        {contacts.map((c, i) => (
          <li
            key={i}
            className={[
              'rounded-2xl border p-4 space-y-3',
              c.isNok ? 'border-amber-300 bg-amber-50/40' : 'border-slate-200 bg-white',
            ].join(' ')}
          >
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold uppercase tracking-widest text-slate-500">
                Contact {i + 1}{c.isNok && ' · Next of Kin'}
              </p>
              {contacts.length > 1 && (
                <button
                  type="button"
                  onClick={() => remove(i)}
                  className="p-1.5 rounded-md text-slate-500 hover:text-red-600 hover:bg-red-50"
                  aria-label="Remove contact"
                >
                  <Trash2 size={13} />
                </button>
              )}
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <Label htmlFor={`fullName-${i}`}>Full name</Label>
                <Input
                  id={`fullName-${i}`}
                  value={c.fullName}
                  onChange={(e) => update(i, { fullName: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor={`relationship-${i}`}>Relationship</Label>
                <Input
                  id={`relationship-${i}`}
                  value={c.relationship ?? ''}
                  onChange={(e) => update(i, { relationship: e.target.value || null })}
                />
              </div>
              <div>
                <Label htmlFor={`phone-${i}`}>Phone</Label>
                <Input
                  id={`phone-${i}`}
                  type="tel"
                  inputMode="tel"
                  value={c.phone ?? ''}
                  onChange={(e) => update(i, { phone: e.target.value || null })}
                />
              </div>
              <div>
                <Label htmlFor={`email-${i}`}>Email</Label>
                <Input
                  id={`email-${i}`}
                  type="email"
                  value={c.email ?? ''}
                  onChange={(e) => update(i, { email: e.target.value || null })}
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-4 text-sm text-slate-700">
              <label className="flex items-center gap-2">
                <input
                  type="radio"
                  name="nok"
                  checked={c.isNok}
                  onChange={() => setNok(i)}
                  className="h-4 w-4 border-slate-300 text-teal-600 focus:ring-teal-600"
                />
                Next of kin
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={c.hasPortalAccess}
                  onChange={(e) => update(i, { hasPortalAccess: e.target.checked })}
                  className="h-4 w-4 rounded border-slate-300 text-teal-600 focus:ring-teal-600"
                />
                Grant family-portal access
              </label>
            </div>
          </li>
        ))}
      </ul>

      <button
        type="button"
        onClick={add}
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-teal-700 hover:text-teal-900"
      >
        <Plus size={14} />
        Add another contact
      </button>

      {!valid && (
        <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-md px-3 py-2">
          {blanks
            ? 'Every contact needs a full name.'
            : 'Mark exactly one contact as Next of Kin.'}
        </p>
      )}

      {serverError && (
        <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {serverError}
        </div>
      )}

      <div className="flex justify-between pt-2">
        <button
          type="button"
          onClick={onBack}
          className="px-4 py-2 rounded-md text-sm font-semibold text-slate-700 border border-slate-200 bg-white hover:bg-slate-50"
        >
          ← Back
        </button>
        <Button type="button" size="lg" disabled={!valid || pending} onClick={onSubmit}>
          {pending ? 'Creating client…' : 'Create client'}
        </Button>
      </div>
    </div>
  );
}
