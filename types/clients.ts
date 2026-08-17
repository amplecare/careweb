/**
 * Shape types for the client (service-user) module. Kept separate from the
 * `'use server'` actions file because Next.js disallows non-async exports
 * from server-action modules.
 */

export interface ClientListItem {
  id: string;
  first_name: string;
  last_name: string;
  dob: string | null;
  address: string | null;
  status: 'active' | 'on_hold' | 'discharged' | 'deceased';
  funding_type: 'council' | 'private' | 'nhs' | 'mixed' | 'self_funded';
  primary_diagnosis: string | null;
  photo_url: string | null;
  branch_id: string | null;
  created_at: string;
  /**
   * Tag names attached to this client. Populated by `getClients` in a
   * companion query for the current page only — absent means "not loaded",
   * an empty array means "loaded, none applied".
   */
  tags?: string[];
}

/**
 * A row from the polymorphic `tags` table, narrowed to what the UI renders.
 * `entity_type`/`entity_id` are omitted deliberately — callers always fetch
 * tags for a known entity, so carrying them around invites mismatches.
 */
export interface EntityTag {
  id: string;
  tag: string;
  created_at: string;
  created_by: string | null;
}

export interface ClientListResult {
  rows: ClientListItem[];
  total: number;
  page: number;
  pageSize: number;
}

export interface GetClientsFilters {
  search?: string;
  /** Multi-select status filter. Empty/undefined = no constraint. */
  statuses?: Array<ClientListItem['status']>;
  /** Multi-select funding-type filter. */
  fundingTypes?: Array<ClientListItem['funding_type']>;
  /** Multi-select branch filter. */
  branchIds?: string[];
  /**
   * Multi-select tag filter. A client matches if it carries ANY of these
   * tags (OR), consistent with the other multi-select dimensions. Matching
   * is case-insensitive.
   */
  tags?: string[];
  preferredCarerGender?: 'male' | 'female' | 'no_preference' | 'any';
  hasActiveCarePlan?: 'yes' | 'no' | 'any';
  /** ISO date (yyyy-mm-dd). created_at >= addedFrom. */
  addedFrom?: string;
  /** ISO date (yyyy-mm-dd). created_at <= addedTo (end-of-day). */
  addedTo?: string;
  sortBy?: 'name' | 'created' | 'status';
  sortDir?: 'asc' | 'desc';
  page?: number;
  pageSize?: number;
}

export interface ClientContact {
  id: string;
  full_name: string;
  relationship: string | null;
  phone: string | null;
  email: string | null;
  is_nok: boolean;
  has_portal_access: boolean;
}

export interface ClientFamilyMember {
  id: string;
  full_name: string;
  relationship: string | null;
  email: string | null;
  phone: string | null;
  portal_access: boolean;
  notification_preferences: Record<string, boolean>;
}

export interface ClientWithRelations {
  id: string;
  organisation_id: string;
  branch_id: string | null;
  first_name: string;
  last_name: string;
  dob: string | null;
  address: string | null;
  phone: string | null;
  email: string | null;
  gp_name: string | null;
  gp_phone: string | null;
  primary_diagnosis: string | null;
  secondary_conditions: string[];
  cultural_religious_notes: string | null;
  status: 'active' | 'on_hold' | 'discharged' | 'deceased';
  preferred_carer_gender: 'male' | 'female' | 'no_preference';
  funding_type: 'council' | 'private' | 'nhs' | 'mixed' | 'self_funded';
  key_safe_code: string | null;
  photo_url: string | null;
  created_at: string;
  contacts: ClientContact[];
  family_members: ClientFamilyMember[];
  carePlanCount: number;
  visitCount: number;
  lastVisitAt: string | null;
}

export const CLIENT_STATUS_LABELS: Record<ClientListItem['status'], string> = {
  active: 'Active',
  on_hold: 'On hold',
  discharged: 'Discharged',
  deceased: 'Deceased',
};

export const FUNDING_TYPE_LABELS: Record<ClientListItem['funding_type'], string> = {
  council: 'Council',
  private: 'Private',
  nhs: 'NHS',
  mixed: 'Mixed',
  self_funded: 'Self-funded',
};

// ---------------------------------------------------------------------------
// Documents
// ---------------------------------------------------------------------------

/** Storage buckets we accept document uploads against. */
export type DocumentBucket =
  | 'client-documents'
  | 'staff-documents'
  | 'visit-attachments'
  | 'policy-documents';

/** Document type literals — surfaced in the upload dropdown. */
export const DOCUMENT_TYPES = [
  'care_plan',
  'risk_assessment',
  'referral',
  'medical_report',
  'consent_form',
  'other',
] as const;
export type DocumentType = (typeof DOCUMENT_TYPES)[number];

export const DOCUMENT_TYPE_LABELS: Record<DocumentType, string> = {
  care_plan:       'Care plan',
  risk_assessment: 'Risk assessment',
  referral:        'Referral',
  medical_report:  'Medical report',
  consent_form:    'Consent form',
  other:           'Other',
};

/** Row shape the document UI consumes. Matches the `documents` table. */
export interface Document {
  id: string;
  organisation_id: string;
  entity_type: string;
  entity_id: string;
  document_type: DocumentType | string | null;
  /** Storage path (relative to the bucket). Signed URLs are generated on demand. */
  url: string;
  uploaded_by: string | null;
  expires_at: string | null;
  name: string | null;
  mime_type: string | null;
  size_bytes: number | null;
  created_at: string;
}

// ---------------------------------------------------------------------------
// Filters
// ---------------------------------------------------------------------------

/** Filter state for the client list / search page. Multi-select fields are
 *  arrays; an empty array means "no constraint on this dimension". */
export interface ClientFilters {
  search?: string;
  statuses?: Array<ClientListItem['status']>;
  fundingTypes?: Array<ClientListItem['funding_type']>;
  branchIds?: string[];
  tags?: string[];
  preferredCarerGender?: 'male' | 'female' | 'no_preference' | 'any';
  hasActiveCarePlan?: 'yes' | 'no' | 'any';
  addedFrom?: string;
  addedTo?: string;
}
