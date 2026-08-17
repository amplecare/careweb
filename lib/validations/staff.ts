/**
 * Validation for the Phase 3 staff & HR module.
 *
 * Every schema here is consumed by a form that posts `FormData` to a
 * `*FromForm` server action, so the rules are written to be forgiving about
 * how a browser serialises things: empty selects arrive as `''` rather than
 * undefined, unchecked boxes are absent entirely, and numbers arrive as
 * strings. Each field normalises that on the way in, so the actions can map
 * straight to columns without defensive coercion.
 *
 * `''  -> undefined` for optional foreign keys (an unset <select>), and
 * `'' -> null` for nullable value columns, so "left blank" reaches Postgres as
 * NULL rather than as an empty string that fails a uuid or date cast.
 */

import { z } from 'zod';

// ---------------------------------------------------------------------------
// Enum option lists — mirror the Postgres enums, re-exported for <select>s.
// ---------------------------------------------------------------------------

export const EMPLOYMENT_TYPES = ['full_time', 'part_time', 'bank', 'self_employed'] as const;
export const CONTRACT_TYPES = ['permanent', 'fixed_term', 'zero_hours', 'casual', 'agency'] as const;
export const DBS_CHECK_TYPES = ['enhanced', 'standard', 'basic'] as const;
export const DBS_STATUSES = ['pending', 'clear', 'barred', 'expired', 'renewal_in_progress'] as const;
export const SKILL_LEVELS = ['beginner', 'competent', 'advanced', 'expert'] as const;
export const UNAVAILABILITY_REASONS = ['sickness', 'holiday', 'training', 'personal', 'bereavement', 'other'] as const;
export const DISCIPLINARY_TYPES = ['verbal_warning', 'written_warning', 'final_warning', 'dismissal', 'capability', 'grievance'] as const;
export const DAY_OF_WEEK = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'] as const;

export const ASSIGNABLE_ROLES = ['admin', 'manager', 'coordinator', 'carer'] as const;

// ---------------------------------------------------------------------------
// Shared field rules
// ---------------------------------------------------------------------------

/** Matches `lib/validations/clients.ts` so a number stores identically anywhere. */
const ukPhoneOptional = z
  .string()
  .trim()
  .transform((v) => v.replace(/[\s\-().]/g, ''))
  .refine((v) => v === '' || /^(?:\+44|0044|0)\d{9,10}$/.test(v), {
    message: 'Enter a valid UK phone number',
  })
  .transform((v) =>
    v === ''
      ? null
      : v.startsWith('+44')
        ? v
        : v.startsWith('0044')
          ? '+44' + v.slice(4)
          : '+44' + v.slice(1),
  )
  .nullable()
  .optional();

/** Trimmed text that becomes null when blank. */
const nullableText = (max: number, label: string) =>
  z
    .string()
    .trim()
    .max(max, `${label} must be ${max} characters or fewer`)
    .optional()
    .transform((v) => (v ? v : null));

/** Trimmed text that becomes undefined when blank — for optional uuids. */
const optionalUuid = (message: string) =>
  z
    .string()
    .trim()
    .optional()
    .transform((v) => (v ? v : undefined))
    .refine(
      (v) => v === undefined || /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v),
      { message },
    );

/** Required uuid — the owning record a child row hangs off. */
const requiredUuid = (message: string) => z.string().trim().uuid(message);

/** A date/datetime string that becomes null when blank; format left to the input. */
const nullableDate = z
  .string()
  .trim()
  .optional()
  .transform((v) => (v ? v : null));

/** Numeric input arriving as a string from FormData. Blank becomes null. */
const nullableNumber = (label: string, min = 0, max = 1_000_000) =>
  z
    .union([z.string(), z.number()])
    .optional()
    .transform((v) => {
      if (v === undefined || v === null || v === '') return null;
      const n = typeof v === 'number' ? v : Number(v);
      return Number.isNaN(n) ? NaN : n;
    })
    .refine((v) => v === null || (!Number.isNaN(v) && v >= min && v <= max), {
      message: `${label} must be a number between ${min} and ${max}`,
    });

/**
 * Checkbox. A browser omits unchecked boxes entirely and sends `'on'` when
 * checked; the forms also send `''` for false, and react-hook-form sends real
 * booleans. All four have to mean the obvious thing.
 */
const checkbox = z
  .union([z.boolean(), z.string(), z.undefined()])
  .transform((v) => v === true || v === 'on' || v === 'true');

/** Staff must be at least 16 (UK minimum working age) and plausibly alive. */
const dobOptional = z
  .string()
  .trim()
  .optional()
  .transform((v) => (v ? v : null))
  .refine(
    (v) => {
      if (!v) return true;
      const d = new Date(v);
      if (Number.isNaN(d.getTime())) return false;
      const age = (Date.now() - d.getTime()) / (365.25 * 24 * 60 * 60 * 1000);
      return age >= 16 && age <= 100;
    },
    { message: 'Date of birth must be a real date, and the person at least 16' },
  );

// ---------------------------------------------------------------------------
// Staff member — create and update
// ---------------------------------------------------------------------------

export const staffMemberSchema = z.object({
  firstName: z.string().trim().min(1, 'First name is required').max(60),
  lastName: z.string().trim().min(1, 'Last name is required').max(60),
  email: z.string().trim().toLowerCase().email('Enter a valid email address'),
  phone: ukPhoneOptional,
  branchId: optionalUuid('Pick a branch'),
  employeeNumber: nullableText(40, 'Employee number'),
  employmentType: z.enum(EMPLOYMENT_TYPES).default('part_time'),
  hourlyRate: nullableNumber('Hourly rate', 0, 1000),
  address: nullableText(400, 'Address'),
  dob: dobOptional,
  ownVehicle: checkbox,
  ownCar: checkbox,
  isActive: checkbox,
  isArchive: checkbox,
});
export type StaffMemberInput = z.input<typeof staffMemberSchema>;
export type StaffMemberParsed = z.output<typeof staffMemberSchema>;

/**
 * Partial edit. `.partial()` on the object keeps each field's own
 * normalisation while making its presence optional, so an edit form can send
 * only what changed.
 */
export const staffMemberUpdateSchema = staffMemberSchema.partial();
export type StaffMemberUpdateInput = z.input<typeof staffMemberUpdateSchema>;

// ---------------------------------------------------------------------------
// Compliance documents
// ---------------------------------------------------------------------------

export const dbsCheckSchema = z.object({
  carerId: requiredUuid('Pick a staff member'),
  certificateNumber: nullableText(40, 'Certificate number'),
  checkType: z.enum(DBS_CHECK_TYPES).default('enhanced'),
  issuedDate: nullableDate,
  expiryDate: nullableDate,
  status: z.enum(DBS_STATUSES).default('pending'),
  documentUrl: nullableText(500, 'Document URL'),
  updateServiceEnrolled: checkbox,
});
export type DbsCheckInput = z.input<typeof dbsCheckSchema>;

export const rightToWorkSchema = z.object({
  carerId: requiredUuid('Pick a staff member'),
  documentType: z.string().trim().min(1, 'Document type is required').max(80),
  expiryDate: nullableDate,
  documentUrl: nullableText(500, 'Document URL'),
  verifiedBy: optionalUuid('Invalid verifier'),
});
export type RightToWorkInput = z.input<typeof rightToWorkSchema>;

export const trainingRecordSchema = z.object({
  carerId: requiredUuid('Pick a staff member'),
  trainingName: z.string().trim().min(1, 'Training name is required').max(120),
  provider: nullableText(120, 'Provider'),
  completedAt: nullableDate,
  expiryDate: nullableDate,
  mandatory: checkbox,
  documentUrl: nullableText(500, 'Document URL'),
});
export type TrainingRecordInput = z.input<typeof trainingRecordSchema>;

export const staffContractSchema = z.object({
  carerId: requiredUuid('Pick a staff member'),
  contractType: z.enum(CONTRACT_TYPES).default('permanent'),
  hoursPerWeek: nullableNumber('Hours per week', 0, 168),
  startDate: nullableDate,
  endDate: nullableDate,
  documentUrl: nullableText(500, 'Document URL'),
});
export type StaffContractInput = z.input<typeof staffContractSchema>;

// ---------------------------------------------------------------------------
// Skills, availability, supervision, discipline
// ---------------------------------------------------------------------------

export const carerSkillSchema = z.object({
  carerId: requiredUuid('Pick a staff member'),
  skillName: z.string().trim().min(1, 'Skill name is required').max(80),
  skillLevel: z.enum(SKILL_LEVELS).default('competent'),
  verified: checkbox,
  verifiedBy: optionalUuid('Invalid verifier'),
});
export type CarerSkillInput = z.input<typeof carerSkillSchema>;

export const availabilitySchema = z
  .object({
    carerId: requiredUuid('Pick a staff member'),
    dayOfWeek: z.enum(DAY_OF_WEEK, { errorMap: () => ({ message: 'Pick a day' }) }),
    startTime: z.string().trim().min(1, 'Start time is required'),
    endTime: z.string().trim().min(1, 'End time is required'),
    effectiveFrom: nullableDate,
  })
  // A window that ends before it starts would silently never match a visit.
  .refine((v) => v.endTime > v.startTime, {
    message: 'End time must be after the start time',
    path: ['endTime'],
  });
export type AvailabilityInput = z.input<typeof availabilitySchema>;

export const unavailabilitySchema = z
  .object({
    carerId: requiredUuid('Pick a staff member'),
    reason: z.enum(UNAVAILABILITY_REASONS, { errorMap: () => ({ message: 'Pick a reason' }) }),
    startDatetime: z.string().trim().min(1, 'Start is required'),
    endDatetime: z.string().trim().min(1, 'End is required'),
    approvedBy: optionalUuid('Invalid approver'),
  })
  .refine((v) => new Date(v.endDatetime) > new Date(v.startDatetime), {
    message: 'End must be after the start',
    path: ['endDatetime'],
  });
export type UnavailabilityInput = z.input<typeof unavailabilitySchema>;

export const supervisionSchema = z.object({
  carerId: requiredUuid('Pick a staff member'),
  supervisorId: optionalUuid('Invalid supervisor'),
  conductedAt: nullableDate,
  notes: nullableText(4000, 'Notes'),
  nextDueAt: nullableDate,
  signedAt: nullableDate,
});
export type SupervisionInput = z.input<typeof supervisionSchema>;

export const supervisionActionSchema = z.object({
  supervisionId: requiredUuid('Pick a supervision'),
  actionAgreed: z.string().trim().min(1, 'Describe the action agreed').max(1000),
  dueDate: nullableDate,
  completedAt: nullableDate,
});
export type SupervisionActionInput = z.input<typeof supervisionActionSchema>;

export const disciplinaryRecordSchema = z.object({
  carerId: requiredUuid('Pick a staff member'),
  type: z.enum(DISCIPLINARY_TYPES, { errorMap: () => ({ message: 'Pick a type' }) }),
  date: nullableDate,
  outcome: nullableText(2000, 'Outcome'),
  reviewedBy: optionalUuid('Invalid reviewer'),
  // Defaults to confidential: the safer failure mode for HR data is to hide
  // it from too many people rather than expose it to too many.
  confidential: z
    .union([z.boolean(), z.string(), z.undefined()])
    .transform((v) => (v === undefined ? true : v === true || v === 'on' || v === 'true')),
});
export type DisciplinaryRecordInput = z.input<typeof disciplinaryRecordSchema>;

export const staffOnboardingChecklistItemSchema = z.object({
  carerId: requiredUuid('Pick a staff member'),
  item: z.string().trim().min(1, 'Describe the checklist item').max(200),
  completedAt: nullableDate,
  completedBy: optionalUuid('Invalid user'),
});
export type StaffOnboardingChecklistItemInput = z.input<typeof staffOnboardingChecklistItemSchema>;

export const staffMileageExpenseSchema = z.object({
  carerId: requiredUuid('Pick a staff member'),
  visitId: optionalUuid('Invalid visit'),
  miles: nullableNumber('Miles', 0, 10_000),
  amount: nullableNumber('Amount', 0, 100_000),
  approvedBy: optionalUuid('Invalid approver'),
  paidAt: nullableDate,
});
export type StaffMileageExpenseInput = z.input<typeof staffMileageExpenseSchema>;
