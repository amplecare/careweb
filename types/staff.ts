/**
 * Shape types for the Phase 3 staff & HR module.
 *
 * A "staff member" is a row in `public.users`: carers sign into the Carer App,
 * and visits, care notes and medication records already point at `users.id`
 * through `carer_id`. A separate staff table would mean two rows to keep in
 * step and an extra hop on every one of those joins.
 *
 * These are VIEW MODELS, not raw rows — camelCase, branch resolved to a name,
 * and `status` collapsed from the `is_active`/`is_archive` pair into one word
 * the UI can print. The mapping lives in `app/actions/staff.ts`; keeping it in
 * one place means a page never has to know that "archived" is two booleans.
 */

import type { Database } from '@/types/database';

export type StaffRow = Database['public']['Tables']['users']['Row'];
/** The employment record. Every carer_id in the schema references carers(id). */
export type CarerRow = Database['public']['Tables']['carers']['Row'];
export type EmploymentType = NonNullable<CarerRow['employment_type']>;
export type StaffRole = StaffRow['role'];

/** Raw child rows, exposed as-is where the UI reads snake_case columns. */
export type DbsCheck = Database['public']['Tables']['dbs_checks']['Row'];
export type RightToWorkRecord = Database['public']['Tables']['right_to_work']['Row'];
export type TrainingRecord = Database['public']['Tables']['training_records']['Row'];
export type StaffContract = Database['public']['Tables']['staff_contracts']['Row'];
export type CarerSkill = Database['public']['Tables']['carer_skills']['Row'];
export type CarerAvailability = Database['public']['Tables']['carer_availability']['Row'];
export type CarerUnavailability = Database['public']['Tables']['carer_unavailability']['Row'];
export type Supervision = Database['public']['Tables']['supervisions']['Row'];
export type SupervisionAction = Database['public']['Tables']['staff_supervision_actions']['Row'];
export type DisciplinaryRecord = Database['public']['Tables']['disciplinary_records']['Row'];
export type OnboardingChecklistItem = Database['public']['Tables']['staff_onboarding_checklists']['Row'];
export type StaffMileageExpense = Database['public']['Tables']['staff_mileage_expenses']['Row'];

/**
 * One word for what is really two booleans on the row.
 *
 *   active   — working now
 *   inactive — suspended or on long-term leave, still employed
 *   archived — left the agency; retained because their name is attached to
 *              years of visit and medication records that must stay
 *              attributable. Staff are never hard-deleted.
 */
export type StaffStatus = 'active' | 'inactive' | 'archived';

export function staffStatusOf(row: Pick<StaffRow, 'is_active' | 'is_archive'>): StaffStatus {
  if (row.is_archive) return 'archived';
  return row.is_active ? 'active' : 'inactive';
}

export const EMPLOYMENT_TYPE_LABELS: Record<EmploymentType, string> = {
  full_time: 'Full time',
  part_time: 'Part time',
  bank: 'Bank',
  self_employed: 'Self employed',
};

export const STAFF_ROLE_LABELS: Record<StaffRole, string> = {
  admin: 'Admin',
  manager: 'Manager',
  coordinator: 'Coordinator',
  carer: 'Carer',
  family: 'Family',
};

/** A row in the staff list. Deliberately flat — it renders in a table. */
export interface StaffListRow {
  id: string;
  fullName: string;
  email: string;
  phone: string | null;
  role: StaffRole;
  status: StaffStatus;
  employmentType: EmploymentType;
  branchName: string | null;
  employeeNumber: string | null;
  /** Denormalised compliance summary so the list needs no per-row queries. */
  latestDbsStatus: DbsCheck['status'] | null;
  latestDbsExpiryDate: string | null;
  trainingCount: number;
  createdAt: string;
}

export interface StaffListResult {
  rows: StaffListRow[];
  total: number;
  page: number;
  pageSize: number;
}

export interface GetStaffFilters {
  search?: string;
  roles?: StaffRole[];
  employmentTypes?: EmploymentType[];
  branchIds?: string[];
  /** Defaults to 'any' so the list shows leavers too, with a status column. */
  status?: StaffStatus | 'any';
  page?: number;
  pageSize?: number;
}

/**
 * The full HR record behind one staff member.
 *
 * `employmentType` is non-null here (defaulted on read) because the profile
 * page prints it unconditionally; a carer whose type was never set shows the
 * default rather than crashing on `.replace()` of undefined.
 */
export interface StaffProfile {
  id: string;
  fullName: string;
  firstName: string | null;
  lastName: string | null;
  email: string;
  phone: string | null;
  role: StaffRole;
  status: StaffStatus;
  /**
   * The raw pair behind `status`. The edit form binds checkboxes directly to
   * these, so it needs them unmerged — `status` is for display, these are for
   * editing.
   */
  isActive: boolean;
  isArchive: boolean;
  employmentType: EmploymentType;
  employeeNumber: string | null;
  hourlyRate: number | null;
  address: string | null;
  dob: string | null;
  employmentStartDate: string | null;
  nationalInsuranceNo: string | null;
  emergencyContactName: string | null;
  emergencyContactPhone: string | null;
  ownVehicle: boolean;
  ownCar: boolean;
  notes: string | null;
  branchId: string | null;
  branchName: string | null;

  skills: CarerSkill[];
  dbsChecks: DbsCheck[];
  rightToWork: RightToWorkRecord[];
  contracts: StaffContract[];
  trainingRecords: TrainingRecord[];
  availability: CarerAvailability[];
  unavailability: CarerUnavailability[];
  mileageExpenses: StaffMileageExpense[];
  supervisions: Supervision[];
  supervisionActions: SupervisionAction[];
  onboarding: OnboardingChecklistItem[];
  /** Empty for anyone below admin — the count itself would leak information. */
  disciplinary: DisciplinaryRecord[];
}
