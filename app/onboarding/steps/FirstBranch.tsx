'use client';

/**
 * Step 2 — First branch.
 *
 * Every agency starts with one `is_main_branch=true` row (created during
 * signup). This step lets the user rename it (default: "Main branch"), set
 * the address, and confirm the phone. `is_main_branch` is locked to true —
 * additional branches are added later from the Settings module.
 */

import { useState, useTransition } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  firstBranchSchema,
  type FirstBranchInput,
} from '@/lib/validations/onboarding';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { FieldError } from '@/components/ui/field-error';
import type { AuthActionResult } from '@/types/auth';

interface Initial {
  id: string | null;
  name: string;
  address: string;
  phone: string;
}

interface Props {
  initial: Initial;
  onSubmit: (formData: FormData) => Promise<AuthActionResult>;
}

export function FirstBranch({ initial, onSubmit }: Props) {
  const [pending, startTransition] = useTransition();
  const [fieldServerErrors, setFieldServerErrors] = useState<Record<string, string[]>>({});

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FirstBranchInput>({
    resolver: zodResolver(firstBranchSchema),
    defaultValues: {
      name: initial.name,
      address: initial.address,
      phone: initial.phone,
    },
  });

  const onValid = (values: FirstBranchInput) => {
    setFieldServerErrors({});
    const data = new FormData();
    data.set('name', values.name);
    data.set('address', values.address);
    data.set('phone', values.phone);

    startTransition(async () => {
      const res = await onSubmit(data);
      if (res && !res.ok && res.fieldErrors) setFieldServerErrors(res.fieldErrors);
    });
  };

  const errFor = (field: keyof FirstBranchInput): string | undefined =>
    errors[field]?.message ?? fieldServerErrors[field as string]?.[0];

  return (
    <form onSubmit={handleSubmit(onValid)} noValidate className="space-y-6">
      <header className="space-y-1">
        <h2 className="text-xl font-bold text-slate-900">Your main branch</h2>
        <p className="text-sm text-slate-500">
          The base your team operates from. You can add more branches later from Settings.
        </p>
      </header>

      <div>
        <Label htmlFor="name">Branch name</Label>
        <Input id="name" invalid={!!errFor('name')} {...register('name')} />
        <FieldError message={errFor('name')} />
      </div>

      <div>
        <Label htmlFor="address">Branch address</Label>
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

      <div>
        <Label htmlFor="phone">Branch phone</Label>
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

      <label className="flex items-start gap-3 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700">
        <input
          type="checkbox"
          className="mt-0.5 h-4 w-4 rounded border-slate-300 text-teal-600 focus:ring-teal-600"
          checked
          readOnly
          disabled
        />
        <span>
          <span className="font-medium text-slate-900">This is the main branch.</span>{' '}
          Locked while you have only one — additional branches are added from Settings.
        </span>
      </label>

      <div className="pt-2 flex justify-end">
        <Button type="submit" size="lg" disabled={pending}>
          {pending ? 'Saving…' : 'Save and continue →'}
        </Button>
      </div>
    </form>
  );
}
