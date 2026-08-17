'use client';

/**
 * Step 3 — Registered manager.
 *
 * Every CQC-registered agency must have a named Registered Manager. We let
 * the admin tick "I am the RM" (no extra fields) or supply someone else's
 * details so we can send them a manager invite via Supabase Auth.
 */

import { useState, useTransition } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  registeredManagerSchema,
  type RegisteredManagerInput,
} from '@/lib/validations/onboarding';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { FieldError } from '@/components/ui/field-error';
import type { AuthActionResult } from '@/types/auth';

interface Props {
  initial: { iAmRegisteredManager: boolean; isLinked: boolean };
  currentUser: { id: string; email: string; firstName: string; lastName: string };
  onSubmit: (formData: FormData) => Promise<AuthActionResult>;
}

export function RegisteredManager({ initial, currentUser, onSubmit }: Props) {
  const [pending, startTransition] = useTransition();
  const [fieldServerErrors, setFieldServerErrors] = useState<Record<string, string[]>>({});

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<RegisteredManagerInput>({
    resolver: zodResolver(registeredManagerSchema),
    defaultValues: {
      iAmRegisteredManager: initial.iAmRegisteredManager,
      rmFirstName: '',
      rmLastName: '',
      rmEmail: '',
      rmPhone: '',
    },
  });

  const iAm = watch('iAmRegisteredManager');

  const onValid = (values: RegisteredManagerInput) => {
    setFieldServerErrors({});
    const data = new FormData();
    data.set('iAmRegisteredManager', String(values.iAmRegisteredManager));
    if (!values.iAmRegisteredManager) {
      data.set('rmFirstName', String(values.rmFirstName ?? ''));
      data.set('rmLastName', String(values.rmLastName ?? ''));
      data.set('rmEmail', String(values.rmEmail ?? ''));
      data.set('rmPhone', String(values.rmPhone ?? ''));
    }
    startTransition(async () => {
      const res = await onSubmit(data);
      if (res && !res.ok && res.fieldErrors) setFieldServerErrors(res.fieldErrors);
    });
  };

  const errFor = (field: keyof RegisteredManagerInput): string | undefined =>
    (errors as Record<string, { message?: string } | undefined>)[field]?.message ??
    fieldServerErrors[field as string]?.[0];

  return (
    <form onSubmit={handleSubmit(onValid)} noValidate className="space-y-6">
      <header className="space-y-1">
        <h2 className="text-xl font-bold text-slate-900">Registered manager</h2>
        <p className="text-sm text-slate-500">
          Required by CQC. Either you, or someone else you can invite by email.
        </p>
      </header>

      <fieldset className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <legend className="sr-only">Are you the registered manager?</legend>

        <label
          className={[
            'cursor-pointer rounded-xl border-2 p-4 transition-colors',
            iAm
              ? 'border-teal-600 bg-teal-50'
              : 'border-slate-200 bg-white hover:border-slate-300',
          ].join(' ')}
        >
          <input
            type="radio"
            value="true"
            className="sr-only"
            checked={iAm === true}
            onChange={() => setValue('iAmRegisteredManager', true, { shouldValidate: true })}
          />
          <p className="text-sm font-semibold text-slate-900">Yes, that&apos;s me</p>
          <p className="mt-1 text-xs text-slate-500">
            We&apos;ll use your account — {currentUser.email}
          </p>
        </label>

        <label
          className={[
            'cursor-pointer rounded-xl border-2 p-4 transition-colors',
            iAm === false
              ? 'border-teal-600 bg-teal-50'
              : 'border-slate-200 bg-white hover:border-slate-300',
          ].join(' ')}
        >
          <input
            type="radio"
            value="false"
            className="sr-only"
            checked={iAm === false}
            onChange={() => setValue('iAmRegisteredManager', false, { shouldValidate: true })}
          />
          <p className="text-sm font-semibold text-slate-900">Someone else</p>
          <p className="mt-1 text-xs text-slate-500">
            We&apos;ll send them a Supabase invite.
          </p>
        </label>
      </fieldset>

      {/* Hidden mirror so the value is in registered form state for zod */}
      <input type="hidden" {...register('iAmRegisteredManager')} value={iAm ? 'true' : 'false'} />

      {!iAm && (
        <div className="space-y-4 rounded-xl border border-slate-200 bg-slate-50/50 p-5">
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <Label htmlFor="rmFirstName">First name</Label>
              <Input
                id="rmFirstName"
                invalid={!!errFor('rmFirstName')}
                {...register('rmFirstName')}
              />
              <FieldError message={errFor('rmFirstName')} />
            </div>
            <div>
              <Label htmlFor="rmLastName">Last name</Label>
              <Input
                id="rmLastName"
                invalid={!!errFor('rmLastName')}
                {...register('rmLastName')}
              />
              <FieldError message={errFor('rmLastName')} />
            </div>
          </div>

          <div>
            <Label htmlFor="rmEmail">Email</Label>
            <Input
              id="rmEmail"
              type="email"
              autoComplete="off"
              invalid={!!errFor('rmEmail')}
              {...register('rmEmail')}
            />
            <FieldError message={errFor('rmEmail')} />
          </div>

          <div>
            <Label htmlFor="rmPhone">Phone</Label>
            <Input
              id="rmPhone"
              type="tel"
              inputMode="tel"
              placeholder="07123 456789"
              invalid={!!errFor('rmPhone')}
              {...register('rmPhone')}
            />
            <FieldError message={errFor('rmPhone')} />
          </div>

          <p className="text-xs text-slate-500">
            They&apos;ll receive an email invitation with a link to set their password.
          </p>
        </div>
      )}

      <div className="pt-2 flex justify-end">
        <Button type="submit" size="lg" disabled={pending}>
          {pending ? 'Saving…' : 'Save and continue →'}
        </Button>
      </div>
    </form>
  );
}
