import {
  staffMemberSchema,
  staffMemberUpdateSchema,
  staffMileageExpenseSchema,
  unavailabilitySchema,
} from '@/lib/validations/staff';

describe('staff validation schemas', () => {
  test('normalises a complete staff payload for create/edit forms', () => {
    const parsed = staffMemberSchema.parse({
      firstName: 'Ava',
      lastName: 'Green',
      email: 'Ava.Green@example.com',
      phone: '07123 456789',
      branchId: '',
      employeeNumber: '  HR-001  ',
      employmentType: 'bank',
      hourlyRate: '18.50',
      address: ' 12 Test Street ',
      dob: '1990-01-02',
      ownVehicle: true,
      ownCar: false,
      isActive: true,
      isArchive: false,
    });

    expect(parsed.email).toBe('ava.green@example.com');
    expect(parsed.phone).toBe('+447123456789');
    expect(parsed.branchId).toBeUndefined();
    expect(parsed.employeeNumber).toBe('HR-001');
    expect(parsed.hourlyRate).toBe(18.5);
    expect(parsed.address).toBe('12 Test Street');
    expect(parsed.dob).toBe('1990-01-02');
    expect(parsed.ownVehicle).toBe(true);
    expect(parsed.isArchive).toBe(false);
  });

  test('update schema accepts partial edits without forcing every field', () => {
    const parsed = staffMemberUpdateSchema.parse({
      lastName: 'Brown',
      isActive: false,
    });

    expect(parsed.lastName).toBe('Brown');
    expect(parsed.isActive).toBe(false);
    expect(parsed.firstName).toBeUndefined();
  });

  test('unavailability schema accepts a reason and preserves datetime fields', () => {
    const parsed = unavailabilitySchema.parse({
      carerId: '550e8400-e29b-41d4-a716-446655440000',
      reason: 'holiday',
      startDatetime: '2026-08-16T09:00:00',
      endDatetime: '2026-08-16T17:00:00',
      approvedBy: '',
    });

    expect(parsed.reason).toBe('holiday');
    expect(parsed.startDatetime).toBe('2026-08-16T09:00:00');
    expect(parsed.endDatetime).toBe('2026-08-16T17:00:00');
    expect(parsed.approvedBy).toBeUndefined();
  });

  test('mileage expense schema converts string values to numbers and keeps optional fields nullable', () => {
    const parsed = staffMileageExpenseSchema.parse({
      carerId: '550e8400-e29b-41d4-a716-446655440000',
      visitId: '',
      miles: '12.5',
      amount: '17.50',
      approvedBy: '',
      paidAt: '',
    });

    expect(parsed.miles).toBe(12.5);
    expect(parsed.amount).toBe(17.5);
    expect(parsed.visitId).toBeUndefined();
    expect(parsed.approvedBy).toBeUndefined();
    expect(parsed.paidAt).toBeNull();
  });
});
