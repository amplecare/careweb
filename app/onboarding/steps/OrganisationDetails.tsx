'use client';

/**
 * Step 1 — Organisation details.
 *
 * Captures the bits we'll need to render the org's banner everywhere else:
 * legal name, care type, optional CQC location ID, phone, full address, and
 * a logo. Logo uploads go straight to the public `avatars` bucket from the
 * browser using the user's session — RLS scopes writes to the user's org
 * (see migration 5).
 */

import { useState, useTransition, type ChangeEvent } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  organisationDetailsSchema,
  type OrganisationDetailsInput,
} from '@/lib/validations/onboarding';
import { ORG_TYPES } from '@/types/global';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { FieldError } from '@/components/ui/field-error';
import { Select } from '@/components/ui/select';
import { createClient } from '@/lib/supabase/client';
import type { AuthActionResult } from '@/types/auth';

const ORG_TYPE_LABELS: Record<(typeof ORG_TYPES)[number], string> = {
  domiciliary: 'Domiciliary (home care)',
  supported_living: 'Supported living',
  both: 'Both',
};

interface Initial {
  id: string;
  name: string;
  orgType: 'domiciliary' | 'supported_living' | 'both';
  cqcLocationId: string;
  phone: string;
  email: string;
  address: string;
  logoUrl: string | null;
}

interface Props {
  initial: Initial;
  onSubmit: (formData: FormData) => Promise<AuthActionResult>;
}

export function OrganisationDetails({ initial, onSubmit }: Props) {
  const [pending, startTransition] = useTransition();
  const [logoUrl, setLogoUrl] = useState<string | null>(initial.logoUrl);
  const [logoUploading, setLogoUploading] = useState(false);
  const [logoError, setLogoError] = useState<string | null>(null);
  const [fieldServerErrors, setFieldServerErrors] = useState<Record<string, string[]>>({});

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<OrganisationDetailsInput>({
    resolver: zodResolver(organisationDetailsSchema),
    defaultValues: {
      name: initial.name,
      orgType: initial.orgType,
      cqcLocationId: initial.cqcLocationId,
      phone: initial.phone,
      address: initial.address,
      logoUrl: initial.logoUrl ?? '',
    },
  });

  async function handleLogoChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setLogoError(null);

    if (file.size > 5 * 1024 * 1024) {
      setLogoError('Logo must be 5 MB or smaller.');
      return;
    }
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setLogoError('Logo must be a PNG, JPG, or WEBP.');
      return;
    }

    setLogoUploading(true);
    try {
      const supabase = createClient();
      const ext = file.name.split('.').pop()?.toLowerCase() ?? 'png';
      // Path convention: <org_id>/<org_id>/logo.<ext> (entity_id = org id
      // since the logo belongs to the org itself).
      const path = `${initial.id}/${initial.id}/logo.${ext}`;

      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(path, file, { upsert: true, contentType: file.type });

      if (uploadError) {
        setLogoError(uploadError.message);
        return;
      }

      const { data } = supabase.storage.from('avatars').getPublicUrl(path);
      // Cache-bust so the user sees their new logo immediately.
      const busted = `${data.publicUrl}?t=${Date.now()}`;
      setLogoUrl(busted);
    } catch (err) {
      setLogoError(err instanceof Error ? err.message : 'Logo upload failed');
    } finally {
      setLogoUploading(false);
    }
  }

  const onValid = (values: OrganisationDetailsInput) => {
    setFieldServerErrors({});
    const data = new FormData();
    data.set('name', values.name);
    data.set('orgType', values.orgType);
    data.set('cqcLocationId', values.cqcLocationId ?? '');
    data.set('phone', values.phone);
    data.set('address', values.address);
    if (logoUrl) data.set('logoUrl', logoUrl);

    startTransition(async () => {
      const res = await onSubmit(data);
      if (res && !res.ok && res.fieldErrors) setFieldServerErrors(res.fieldErrors);
    });
  };

  const errFor = (field: keyof OrganisationDetailsInput): string | undefined =>
    errors[field]?.message ?? fieldServerErrors[field as string]?.[0];

  return (
    <form onSubmit={handleSubmit(onValid)} noValidate className="space-y-6">
      <header className="space-y-1">
        <h2 className="text-xl font-bold text-slate-900">About your agency</h2>
        <p className="text-sm text-slate-500">
          Used on invoices, family-portal pages, and your Homecareconnect listing.
        </p>
      </header>

      <div>
        <Label htmlFor="name">Agency legal name</Label>
        <Input id="name" invalid={!!errFor('name')} {...register('name')} />
        <FieldError message={errFor('name')} />
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        <div>
          <Label htmlFor="orgType">Type of care</Label>
          <Select id="orgType" invalid={!!errFor('orgType')} {...register('orgType')}>
            {ORG_TYPES.map((t) => (
              <option key={t} value={t}>{ORG_TYPE_LABELS[t]}</option>
            ))}
          </Select>
          <FieldError message={errFor('orgType')} />
        </div>
        <div>
          <Label htmlFor="cqcLocationId">
            CQC location ID
            <span className="ml-1 text-slate-400 font-normal">(optional)</span>
          </Label>
          <Input
            id="cqcLocationId"
            placeholder="1-1234567890"
            invalid={!!errFor('cqcLocationId')}
            {...register('cqcLocationId')}
          />
          <FieldError message={errFor('cqcLocationId')} />
        </div>
      </div>

      <div>
        <Label htmlFor="phone">Main phone</Label>
        <Input
          id="phone"
          type="tel"
          inputMode="tel"
          placeholder="07123 456789"
          invalid={!!errFor('phone')}
          {...register('phone')}
        />
        <FieldError message={errFor('phone')} />
      </div>

      <div>
        <Label htmlFor="address">Registered address</Label>
        <textarea
          id="address"
          rows={3}
          className={[
            'block w-full rounded-md border bg-white px-3 py-2 text-sm text-slate-900',
            'shadow-sm focus:outline-none focus:ring-2 focus:ring-brand-600/40',
            errFor('address') ? 'border-red-400' : 'border-slate-300',
          ].join(' ')}
          placeholder="Building, street, town, postcode"
          {...register('address')}
        />
        <FieldError message={errFor('address')} />
      </div>

      {/* Logo upload */}
      <div>
        <Label htmlFor="logo">
          Logo <span className="ml-1 text-slate-400 font-normal">(optional, PNG/JPG/WEBP, ≤5MB)</span>
        </Label>
        <div className="mt-1.5 flex items-center gap-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 overflow-hidden">
            {logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={logoUrl} alt="Agency logo" className="h-full w-full object-cover" />
            ) : (
              <span className="text-xs text-slate-400">No logo</span>
            )}
          </div>
          <div className="flex-1">
            <input
              id="logo"
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleLogoChange}
              disabled={logoUploading}
              className="block text-sm text-slate-700 file:mr-3 file:py-1.5 file:px-3 file:rounded-md file:border-0 file:bg-teal-600 file:text-white file:text-sm file:font-semibold file:cursor-pointer hover:file:bg-teal-700 cursor-pointer"
            />
            {logoUploading && <p className="mt-1 text-xs text-slate-500">Uploading…</p>}
            {logoError && <p className="mt-1 text-xs text-red-600">{logoError}</p>}
          </div>
        </div>
      </div>

      <div className="pt-2 flex justify-end">
        <Button type="submit" size="lg" disabled={pending || logoUploading}>
          {pending ? 'Saving…' : 'Save and continue →'}
        </Button>
      </div>
    </form>
  );
}
