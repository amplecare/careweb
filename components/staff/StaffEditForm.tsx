'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { EMPLOYMENT_TYPES, staffMemberSchema, type StaffMemberInput } from '@/lib/validations/staff';
import { updateCarerFromForm } from '@/app/actions/staff';
import { Button } from '@/components/ui/button';
import { FieldError } from '@/components/ui/field-error';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import type { StaffProfile } from '@/types/staff';

interface BranchOption {
  id: string;
  name: string;
  isMain: boolean;
}

interface Props {
  staff: StaffProfile;
  branches: BranchOption[];
}

export function StaffEditForm({ staff, branches }: Props) {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);
  const [fieldServerErrors, setFieldServerErrors] = useState<Record<string, string[]>>({});
  const [pending, startTransition] = useTransition();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<StaffMemberInput>({
    resolver: zodResolver(staffMemberSchema),
    defaultValues: {
      firstName: staff.firstName ?? '',
      lastName: staff.lastName ?? '',
      email: staff.email,
      phone: staff.phone ?? '',
      branchId: staff.branchId ?? branches.find((branch) => branch.isMain)?.id ?? branches[0]?.id,
      employeeNumber: staff.employeeNumber ?? '',
      employmentType: staff.employmentType,
      hourlyRate: staff.hourlyRate ?? undefined,
      address: staff.address ?? '',
      dob: staff.dob ?? '',
      ownVehicle: staff.ownVehicle,
      ownCar: staff.ownCar,
      isActive: staff.isActive,
      isArchive: staff.isArchive,
    },
  });

  const errFor = (field: keyof StaffMemberInput): string | undefined =>
    errors[field]?.message ?? fieldServerErrors[field as string]?.[0];

  const onSubmit = (values: StaffMemberInput) => {
    setServerError(null);
    setFieldServerErrors({});

    const data = new FormData();
    for (const [key, value] of Object.entries(values)) {
      if (typeof value === 'boolean') data.set(key, value ? 'true' : 'false');
      else if (value != null) data.set(key, String(value));
    }

    startTransition(async () => {
      const result = await updateCarerFromForm(staff.id, data);
      if (!result.ok) {
        setServerError(result.error);
        if (result.fieldErrors) setFieldServerErrors(result.fieldErrors);
        return;
      }
      router.push(`/dashboard/staff/${staff.id}`);
      router.refresh();
    });
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
      <section className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="firstName">First name</Label>
          <Input id="firstName" invalid={!!errFor('firstName')} {...register('firstName')} />
          <FieldError message={errFor('firstName')} />
        </div>
        <div>
          <Label htmlFor="lastName">Last name</Label>
          <Input id="lastName" invalid={!!errFor('lastName')} {...register('lastName')} />
          <FieldError message={errFor('lastName')} />
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="email">Email</Label>
          <Input id="email" type="email" invalid={!!errFor('email')} {...register('email')} />
          <FieldError message={errFor('email')} />
        </div>
        <div>
          <Label htmlFor="phone">Phone</Label>
          <Input id="phone" type="tel" invalid={!!errFor('phone')} {...register('phone')} />
          <FieldError message={errFor('phone')} />
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="branchId">Branch</Label>
          <Select id="branchId" invalid={!!errFor('branchId')} {...register('branchId')}>
            <option value="">Main branch</option>
            {branches.map((branch) => (
              <option key={branch.id} value={branch.id}>
                {branch.name}{branch.isMain ? ' (main)' : ''}
              </option>
            ))}
          </Select>
          <FieldError message={errFor('branchId')} />
        </div>
        <div>
          <Label htmlFor="employeeNumber">Employee number</Label>
          <Input id="employeeNumber" invalid={!!errFor('employeeNumber')} {...register('employeeNumber')} />
          <FieldError message={errFor('employeeNumber')} />
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="employmentType">Employment type</Label>
          <Select id="employmentType" invalid={!!errFor('employmentType')} {...register('employmentType')}>
            {EMPLOYMENT_TYPES.map((employmentType) => (
              <option key={employmentType} value={employmentType}>
                {employmentType.replace('_', ' ')}
              </option>
            ))}
          </Select>
          <FieldError message={errFor('employmentType')} />
        </div>
        <div>
          <Label htmlFor="hourlyRate">Hourly rate</Label>
          <Input id="hourlyRate" type="number" step="0.01" invalid={!!errFor('hourlyRate')} {...register('hourlyRate')} />
          <FieldError message={errFor('hourlyRate')} />
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="address">Address</Label>
          <Input id="address" invalid={!!errFor('address')} {...register('address')} />
          <FieldError message={errFor('address')} />
        </div>
        <div>
          <Label htmlFor="dob">Date of birth</Label>
          <Input id="dob" type="date" invalid={!!errFor('dob')} {...register('dob')} />
          <FieldError message={errFor('dob')} />
        </div>
      </section>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="flex items-center gap-3 rounded-2xl border border-slate-200 px-4 py-3 text-sm text-slate-700">
          <input type="checkbox" className="h-4 w-4 rounded border-slate-300 text-teal-600" {...register('ownVehicle')} />
          Own vehicle
        </label>
        <label className="flex items-center gap-3 rounded-2xl border border-slate-200 px-4 py-3 text-sm text-slate-700">
          <input type="checkbox" className="h-4 w-4 rounded border-slate-300 text-teal-600" {...register('ownCar')} />
          Own car
        </label>
        <label className="flex items-center gap-3 rounded-2xl border border-slate-200 px-4 py-3 text-sm text-slate-700">
          <input type="checkbox" className="h-4 w-4 rounded border-slate-300 text-teal-600" {...register('isActive')} />
          Active
        </label>
        <label className="flex items-center gap-3 rounded-2xl border border-slate-200 px-4 py-3 text-sm text-slate-700">
          <input type="checkbox" className="h-4 w-4 rounded border-slate-300 text-teal-600" {...register('isArchive')} />
          Archived
        </label>
      </div>

      {serverError && (
        <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {serverError}
        </div>
      )}

      <div className="flex flex-col gap-3 sm:flex-row">
        <Button type="submit" disabled={pending}>
          {pending ? 'Saving…' : 'Save changes'}
        </Button>
        <Button type="button" variant="ghost" onClick={() => router.push(`/dashboard/staff/${staff.id}`)}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
