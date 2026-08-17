'use client';

/**
 * SignupForm — agency-level signup. Provisions:
 *   - auth.users row (Supabase auth)
 *   - organisations row (the agency)
 *   - main branch (is_main_branch=true)
 *   - public.users row (the submitter as 'admin')
 *   - connect_agency_profiles row (auto-created by trigger)
 *
 * All five happen inside the `signUp` Server Action; if any step fails the
 * action hard-deletes the auth user so the next attempt isn't blocked by
 * "email already registered".
 */

import { useState, useTransition } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import Link from 'next/link';
import { signUp } from '@/app/actions/auth';
import { signUpSchema, type SignUpInput } from '@/lib/validations/auth';
import { ORG_TYPES } from '@/types/global';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { FieldError } from '@/components/ui/field-error';
import { Select } from '@/components/ui/select';

const ORG_TYPE_LABELS: Record<(typeof ORG_TYPES)[number], string> = {
  domiciliary: 'Domiciliary (home care)',
  supported_living: 'Supported living',
  both: 'Both',
};

export function SignupForm() {
  const [serverError, setServerError] = useState<string | null>(null);
  const [fieldServerErrors, setFieldServerErrors] = useState<Record<string, string[]>>({});
  const [pending, startTransition] = useTransition();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<SignUpInput>({
    resolver: zodResolver(signUpSchema),
    defaultValues: {
      organisationName: '',
      organisationType: 'domiciliary',
      organisationTier: 'basic',
      firstName: '',
      lastName: '',
      email: '',
      phone: '',
      password: '',
      confirmPassword: '',
      acceptTerms: false,
    },
  });

  const onSubmit = (values: SignUpInput) => {
    setServerError(null);
    setFieldServerErrors({});
    const data = new FormData();
    for (const [k, v] of Object.entries(values)) {
      data.set(k, typeof v === 'boolean' ? String(v) : (v as string));
    }
    startTransition(async () => {
      const res = await signUp(data);
      if (res && !res.ok) {
        setServerError(res.error);
        if (res.fieldErrors) setFieldServerErrors(res.fieldErrors);
      }
    });
  };

  // Combine client (zod) and server field errors so users see whichever fired.
  const errFor = (field: keyof SignUpInput): string | undefined =>
    errors[field]?.message ?? fieldServerErrors[field as string]?.[0];

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-7">
      {/* Section: agency */}
      <section className="space-y-4">
        <h2 className="text-xs font-semibold uppercase tracking-widest text-brand-600">
          Your agency
        </h2>

        <div>
          <Label htmlFor="organisationName">Agency name</Label>
          <Input
            id="organisationName"
            invalid={!!errFor('organisationName')}
            placeholder="Sunshine Home Care Ltd"
            {...register('organisationName')}
          />
          <FieldError message={errFor('organisationName')} />
        </div>

        <div>
          <Label htmlFor="organisationType">What type of care do you provide?</Label>
          <Select
            id="organisationType"
            invalid={!!errFor('organisationType')}
            {...register('organisationType')}
          >
            {ORG_TYPES.map((t) => (
              <option key={t} value={t}>
                {ORG_TYPE_LABELS[t]}
              </option>
            ))}
          </Select>
          <FieldError message={errFor('organisationType')} />
        </div>
      </section>

      {/* Section: you (admin user) */}
      <section className="space-y-4">
        <h2 className="text-xs font-semibold uppercase tracking-widest text-brand-600">
          You (the admin)
        </h2>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label htmlFor="firstName">First name</Label>
            <Input
              id="firstName"
              autoComplete="given-name"
              invalid={!!errFor('firstName')}
              {...register('firstName')}
            />
            <FieldError message={errFor('firstName')} />
          </div>
          <div>
            <Label htmlFor="lastName">Last name</Label>
            <Input
              id="lastName"
              autoComplete="family-name"
              invalid={!!errFor('lastName')}
              {...register('lastName')}
            />
            <FieldError message={errFor('lastName')} />
          </div>
        </div>

        <div>
          <Label htmlFor="email">Work email</Label>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            invalid={!!errFor('email')}
            placeholder="you@agency.co.uk"
            {...register('email')}
          />
          <FieldError message={errFor('email')} />
        </div>

        <div>
          <Label htmlFor="phone">Mobile / phone</Label>
          <Input
            id="phone"
            type="tel"
            autoComplete="tel"
            inputMode="tel"
            placeholder="07123 456789"
            invalid={!!errFor('phone')}
            {...register('phone')}
          />
          <FieldError message={errFor('phone')} />
        </div>

        <div>
          <Label htmlFor="password">Password</Label>
          <Input
            id="password"
            type="password"
            autoComplete="new-password"
            invalid={!!errFor('password')}
            {...register('password')}
          />
          <p className="mt-1 text-xs text-slate-500">
            Minimum 8 characters, with at least one uppercase letter and one number.
          </p>
          <FieldError message={errFor('password')} />
        </div>

        <div>
          <Label htmlFor="confirmPassword">Confirm password</Label>
          <Input
            id="confirmPassword"
            type="password"
            autoComplete="new-password"
            invalid={!!errFor('confirmPassword')}
            {...register('confirmPassword')}
          />
          <FieldError message={errFor('confirmPassword')} />
        </div>
      </section>

      <label className="flex items-start gap-3 text-sm text-slate-700">
        <input
          type="checkbox"
          className="mt-1 h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-600"
          {...register('acceptTerms')}
        />
        <span>
          I agree to the{' '}
          <Link href="/terms" className="text-brand-600 hover:underline">
            Terms of Service
          </Link>{' '}
          and{' '}
          <Link href="/privacy" className="text-brand-600 hover:underline">
            Privacy Policy
          </Link>
          .
        </span>
      </label>
      <FieldError message={errFor('acceptTerms')} />

      {serverError && (
        <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {serverError}
        </div>
      )}

      <Button type="submit" fullWidth size="lg" disabled={pending}>
        {pending ? 'Creating your agency…' : 'Start 14-day free trial'}
      </Button>
    </form>
  );
}
