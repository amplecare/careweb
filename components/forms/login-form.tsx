'use client';

/**
 * LoginForm — react-hook-form + zod, submits to the `signIn` Server Action.
 *
 * Server-side validation is the source of truth (the action re-parses the
 * FormData with the same schema), but client-side gives instant feedback and
 * stops obviously-bad submissions from hitting the network.
 *
 * The Server Action decides where to bounce to on success:
 *   - explicit ?redirect=… param (passed through here) wins,
 *   - else /onboarding if the org hasn't filled in basic details yet,
 *   - else /dashboard.
 */

import { useState, useTransition } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import Link from 'next/link';
import { signIn } from '@/app/actions/auth';
import { signInSchema, type SignInInput } from '@/lib/validations/auth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { FieldError } from '@/components/ui/field-error';

interface LoginFormProps {
  redirect?: string;
  /** Optional banner — e.g. set when arriving at /login?reset=success. */
  notice?: string | null;
}

export function LoginForm({ redirect, notice }: LoginFormProps) {
  const [serverError, setServerError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<SignInInput>({
    resolver: zodResolver(signInSchema),
    defaultValues: { email: '', password: '', rememberMe: false },
  });

  const onSubmit = (values: SignInInput) => {
    setServerError(null);
    const data = new FormData();
    data.set('email', values.email);
    data.set('password', values.password);
    if (values.rememberMe) data.set('rememberMe', 'true');
    if (redirect) data.set('redirect', redirect);

    startTransition(async () => {
      const res = await signIn(data);
      // `signIn` redirects on success — if we got back here, something failed.
      if (res && !res.ok) setServerError(res.error);
    });
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
      {notice && (
        <div className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
          {notice}
        </div>
      )}

      <div>
        <Label htmlFor="email">Work email</Label>
        <Input
          id="email"
          type="email"
          autoComplete="email"
          placeholder="you@agency.co.uk"
          invalid={!!errors.email}
          {...register('email')}
        />
        <FieldError message={errors.email?.message} />
      </div>

      <div>
        <div className="flex items-baseline justify-between">
          <Label htmlFor="password">Password</Label>
          <Link
            href="/forgot-password"
            className="text-xs font-medium text-brand-600 hover:underline"
          >
            Forgot password?
          </Link>
        </div>
        <Input
          id="password"
          type="password"
          autoComplete="current-password"
          invalid={!!errors.password}
          {...register('password')}
        />
        <FieldError message={errors.password?.message} />
      </div>

      <label className="flex items-center gap-2.5 text-sm text-slate-700 select-none">
        <input
          type="checkbox"
          className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-600"
          {...register('rememberMe')}
        />
        Keep me signed in on this device
      </label>

      {serverError && (
        <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {serverError}
        </div>
      )}

      <Button type="submit" fullWidth size="lg" disabled={pending}>
        {pending ? 'Signing in…' : 'Sign in'}
      </Button>
    </form>
  );
}
