'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import {
  CONTRACT_TYPES,
  DBS_CHECK_TYPES,
  DBS_STATUSES,
  DAY_OF_WEEK,
  DISCIPLINARY_TYPES,
  SKILL_LEVELS,
  UNAVAILABILITY_REASONS,
} from '@/lib/validations/staff';
import {
  saveAvailabilityFromForm,
  saveCarerSkillFromForm,
  saveDbsCheckFromForm,
  saveDisciplinaryRecordFromForm,
  saveMileageExpenseFromForm,
  saveRightToWorkFromForm,
  saveStaffContractFromForm,
  saveStaffOnboardingChecklistItemFromForm,
  saveSupervisionActionFromForm,
  saveSupervisionFromForm,
  saveTrainingRecordFromForm,
  saveUnavailabilityFromForm,
} from '@/app/actions/staff';

interface Props {
  carerId: string;
}

export function StaffOperationalForms({ carerId }: Props) {
  const router = useRouter();

  const [dbsError, setDbsError] = useState<string | null>(null);
  const [trainingError, setTrainingError] = useState<string | null>(null);
  const [availabilityError, setAvailabilityError] = useState<string | null>(null);
  const [unavailabilityError, setUnavailabilityError] = useState<string | null>(null);
  const [rightToWorkError, setRightToWorkError] = useState<string | null>(null);
  const [contractError, setContractError] = useState<string | null>(null);
  const [checklistError, setChecklistError] = useState<string | null>(null);
  const [supervisionError, setSupervisionError] = useState<string | null>(null);
  const [supervisionActionError, setSupervisionActionError] = useState<string | null>(null);
  const [disciplinaryError, setDisciplinaryError] = useState<string | null>(null);
  const [skillError, setSkillError] = useState<string | null>(null);
  const [mileageError, setMileageError] = useState<string | null>(null);
  const [dbsPending, startDbsTransition] = useTransition();
  const [trainingPending, startTrainingTransition] = useTransition();
  const [availabilityPending, startAvailabilityTransition] = useTransition();
  const [unavailabilityPending, startUnavailabilityTransition] = useTransition();
  const [rightToWorkPending, startRightToWorkTransition] = useTransition();
  const [contractPending, startContractTransition] = useTransition();
  const [checklistPending, startChecklistTransition] = useTransition();
  const [supervisionPending, startSupervisionTransition] = useTransition();
  const [supervisionActionPending, startSupervisionActionTransition] = useTransition();
  const [disciplinaryPending, startDisciplinaryTransition] = useTransition();
  const [skillPending, startSkillTransition] = useTransition();
  const [mileagePending, startMileageTransition] = useTransition();

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-3">
        <form
        action={(formData) => {
          setDbsError(null);
          startDbsTransition(async () => {
            const result = await saveDbsCheckFromForm(formData);
            if (!result.ok) {
              setDbsError(result.error);
              return;
            }
            router.refresh();
            (formData as FormData).forEach(() => undefined);
          });
        }}
        className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-500">DBS</h2>
        <input type="hidden" name="carerId" value={carerId} />
        <div className="mt-4 space-y-3">
          <Field label="Certificate number" name="certificateNumber" />
          <div>
            <Label htmlFor="checkType">Check type</Label>
            <Select id="checkType" name="checkType" defaultValue="enhanced">
              {DBS_CHECK_TYPES.map((value) => (
                <option key={value} value={value}>
                  {value.replace('_', ' ')}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label htmlFor="status">Status</Label>
            <Select id="status" name="status" defaultValue="pending">
              {DBS_STATUSES.map((value) => (
                <option key={value} value={value}>{value.replace('_', ' ')}</option>
              ))}
            </Select>
          </div>
          <Field label="Issued date" name="issuedDate" type="date" />
          <Field label="Expiry date" name="expiryDate" type="date" />
          <Field label="Document URL" name="documentUrl" type="url" />
          <Field label="Last checked at" name="lastCheckedAt" type="datetime-local" />
          <label className="flex items-center gap-2 text-sm text-slate-600">
            <input type="checkbox" name="updateServiceEnrolled" className="h-4 w-4" />
            Update Service enrolled
          </label>
        </div>
        {dbsError && <p className="mt-3 text-sm text-red-700">{dbsError}</p>}
        <Button type="submit" size="sm" disabled={dbsPending} className="mt-4">
          {dbsPending ? 'Saving…' : 'Save DBS'}
        </Button>
        </form>

        <form
        action={async (formData) => {
          setTrainingError(null);
          startTrainingTransition(async () => {
            const result = await saveTrainingRecordFromForm(formData);
            if (!result.ok) {
              setTrainingError(result.error);
              return;
            }
            router.refresh();
          });
        }}
        className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-500">Training</h2>
        <input type="hidden" name="carerId" value={carerId} />
        <div className="mt-4 space-y-3">
          <Field label="Training name" name="trainingName" />
          <Field label="Provider" name="provider" />
          <Field label="Completed at" name="completedAt" type="datetime-local" />
          <Field label="Expiry date" name="expiryDate" type="date" />
          <Field label="Document URL" name="documentUrl" type="url" />
          <label className="flex items-center gap-2 text-sm text-slate-600">
            <input type="checkbox" name="mandatory" className="h-4 w-4" />
            Mandatory
          </label>
        </div>
        {trainingError && <p className="mt-3 text-sm text-red-700">{trainingError}</p>}
        <Button type="submit" size="sm" disabled={trainingPending} className="mt-4">
          {trainingPending ? 'Saving…' : 'Save training'}
        </Button>
        </form>

        <form
        action={async (formData) => {
          setAvailabilityError(null);
          startAvailabilityTransition(async () => {
            const result = await saveAvailabilityFromForm(formData);
            if (!result.ok) {
              setAvailabilityError(result.error);
              return;
            }
            router.refresh();
          });
        }}
        className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-500">Availability</h2>
        <input type="hidden" name="carerId" value={carerId} />
        <div className="mt-4 space-y-3">
          <div>
            <Label htmlFor="dayOfWeek">Day</Label>
            <Select id="dayOfWeek" name="dayOfWeek" defaultValue="monday">
              {DAY_OF_WEEK.map((value) => (
                <option key={value} value={value}>{value}</option>
              ))}
            </Select>
          </div>
          <Field label="Start time" name="startTime" type="time" />
          <Field label="End time" name="endTime" type="time" />
          <Field label="Effective from" name="effectiveFrom" type="date" />
        </div>
        {availabilityError && <p className="mt-3 text-sm text-red-700">{availabilityError}</p>}
        <Button type="submit" size="sm" disabled={availabilityPending} className="mt-4">
          {availabilityPending ? 'Saving…' : 'Save availability'}
        </Button>
        </form>

        <form
          action={async (formData) => {
            setUnavailabilityError(null);
            startUnavailabilityTransition(async () => {
              const result = await saveUnavailabilityFromForm(formData);
              if (!result.ok) {
                setUnavailabilityError(result.error);
                return;
              }
              router.refresh();
            });
          }}
          className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-500">Unavailability</h2>
          <input type="hidden" name="carerId" value={carerId} />
          <div className="mt-4 space-y-3">
            <div>
              <Label htmlFor="reason">Reason</Label>
              <Select id="reason" name="reason" defaultValue="other">
                {UNAVAILABILITY_REASONS.map((value) => (
                  <option key={value} value={value}>{value.replace('_', ' ')}</option>
                ))}
              </Select>
            </div>
            <Field label="Start date/time" name="startDatetime" type="datetime-local" />
            <Field label="End date/time" name="endDatetime" type="datetime-local" />
            <Field label="Approved by" name="approvedBy" />
          </div>
          {unavailabilityError && <p className="mt-3 text-sm text-red-700">{unavailabilityError}</p>}
          <Button type="submit" size="sm" disabled={unavailabilityPending} className="mt-4">
            {unavailabilityPending ? 'Saving…' : 'Save unavailability'}
          </Button>
        </form>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <form
          action={async (formData) => {
            setRightToWorkError(null);
            startRightToWorkTransition(async () => {
              const result = await saveRightToWorkFromForm(formData);
              if (!result.ok) {
                setRightToWorkError(result.error);
                return;
              }
              router.refresh();
            });
          }}
          className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-500">Right to work</h2>
          <input type="hidden" name="carerId" value={carerId} />
          <div className="mt-4 space-y-3">
            <Field label="Document type" name="documentType" />
            <Field label="Expiry date" name="expiryDate" type="date" />
            <Field label="Verified by" name="verifiedBy" />
            <Field label="Document URL" name="documentUrl" type="url" />
          </div>
          {rightToWorkError && <p className="mt-3 text-sm text-red-700">{rightToWorkError}</p>}
          <Button type="submit" size="sm" disabled={rightToWorkPending} className="mt-4">
            {rightToWorkPending ? 'Saving…' : 'Save right to work'}
          </Button>
        </form>

        <form
          action={async (formData) => {
            setContractError(null);
            startContractTransition(async () => {
              const result = await saveStaffContractFromForm(formData);
              if (!result.ok) {
                setContractError(result.error);
                return;
              }
              router.refresh();
            });
          }}
          className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-500">Contract</h2>
          <input type="hidden" name="carerId" value={carerId} />
          <div className="mt-4 space-y-3">
            <div>
              <Label htmlFor="contractType">Contract type</Label>
              <Select id="contractType" name="contractType" defaultValue="permanent">
                {CONTRACT_TYPES.map((value) => (
                  <option key={value} value={value}>{value.replace('_', ' ')}</option>
                ))}
              </Select>
            </div>
            <Field label="Hours per week" name="hoursPerWeek" type="number" />
            <Field label="Start date" name="startDate" type="date" />
            <Field label="End date" name="endDate" type="date" />
            <Field label="Document URL" name="documentUrl" type="url" />
          </div>
          {contractError && <p className="mt-3 text-sm text-red-700">{contractError}</p>}
          <Button type="submit" size="sm" disabled={contractPending} className="mt-4">
            {contractPending ? 'Saving…' : 'Save contract'}
          </Button>
        </form>

        <form
          action={async (formData) => {
            setSkillError(null);
            startSkillTransition(async () => {
              const result = await saveCarerSkillFromForm(formData);
              if (!result.ok) {
                setSkillError(result.error);
                return;
              }
              router.refresh();
            });
          }}
          className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-500">Skills</h2>
          <input type="hidden" name="carerId" value={carerId} />
          <div className="mt-4 space-y-3">
            <Field label="Skill name" name="skillName" />
            <div>
              <Label htmlFor="skillLevel">Skill level</Label>
              <Select id="skillLevel" name="skillLevel" defaultValue="competent">
                {SKILL_LEVELS.map((value) => (
                  <option key={value} value={value}>{value}</option>
                ))}
              </Select>
            </div>
            <Field label="Verified by" name="verifiedBy" />
            <label className="flex items-center gap-2 text-sm text-slate-600">
              <input type="checkbox" name="verified" className="h-4 w-4" />
              Verified
            </label>
          </div>
          {skillError && <p className="mt-3 text-sm text-red-700">{skillError}</p>}
          <Button type="submit" size="sm" disabled={skillPending} className="mt-4">
            {skillPending ? 'Saving…' : 'Save skill'}
          </Button>
        </form>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <form
          action={async (formData) => {
            setChecklistError(null);
            startChecklistTransition(async () => {
              const result = await saveStaffOnboardingChecklistItemFromForm(formData);
              if (!result.ok) {
                setChecklistError(result.error);
                return;
              }
              router.refresh();
            });
          }}
          className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-500">Onboarding checklist</h2>
          <input type="hidden" name="carerId" value={carerId} />
          <div className="mt-4 space-y-3">
            <Field label="Checklist item" name="item" />
            <Field label="Completed at" name="completedAt" type="datetime-local" />
            <Field label="Completed by" name="completedBy" />
          </div>
          {checklistError && <p className="mt-3 text-sm text-red-700">{checklistError}</p>}
          <Button type="submit" size="sm" disabled={checklistPending} className="mt-4">
            {checklistPending ? 'Saving…' : 'Save checklist item'}
          </Button>
        </form>

        <form
          action={async (formData) => {
            setSupervisionError(null);
            startSupervisionTransition(async () => {
              const result = await saveSupervisionFromForm(formData);
              if (!result.ok) {
                setSupervisionError(result.error);
                return;
              }
              router.refresh();
            });
          }}
          className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-500">Supervision</h2>
          <input type="hidden" name="carerId" value={carerId} />
          <div className="mt-4 space-y-3">
            <Field label="Supervisor ID" name="supervisorId" />
            <Field label="Conducted at" name="conductedAt" type="datetime-local" />
            <Field label="Notes" name="notes" />
            <Field label="Next due" name="nextDueAt" type="date" />
            <Field label="Signed at" name="signedAt" type="datetime-local" />
          </div>
          {supervisionError && <p className="mt-3 text-sm text-red-700">{supervisionError}</p>}
          <Button type="submit" size="sm" disabled={supervisionPending} className="mt-4">
            {supervisionPending ? 'Saving…' : 'Save supervision'}
          </Button>
        </form>

        <form
          action={async (formData) => {
            setSupervisionActionError(null);
            startSupervisionActionTransition(async () => {
              const result = await saveSupervisionActionFromForm(formData);
              if (!result.ok) {
                setSupervisionActionError(result.error);
                return;
              }
              router.refresh();
            });
          }}
          className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-500">Supervision action</h2>
          <input type="hidden" name="carerId" value={carerId} />
          <div className="mt-4 space-y-3">
            <Field label="Supervision ID" name="supervisionId" />
            <Field label="Action agreed" name="actionAgreed" />
            <Field label="Due date" name="dueDate" type="date" />
            <Field label="Completed at" name="completedAt" type="datetime-local" />
          </div>
          {supervisionActionError && <p className="mt-3 text-sm text-red-700">{supervisionActionError}</p>}
          <Button type="submit" size="sm" disabled={supervisionActionPending} className="mt-4">
            {supervisionActionPending ? 'Saving…' : 'Save action'}
          </Button>
        </form>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <form
          action={async (formData) => {
            setDisciplinaryError(null);
            startDisciplinaryTransition(async () => {
              const result = await saveDisciplinaryRecordFromForm(formData);
              if (!result.ok) {
                setDisciplinaryError(result.error);
                return;
              }
              router.refresh();
            });
          }}
          className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-500">Disciplinary</h2>
          <input type="hidden" name="carerId" value={carerId} />
          <div className="mt-4 space-y-3">
            <div>
              <Label htmlFor="type">Type</Label>
              <Select id="type" name="type" defaultValue="verbal_warning">
                {DISCIPLINARY_TYPES.map((value) => (
                  <option key={value} value={value}>{value.replace('_', ' ')}</option>
                ))}
              </Select>
            </div>
            <Field label="Date" name="date" type="date" />
            <Field label="Outcome" name="outcome" />
            <Field label="Reviewed by" name="reviewedBy" />
            <label className="flex items-center gap-2 text-sm text-slate-600">
              <input type="checkbox" name="confidential" className="h-4 w-4" defaultChecked />
              Confidential
            </label>
          </div>
          {disciplinaryError && <p className="mt-3 text-sm text-red-700">{disciplinaryError}</p>}
          <Button type="submit" size="sm" disabled={disciplinaryPending} className="mt-4">
            {disciplinaryPending ? 'Saving…' : 'Save disciplinary record'}
          </Button>
        </form>

        <form
          action={async (formData) => {
            setMileageError(null);
            startMileageTransition(async () => {
              const result = await saveMileageExpenseFromForm(formData);
              if (!result.ok) {
                setMileageError(result.error);
                return;
              }
              router.refresh();
            });
          }}
          className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-500">Mileage</h2>
          <input type="hidden" name="carerId" value={carerId} />
          <div className="mt-4 space-y-3">
            <Field label="Visit ID" name="visitId" />
            <Field label="Miles" name="miles" type="number" step="0.1" />
            <Field label="Amount" name="amount" type="number" step="0.01" />
            <Field label="Approved by" name="approvedBy" />
            <Field label="Paid at" name="paidAt" type="datetime-local" />
          </div>
          {mileageError && <p className="mt-3 text-sm text-red-700">{mileageError}</p>}
          <Button type="submit" size="sm" disabled={mileagePending} className="mt-4">
            {mileagePending ? 'Saving…' : 'Save mileage'}
          </Button>
        </form>

        <form
          action={async (formData) => {
            setUnavailabilityError(null);
            startUnavailabilityTransition(async () => {
              const result = await saveUnavailabilityFromForm(formData);
              if (!result.ok) {
                setUnavailabilityError(result.error);
                return;
              }
              router.refresh();
            });
          }}
          className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-500">Unavailability</h2>
          <input type="hidden" name="carerId" value={carerId} />
          <div className="mt-4 space-y-3">
            <div>
              <Label htmlFor="reason">Reason</Label>
              <Select id="reason" name="reason" defaultValue="other">
                {UNAVAILABILITY_REASONS.map((value) => (
                  <option key={value} value={value}>{value.replace('_', ' ')}</option>
                ))}
              </Select>
            </div>
            <Field label="Start date/time" name="startDatetime" type="datetime-local" />
            <Field label="End date/time" name="endDatetime" type="datetime-local" />
            <Field label="Approved by" name="approvedBy" />
          </div>
          {unavailabilityError && <p className="mt-3 text-sm text-red-700">{unavailabilityError}</p>}
          <Button type="submit" size="sm" disabled={unavailabilityPending} className="mt-4">
            {unavailabilityPending ? 'Saving…' : 'Save unavailability'}
          </Button>
        </form>
      </div>
    </div>
  );
}

function Field({
  label,
  name,
  type = 'text',
  step,
}: {
  label: string;
  name: string;
  type?: string;
  step?: string;
}) {
  return (
    <div>
      <Label htmlFor={name}>{label}</Label>
      <Input id={name} name={name} type={type} step={step} />
    </div>
  );
}
