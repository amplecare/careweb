/**
 * Database types — GENERATED. Do not edit by hand.
 *
 *   DB_PASSWORD='...' node scripts/generate-types.mjs
 *
 * Introspected directly from the live Postgres schema, so nullability,
 * defaults, enum members and array types match the database exactly. This
 * file used to be hand-maintained, which let it drift from reality — the
 * kind of bug that only shows up as a failed query at runtime.
 *
 * Re-run the generator after every migration.
 */

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export interface Database {
  public: {
    Tables: {
      ai_jobs: {
        Row: {
          id: string;
          organisation_id: string;
          job_type: 'care_plan_generation' | 'risk_assessment_generation' | 'voice_to_note' | 'compliance_monitor' | 'smart_schedule' | 'anomaly_detection' | 'family_update' | 'reporting_query' | 'invoice_anomaly' | 'wellbeing_monitor' | 'onboarding_assistant' | 'expiry_predictor';
          input_data: Json;
          status: 'pending' | 'processing' | 'complete' | 'failed';
          tokens_used: number;
          triggered_by: string | null;
          output_data: Json;
          error_message: string | null;
          created_at: string;
          completed_at: string | null;
        };
        Insert: {
          id?: string;
          organisation_id: string;
          job_type: 'care_plan_generation' | 'risk_assessment_generation' | 'voice_to_note' | 'compliance_monitor' | 'smart_schedule' | 'anomaly_detection' | 'family_update' | 'reporting_query' | 'invoice_anomaly' | 'wellbeing_monitor' | 'onboarding_assistant' | 'expiry_predictor';
          input_data?: Json;
          status?: 'pending' | 'processing' | 'complete' | 'failed';
          tokens_used?: number;
          triggered_by?: string | null;
          output_data?: Json;
          error_message?: string | null;
          created_at?: string;
          completed_at?: string | null;
        };
        Update: Partial<Database['public']['Tables']['ai_jobs']['Insert']>;
        Relationships: [];
      };
      alert_rules: {
        Row: {
          id: string;
          organisation_id: string;
          alert_type: 'late_visit' | 'missed_visit' | 'missed_medication' | 'medication_refusal' | 'safeguarding_concern' | 'dbs_expiry' | 'training_expiry' | 'right_to_work_expiry' | 'care_plan_review_due' | 'policy_acknowledgement_outstanding' | 'compliance_score_drop' | 'invoice_overdue' | 'incident_escalation' | 'ai_anomaly';
          threshold: string | null;
          escalation_chain: Json;
          active: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          organisation_id: string;
          alert_type: 'late_visit' | 'missed_visit' | 'missed_medication' | 'medication_refusal' | 'safeguarding_concern' | 'dbs_expiry' | 'training_expiry' | 'right_to_work_expiry' | 'care_plan_review_due' | 'policy_acknowledgement_outstanding' | 'compliance_score_drop' | 'invoice_overdue' | 'incident_escalation' | 'ai_anomaly';
          threshold?: string | null;
          escalation_chain?: Json;
          active?: boolean;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['alert_rules']['Insert']>;
        Relationships: [];
      };
      alerts: {
        Row: {
          id: string;
          organisation_id: string;
          entity_type: string;
          entity_id: string | null;
          alert_type: 'late_visit' | 'missed_visit' | 'missed_medication' | 'medication_refusal' | 'safeguarding_concern' | 'dbs_expiry' | 'training_expiry' | 'right_to_work_expiry' | 'care_plan_review_due' | 'policy_acknowledgement_outstanding' | 'compliance_score_drop' | 'invoice_overdue' | 'incident_escalation' | 'ai_anomaly';
          severity: 'low' | 'medium' | 'high' | 'critical';
          message: string;
          resolved: boolean;
          received_by: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          organisation_id: string;
          entity_type: string;
          entity_id?: string | null;
          alert_type: 'late_visit' | 'missed_visit' | 'missed_medication' | 'medication_refusal' | 'safeguarding_concern' | 'dbs_expiry' | 'training_expiry' | 'right_to_work_expiry' | 'care_plan_review_due' | 'policy_acknowledgement_outstanding' | 'compliance_score_drop' | 'invoice_overdue' | 'incident_escalation' | 'ai_anomaly';
          severity?: 'low' | 'medium' | 'high' | 'critical';
          message: string;
          resolved?: boolean;
          received_by?: string | null;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['alerts']['Insert']>;
        Relationships: [];
      };
      audit_logs: {
        Row: {
          id: string;
          organisation_id: string;
          user_id: string | null;
          action: string;
          entity_type: string;
          entity_id: string | null;
          ip_address: string | null;
          quantity: number | null;
          input_hash: string | null;
          output_hash: string | null;
          tokens_used: number | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          organisation_id: string;
          user_id?: string | null;
          action: string;
          entity_type: string;
          entity_id?: string | null;
          ip_address?: string | null;
          quantity?: number | null;
          input_hash?: string | null;
          output_hash?: string | null;
          tokens_used?: number | null;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['audit_logs']['Insert']>;
        Relationships: [];
      };
      behaviour_incidents: {
        Row: {
          id: string;
          organisation_id: string;
          behaviour_support_plan_id: string;
          carer_id: string | null;
          antecedent: string | null;
          response: string | null;
          outcome: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          organisation_id: string;
          behaviour_support_plan_id: string;
          carer_id?: string | null;
          antecedent?: string | null;
          response?: string | null;
          outcome?: string | null;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['behaviour_incidents']['Insert']>;
        Relationships: [];
      };
      behaviour_support_plans: {
        Row: {
          id: string;
          organisation_id: string;
          service_user_id: string;
          created_by: string | null;
          triggers: string | null;
          strategies: string | null;
          review_date: string | null;
          approved_by: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          organisation_id: string;
          service_user_id: string;
          created_by?: string | null;
          triggers?: string | null;
          strategies?: string | null;
          review_date?: string | null;
          approved_by?: string | null;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['behaviour_support_plans']['Insert']>;
        Relationships: [];
      };
      billing_rates: {
        Row: {
          id: string;
          organisation_id: string;
          rate_type: 'standard' | 'weekend' | 'bank_holiday' | 'overnight' | 'double_up' | 'mileage';
          rate_per_hour: number;
          effective_from: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          organisation_id: string;
          rate_type?: 'standard' | 'weekend' | 'bank_holiday' | 'overnight' | 'double_up' | 'mileage';
          rate_per_hour?: number;
          effective_from?: string;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['billing_rates']['Insert']>;
        Relationships: [];
      };
      branches: {
        Row: {
          id: string;
          organisation_id: string;
          name: string;
          address: string | null;
          phone: string | null;
          cqc_location_id: string | null;
          is_main_branch: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          organisation_id: string;
          name: string;
          address?: string | null;
          phone?: string | null;
          cqc_location_id?: string | null;
          is_main_branch?: boolean;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['branches']['Insert']>;
        Relationships: [];
      };
      care_plan_tasks: {
        Row: {
          id: string;
          organisation_id: string;
          care_plan_id: string;
          title: string;
          description: string | null;
          category: 'personal_care' | 'medication' | 'meal_prep' | 'domestic' | 'social' | 'mobility' | 'wellbeing' | 'other';
          frequency: string | null;
          guide_notes: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          organisation_id: string;
          care_plan_id: string;
          title: string;
          description?: string | null;
          category?: 'personal_care' | 'medication' | 'meal_prep' | 'domestic' | 'social' | 'mobility' | 'wellbeing' | 'other';
          frequency?: string | null;
          guide_notes?: number;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['care_plan_tasks']['Insert']>;
        Relationships: [];
      };
      care_plans: {
        Row: {
          id: string;
          organisation_id: string;
          service_user_id: string;
          created_by: string | null;
          version: number;
          title: string;
          summary: string | null;
          support_level: string | null;
          last_reviewed_at: string | null;
          reviewed_by: string | null;
          approved_by: string | null;
          status: 'draft' | 'active' | 'archived' | 'under_review';
          ai_generated: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          organisation_id: string;
          service_user_id: string;
          created_by?: string | null;
          version?: number;
          title: string;
          summary?: string | null;
          support_level?: string | null;
          last_reviewed_at?: string | null;
          reviewed_by?: string | null;
          approved_by?: string | null;
          status?: 'draft' | 'active' | 'archived' | 'under_review';
          ai_generated?: boolean;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['care_plans']['Insert']>;
        Relationships: [];
      };
      carer_availability: {
        Row: {
          id: string;
          organisation_id: string;
          carer_id: string;
          day_of_week: 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday' | 'saturday' | 'sunday';
          start_time: string;
          end_time: string;
          effective_from: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          organisation_id: string;
          carer_id: string;
          day_of_week: 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday' | 'saturday' | 'sunday';
          start_time: string;
          end_time: string;
          effective_from?: string;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['carer_availability']['Insert']>;
        Relationships: [];
      };
      carer_skills: {
        Row: {
          id: string;
          organisation_id: string;
          carer_id: string;
          skill_name: string;
          skill_level: 'beginner' | 'competent' | 'advanced' | 'expert';
          verified: boolean;
          verified_by: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          organisation_id: string;
          carer_id: string;
          skill_name: string;
          skill_level?: 'beginner' | 'competent' | 'advanced' | 'expert';
          verified?: boolean;
          verified_by?: string | null;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['carer_skills']['Insert']>;
        Relationships: [];
      };
      carer_unavailability: {
        Row: {
          id: string;
          organisation_id: string;
          carer_id: string;
          reason: 'sickness' | 'holiday' | 'training' | 'personal' | 'bereavement' | 'other';
          start_datetime: string;
          end_datetime: string;
          approved_by: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          organisation_id: string;
          carer_id: string;
          reason: 'sickness' | 'holiday' | 'training' | 'personal' | 'bereavement' | 'other';
          start_datetime: string;
          end_datetime: string;
          approved_by?: string | null;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['carer_unavailability']['Insert']>;
        Relationships: [];
      };
      carers: {
        Row: {
          id: string;
          user_id: string;
          organisation_id: string;
          employee_number: string | null;
          employment_type: 'full_time' | 'part_time' | 'bank' | 'self_employed';
          hourly_rate: number | null;
          address: string | null;
          dob: string | null;
          own_vehicle: boolean;
          own_car: boolean;
          created_at: string;
          employment_start_date: string | null;
          national_insurance_no: string | null;
          emergency_contact_name: string | null;
          emergency_contact_phone: string | null;
          notes: string | null;
        };
        Insert: {
          id?: string;
          user_id: string;
          organisation_id: string;
          employee_number?: string | null;
          employment_type?: 'full_time' | 'part_time' | 'bank' | 'self_employed';
          hourly_rate?: number | null;
          address?: string | null;
          dob?: string | null;
          own_vehicle?: boolean;
          own_car?: boolean;
          created_at?: string;
          employment_start_date?: string | null;
          national_insurance_no?: string | null;
          emergency_contact_name?: string | null;
          emergency_contact_phone?: string | null;
          notes?: string | null;
        };
        Update: Partial<Database['public']['Tables']['carers']['Insert']>;
        Relationships: [];
      };
      compliance_scores: {
        Row: {
          id: string;
          organisation_id: string;
          score: number;
          calculated_at: string;
          breakdown: Json;
          created_at: string;
        };
        Insert: {
          id?: string;
          organisation_id: string;
          score: number;
          calculated_at?: string;
          breakdown?: Json;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['compliance_scores']['Insert']>;
        Relationships: [];
      };
      connect_agency_profiles: {
        Row: {
          id: string;
          organisation_id: string;
          public_bio: string | null;
          specialisms: Json;
          cqc_rating: string | null;
          response_rate: number;
          verified: boolean;
          listed: boolean;
          priority_placement: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          organisation_id: string;
          public_bio?: string | null;
          specialisms?: Json;
          cqc_rating?: string | null;
          response_rate?: number;
          verified?: boolean;
          listed?: boolean;
          priority_placement?: boolean;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['connect_agency_profiles']['Insert']>;
        Relationships: [];
      };
      connect_enquiries: {
        Row: {
          id: string;
          full_name: string;
          phone: string | null;
          email: string | null;
          location: string | null;
          care_type: string | null;
          budget: string | null;
          matched_agency_id: string | null;
          status: 'new' | 'assigned' | 'contacted' | 'converted' | 'closed';
          source: 'organic' | 'paid_search' | 'paid_social' | 'social_worker' | 'hospital' | 'gp' | 'partner';
          created_at: string;
        };
        Insert: {
          id?: string;
          full_name: string;
          phone?: string | null;
          email?: string | null;
          location?: string | null;
          care_type?: string | null;
          budget?: string | null;
          matched_agency_id?: string | null;
          status?: 'new' | 'assigned' | 'contacted' | 'converted' | 'closed';
          source?: 'organic' | 'paid_search' | 'paid_social' | 'social_worker' | 'hospital' | 'gp' | 'partner';
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['connect_enquiries']['Insert']>;
        Relationships: [];
      };
      connect_lead_assignments: {
        Row: {
          id: string;
          organisation_id: string;
          enquiry_id: string;
          assigned_at: string;
          contacted_at: string | null;
          converted: boolean;
          revenue_generated: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          organisation_id: string;
          enquiry_id: string;
          assigned_at?: string;
          contacted_at?: string | null;
          converted?: boolean;
          revenue_generated?: number;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['connect_lead_assignments']['Insert']>;
        Relationships: [];
      };
      connect_referral_partners: {
        Row: {
          id: string;
          partner_name: string;
          type: 'hospital' | 'social_worker' | 'gp' | 'discharge_team' | 'community_nurse' | 'local_authority' | 'other';
          contact: string | null;
          region: string | null;
          active: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          partner_name: string;
          type?: 'hospital' | 'social_worker' | 'gp' | 'discharge_team' | 'community_nurse' | 'local_authority' | 'other';
          contact?: string | null;
          region?: string | null;
          active?: boolean;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['connect_referral_partners']['Insert']>;
        Relationships: [];
      };
      connect_reviews: {
        Row: {
          id: string;
          organisation_id: string;
          reviewer_name: string;
          rating: number;
          body: string | null;
          verified: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          organisation_id: string;
          reviewer_name: string;
          rating: number;
          body?: string | null;
          verified?: boolean;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['connect_reviews']['Insert']>;
        Relationships: [];
      };
      council_billing_rates: {
        Row: {
          id: string;
          organisation_id: string;
          council_name: string;
          care_type: string | null;
          rate_per_hour: number;
          effective_from: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          organisation_id: string;
          council_name: string;
          care_type?: string | null;
          rate_per_hour?: number;
          effective_from?: string;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['council_billing_rates']['Insert']>;
        Relationships: [];
      };
      cqc_inspection_evidence: {
        Row: {
          id: string;
          organisation_id: string;
          evidence_type: string;
          document_url: string | null;
          linked_policy_id: string | null;
          added_by: string | null;
          inspection_ready: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          organisation_id: string;
          evidence_type: string;
          document_url?: string | null;
          linked_policy_id?: string | null;
          added_by?: string | null;
          inspection_ready?: boolean;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['cqc_inspection_evidence']['Insert']>;
        Relationships: [];
      };
      credit_notes: {
        Row: {
          id: string;
          organisation_id: string;
          invoice_id: string;
          reason: string | null;
          amount: number;
          issued_by: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          organisation_id: string;
          invoice_id: string;
          reason?: string | null;
          amount?: number;
          issued_by?: string | null;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['credit_notes']['Insert']>;
        Relationships: [];
      };
      dbs_checks: {
        Row: {
          id: string;
          organisation_id: string;
          carer_id: string;
          certificate_number: string | null;
          check_type: 'enhanced' | 'standard' | 'basic';
          issued_date: string | null;
          expiry_date: string | null;
          status: 'pending' | 'clear' | 'barred' | 'expired' | 'renewal_in_progress';
          document_url: string | null;
          update_service_enrolled: boolean;
          last_checked_at: string | null;
          renewal_triggered_at: string | null;
          renewal_completed_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          organisation_id: string;
          carer_id: string;
          certificate_number?: string | null;
          check_type?: 'enhanced' | 'standard' | 'basic';
          issued_date?: string | null;
          expiry_date?: string | null;
          status?: 'pending' | 'clear' | 'barred' | 'expired' | 'renewal_in_progress';
          document_url?: string | null;
          update_service_enrolled?: boolean;
          last_checked_at?: string | null;
          renewal_triggered_at?: string | null;
          renewal_completed_at?: string | null;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['dbs_checks']['Insert']>;
        Relationships: [];
      };
      device_tokens: {
        Row: {
          id: string;
          organisation_id: string;
          user_id: string;
          token: string;
          platform: string;
          device_name: string | null;
          active: boolean;
          last_seen_at: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          organisation_id: string;
          user_id: string;
          token: string;
          platform: string;
          device_name?: string | null;
          active?: boolean;
          last_seen_at?: string;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['device_tokens']['Insert']>;
        Relationships: [];
      };
      disciplinary_records: {
        Row: {
          id: string;
          organisation_id: string;
          carer_id: string;
          type: 'verbal_warning' | 'written_warning' | 'final_warning' | 'dismissal' | 'capability' | 'grievance';
          date: string;
          outcome: string | null;
          reviewed_by: string | null;
          confidential: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          organisation_id: string;
          carer_id: string;
          type: 'verbal_warning' | 'written_warning' | 'final_warning' | 'dismissal' | 'capability' | 'grievance';
          date: string;
          outcome?: string | null;
          reviewed_by?: string | null;
          confidential?: boolean;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['disciplinary_records']['Insert']>;
        Relationships: [];
      };
      documents: {
        Row: {
          id: string;
          organisation_id: string;
          entity_type: string;
          entity_id: string;
          document_type: string | null;
          url: string;
          uploaded_by: string | null;
          expires_at: string | null;
          created_at: string;
          name: string | null;
          mime_type: string | null;
          size_bytes: number | null;
        };
        Insert: {
          id?: string;
          organisation_id: string;
          entity_type: string;
          entity_id: string;
          document_type?: string | null;
          url: string;
          uploaded_by?: string | null;
          expires_at?: string | null;
          created_at?: string;
          name?: string | null;
          mime_type?: string | null;
          size_bytes?: number | null;
        };
        Update: Partial<Database['public']['Tables']['documents']['Insert']>;
        Relationships: [];
      };
      dols_authorisations: {
        Row: {
          id: string;
          organisation_id: string;
          service_user_id: string;
          granted_by: string | null;
          start_date: string | null;
          expiry_date: string | null;
          court_order_ref: string | null;
          mca_assessment_url: string | null;
          renewal_alert_date: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          organisation_id: string;
          service_user_id: string;
          granted_by?: string | null;
          start_date?: string | null;
          expiry_date?: string | null;
          court_order_ref?: string | null;
          mca_assessment_url?: string | null;
          renewal_alert_date?: string | null;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['dols_authorisations']['Insert']>;
        Relationships: [];
      };
      escalation_logs: {
        Row: {
          id: string;
          organisation_id: string;
          alert_id: string;
          escalated_to: string | null;
          escalated_at: string;
          resolved_at: string | null;
          notes: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          organisation_id: string;
          alert_id: string;
          escalated_to?: string | null;
          escalated_at?: string;
          resolved_at?: string | null;
          notes?: string | null;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['escalation_logs']['Insert']>;
        Relationships: [];
      };
      family_members: {
        Row: {
          id: string;
          organisation_id: string;
          service_user_id: string;
          full_name: string;
          relationship: string | null;
          email: string | null;
          phone: string | null;
          portal_access: boolean;
          notification_preferences: Json;
          created_at: string;
        };
        Insert: {
          id?: string;
          organisation_id: string;
          service_user_id: string;
          full_name: string;
          relationship?: string | null;
          email?: string | null;
          phone?: string | null;
          portal_access?: boolean;
          notification_preferences?: Json;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['family_members']['Insert']>;
        Relationships: [];
      };
      family_messages: {
        Row: {
          id: string;
          organisation_id: string;
          from_id: string;
          to_id: string;
          service_user_id: string;
          message: string;
          read_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          organisation_id: string;
          from_id: string;
          to_id: string;
          service_user_id: string;
          message: string;
          read_at?: string | null;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['family_messages']['Insert']>;
        Relationships: [];
      };
      family_portal_sessions: {
        Row: {
          id: string;
          organisation_id: string;
          family_member_id: string;
          login_at: string;
          last_active: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          organisation_id: string;
          family_member_id: string;
          login_at?: string;
          last_active?: string | null;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['family_portal_sessions']['Insert']>;
        Relationships: [];
      };
      incidents: {
        Row: {
          id: string;
          organisation_id: string;
          service_user_id: string | null;
          reported_by: string | null;
          category: 'fall' | 'medication_error' | 'safeguarding' | 'near_miss' | 'complaint' | 'injury' | 'behaviour' | 'missing_person' | 'abuse' | 'pressure_sore' | 'other';
          description: string;
          is_safeguarding: boolean;
          is_reportable: boolean;
          immediate_action: string | null;
          assigned_to: string | null;
          status: 'open' | 'under_review' | 'resolved' | 'closed';
          resolved_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          organisation_id: string;
          service_user_id?: string | null;
          reported_by?: string | null;
          category: 'fall' | 'medication_error' | 'safeguarding' | 'near_miss' | 'complaint' | 'injury' | 'behaviour' | 'missing_person' | 'abuse' | 'pressure_sore' | 'other';
          description: string;
          is_safeguarding?: boolean;
          is_reportable?: boolean;
          immediate_action?: string | null;
          assigned_to?: string | null;
          status?: 'open' | 'under_review' | 'resolved' | 'closed';
          resolved_at?: string | null;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['incidents']['Insert']>;
        Relationships: [];
      };
      invoice_line_items: {
        Row: {
          id: string;
          organisation_id: string;
          invoice_id: string;
          visit_id: string | null;
          description: string;
          unit_price: number;
          quantity: number;
          line_total: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          organisation_id: string;
          invoice_id: string;
          visit_id?: string | null;
          description: string;
          unit_price?: number;
          quantity?: number;
          line_total?: number;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['invoice_line_items']['Insert']>;
        Relationships: [];
      };
      invoices: {
        Row: {
          id: string;
          organisation_id: string;
          service_user_id: string;
          invoice_number: string;
          period_start: string;
          period_end: string;
          total_amount: number;
          status: 'draft' | 'sent' | 'paid' | 'overdue' | 'cancelled';
          due_date: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          organisation_id: string;
          service_user_id: string;
          invoice_number: string;
          period_start: string;
          period_end: string;
          total_amount?: number;
          status?: 'draft' | 'sent' | 'paid' | 'overdue' | 'cancelled';
          due_date?: string | null;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['invoices']['Insert']>;
        Relationships: [];
      };
      maintenance_requests: {
        Row: {
          id: string;
          organisation_id: string;
          tenancy_id: string;
          reported_by: string | null;
          description: string;
          status: 'open' | 'in_progress' | 'resolved' | 'cancelled';
          resolved_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          organisation_id: string;
          tenancy_id: string;
          reported_by?: string | null;
          description: string;
          status?: 'open' | 'in_progress' | 'resolved' | 'cancelled';
          resolved_at?: string | null;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['maintenance_requests']['Insert']>;
        Relationships: [];
      };
      medication_administrations: {
        Row: {
          id: string;
          organisation_id: string;
          medication_id: string;
          visit_id: string | null;
          administered_at: string | null;
          scheduled_time: string | null;
          administered_by: string | null;
          outcome: 'administered' | 'refused' | 'missed' | 'not_required';
          refusal_reason: string | null;
          notes: string | null;
          witnessed_by: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          organisation_id: string;
          medication_id: string;
          visit_id?: string | null;
          administered_at?: string | null;
          scheduled_time?: string | null;
          administered_by?: string | null;
          outcome?: 'administered' | 'refused' | 'missed' | 'not_required';
          refusal_reason?: string | null;
          notes?: string | null;
          witnessed_by?: string | null;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['medication_administrations']['Insert']>;
        Relationships: [];
      };
      medication_refusals: {
        Row: {
          id: string;
          organisation_id: string;
          medication_admin_id: string;
          reason: string | null;
          carer_id: string | null;
          reported_to: string | null;
          escalated: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          organisation_id: string;
          medication_admin_id: string;
          reason?: string | null;
          carer_id?: string | null;
          reported_to?: string | null;
          escalated?: boolean;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['medication_refusals']['Insert']>;
        Relationships: [];
      };
      medication_schedules: {
        Row: {
          id: string;
          organisation_id: string;
          medication_id: string;
          time_of_day: string;
          days_of_week: Json;
          with_food: boolean;
          special_instructions: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          organisation_id: string;
          medication_id: string;
          time_of_day: string;
          days_of_week?: Json;
          with_food?: boolean;
          special_instructions?: string | null;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['medication_schedules']['Insert']>;
        Relationships: [];
      };
      medications: {
        Row: {
          id: string;
          organisation_id: string;
          service_user_id: string;
          medication_name: string;
          generic_name: string | null;
          prescribed_by: string | null;
          dose: string | null;
          route: string | null;
          form: string | null;
          is_prn: boolean;
          start_date: string | null;
          end_date: string | null;
          is_active: boolean;
          storage_instructions: string | null;
          created_at: string;
          is_controlled_drug: boolean;
          cd_schedule: number | null;
          is_covert: boolean;
          covert_authorised_on: string | null;
          covert_authorised_by: string | null;
          covert_instructions: string | null;
          is_high_risk: boolean;
        };
        Insert: {
          id?: string;
          organisation_id: string;
          service_user_id: string;
          medication_name: string;
          generic_name?: string | null;
          prescribed_by?: string | null;
          dose?: string | null;
          route?: string | null;
          form?: string | null;
          is_prn?: boolean;
          start_date?: string | null;
          end_date?: string | null;
          is_active?: boolean;
          storage_instructions?: string | null;
          created_at?: string;
          is_controlled_drug?: boolean;
          cd_schedule?: number | null;
          is_covert?: boolean;
          covert_authorised_on?: string | null;
          covert_authorised_by?: string | null;
          covert_instructions?: string | null;
          is_high_risk?: boolean;
        };
        Update: Partial<Database['public']['Tables']['medications']['Insert']>;
        Relationships: [];
      };
      notifications: {
        Row: {
          id: string;
          organisation_id: string;
          user_id: string;
          title: string;
          body: string | null;
          entity_type: string | null;
          entity_id: string | null;
          read_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          organisation_id: string;
          user_id: string;
          title: string;
          body?: string | null;
          entity_type?: string | null;
          entity_id?: string | null;
          read_at?: string | null;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['notifications']['Insert']>;
        Relationships: [];
      };
      organisations: {
        Row: {
          id: string;
          name: string;
          org_type: 'domiciliary' | 'supported_living' | 'both';
          phone: string | null;
          email: string | null;
          address: string | null;
          cqc_location_id: string | null;
          registered_manager: string | null;
          subscription_tier: 'basic' | 'business' | 'enterprise';
          trial_ends_at: string | null;
          created_at: string;
          onboarding_completed_at: string | null;
          logo_url: string | null;
        };
        Insert: {
          id?: string;
          name: string;
          org_type?: 'domiciliary' | 'supported_living' | 'both';
          phone?: string | null;
          email?: string | null;
          address?: string | null;
          cqc_location_id?: string | null;
          registered_manager?: string | null;
          subscription_tier?: 'basic' | 'business' | 'enterprise';
          trial_ends_at?: string | null;
          created_at?: string;
          onboarding_completed_at?: string | null;
          logo_url?: string | null;
        };
        Update: Partial<Database['public']['Tables']['organisations']['Insert']>;
        Relationships: [];
      };
      outcome_progress_logs: {
        Row: {
          id: string;
          organisation_id: string;
          outcome_id: string;
          noted_by: string | null;
          progress_note: string;
          evidence_url: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          organisation_id: string;
          outcome_id: string;
          noted_by?: string | null;
          progress_note: string;
          evidence_url?: string | null;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['outcome_progress_logs']['Insert']>;
        Relationships: [];
      };
      outcomes: {
        Row: {
          id: string;
          organisation_id: string;
          service_user_id: string;
          goal: string;
          target: string | null;
          review_date: string | null;
          status: 'not_started' | 'in_progress' | 'achieved' | 'paused' | 'discontinued';
          created_at: string;
        };
        Insert: {
          id?: string;
          organisation_id: string;
          service_user_id: string;
          goal: string;
          target?: string | null;
          review_date?: string | null;
          status?: 'not_started' | 'in_progress' | 'achieved' | 'paused' | 'discontinued';
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['outcomes']['Insert']>;
        Relationships: [];
      };
      payment_records: {
        Row: {
          id: string;
          organisation_id: string;
          invoice_id: string;
          amount_paid: number;
          payment_method: 'bank_transfer' | 'card' | 'direct_debit' | 'cash' | 'cheque' | 'other';
          paid_at: string;
          reference: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          organisation_id: string;
          invoice_id: string;
          amount_paid?: number;
          payment_method?: 'bank_transfer' | 'card' | 'direct_debit' | 'cash' | 'cheque' | 'other';
          paid_at?: string;
          reference?: string | null;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['payment_records']['Insert']>;
        Relationships: [];
      };
      payroll_records: {
        Row: {
          id: string;
          organisation_id: string;
          carer_id: string;
          period_start: string;
          period_end: string;
          regular_hours: number;
          overtime_hours: number;
          total_hours: number;
          mileage_pay: number;
          total_pay: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          organisation_id: string;
          carer_id: string;
          period_start: string;
          period_end: string;
          regular_hours?: number;
          overtime_hours?: number;
          total_hours?: number;
          mileage_pay?: number;
          total_pay?: number;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['payroll_records']['Insert']>;
        Relationships: [];
      };
      pharmacy_contacts: {
        Row: {
          id: string;
          organisation_id: string;
          service_user_id: string;
          pharmacy_name: string;
          phone: string | null;
          address: string | null;
          dispensing_notes: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          organisation_id: string;
          service_user_id: string;
          pharmacy_name: string;
          phone?: string | null;
          address?: string | null;
          dispensing_notes?: string | null;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['pharmacy_contacts']['Insert']>;
        Relationships: [];
      };
      policies: {
        Row: {
          id: string;
          organisation_id: string;
          title: string;
          category: string | null;
          body: string;
          version: number;
          reviewed_at: string | null;
          next_review_date: string | null;
          is_active: boolean;
          last_updated_at: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          organisation_id: string;
          title: string;
          category?: string | null;
          body: string;
          version?: number;
          reviewed_at?: string | null;
          next_review_date?: string | null;
          is_active?: boolean;
          last_updated_at?: string;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['policies']['Insert']>;
        Relationships: [];
      };
      policy_acknowledgements: {
        Row: {
          id: string;
          organisation_id: string;
          policy_id: string;
          user_id: string;
          acknowledged_at: string | null;
          is_active: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          organisation_id: string;
          policy_id: string;
          user_id: string;
          acknowledged_at?: string | null;
          is_active?: boolean;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['policy_acknowledgements']['Insert']>;
        Relationships: [];
      };
      prn_requests: {
        Row: {
          id: string;
          organisation_id: string;
          medication_id: string;
          service_user_id: string;
          requested_by: string | null;
          reason: string | null;
          administered_at: string | null;
          outcome: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          organisation_id: string;
          medication_id: string;
          service_user_id: string;
          requested_by?: string | null;
          reason?: string | null;
          administered_at?: string | null;
          outcome?: string | null;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['prn_requests']['Insert']>;
        Relationships: [];
      };
      right_to_work: {
        Row: {
          id: string;
          organisation_id: string;
          carer_id: string;
          document_type: string;
          expiry_date: string | null;
          verified_by: string | null;
          document_url: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          organisation_id: string;
          carer_id: string;
          document_type: string;
          expiry_date?: string | null;
          verified_by?: string | null;
          document_url?: string | null;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['right_to_work']['Insert']>;
        Relationships: [];
      };
      risk_assessments: {
        Row: {
          id: string;
          organisation_id: string;
          service_user_id: string;
          risk_type: 'falls' | 'environmental' | 'moving_handling' | 'coshh' | 'medication' | 'choking' | 'fire' | 'lone_working' | 'pressure_sore' | 'nutrition' | 'other';
          description: string;
          likelihood: 'rare' | 'unlikely' | 'possible' | 'likely' | 'almost_certain';
          impact: 'minor' | 'moderate' | 'major' | 'severe' | 'catastrophic';
          level: 'low' | 'medium' | 'high' | 'very_high';
          control_measures: string | null;
          reviewed_at: string | null;
          reviewed_by: string | null;
          ai_generated: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          organisation_id: string;
          service_user_id: string;
          risk_type: 'falls' | 'environmental' | 'moving_handling' | 'coshh' | 'medication' | 'choking' | 'fire' | 'lone_working' | 'pressure_sore' | 'nutrition' | 'other';
          description: string;
          likelihood: 'rare' | 'unlikely' | 'possible' | 'likely' | 'almost_certain';
          impact: 'minor' | 'moderate' | 'major' | 'severe' | 'catastrophic';
          level?: 'low' | 'medium' | 'high' | 'very_high';
          control_measures?: string | null;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          ai_generated?: boolean;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['risk_assessments']['Insert']>;
        Relationships: [];
      };
      rota_templates: {
        Row: {
          id: string;
          organisation_id: string;
          service_user_id: string;
          name: string;
          pattern: Json;
          created_by: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          organisation_id: string;
          service_user_id: string;
          name: string;
          pattern?: Json;
          created_by?: string | null;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['rota_templates']['Insert']>;
        Relationships: [];
      };
      service_user_contacts: {
        Row: {
          id: string;
          organisation_id: string;
          service_user_id: string;
          full_name: string;
          relationship: string | null;
          phone: string | null;
          email: string | null;
          is_nok: boolean;
          has_portal_access: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          organisation_id: string;
          service_user_id: string;
          full_name: string;
          relationship?: string | null;
          phone?: string | null;
          email?: string | null;
          is_nok?: boolean;
          has_portal_access?: boolean;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['service_user_contacts']['Insert']>;
        Relationships: [];
      };
      service_users: {
        Row: {
          id: string;
          organisation_id: string;
          branch_id: string | null;
          first_name: string;
          last_name: string;
          dob: string | null;
          address: string | null;
          gp_name: string | null;
          gp_phone: string | null;
          primary_diagnosis: string | null;
          status: 'active' | 'on_hold' | 'discharged' | 'deceased';
          preferred_carer_gender: 'male' | 'female' | 'no_preference';
          funding_type: 'council' | 'private' | 'nhs' | 'mixed' | 'self_funded';
          key_safe_code: string | null;
          photo_url: string | null;
          created_at: string;
          phone: string | null;
          email: string | null;
          secondary_conditions: Json;
          cultural_religious_notes: string | null;
        };
        Insert: {
          id?: string;
          organisation_id: string;
          branch_id?: string | null;
          first_name: string;
          last_name: string;
          dob?: string | null;
          address?: string | null;
          gp_name?: string | null;
          gp_phone?: string | null;
          primary_diagnosis?: string | null;
          status?: 'active' | 'on_hold' | 'discharged' | 'deceased';
          preferred_carer_gender?: 'male' | 'female' | 'no_preference';
          funding_type?: 'council' | 'private' | 'nhs' | 'mixed' | 'self_funded';
          key_safe_code?: string | null;
          photo_url?: string | null;
          created_at?: string;
          phone?: string | null;
          email?: string | null;
          secondary_conditions?: Json;
          cultural_religious_notes?: string | null;
        };
        Update: Partial<Database['public']['Tables']['service_users']['Insert']>;
        Relationships: [];
      };
      shift_swaps: {
        Row: {
          id: string;
          organisation_id: string;
          visit_id: string;
          requested_by: string;
          requested_to: string;
          status: 'pending' | 'approved' | 'rejected' | 'cancelled';
          approved_by: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          organisation_id: string;
          visit_id: string;
          requested_by: string;
          requested_to: string;
          status?: 'pending' | 'approved' | 'rejected' | 'cancelled';
          approved_by?: string | null;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['shift_swaps']['Insert']>;
        Relationships: [];
      };
      staff_contracts: {
        Row: {
          id: string;
          organisation_id: string;
          carer_id: string;
          contract_type: 'permanent' | 'fixed_term' | 'zero_hours' | 'casual' | 'agency';
          hours_per_week: number | null;
          start_date: string | null;
          end_date: string | null;
          document_url: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          organisation_id: string;
          carer_id: string;
          contract_type?: 'permanent' | 'fixed_term' | 'zero_hours' | 'casual' | 'agency';
          hours_per_week?: number | null;
          start_date?: string | null;
          end_date?: string | null;
          document_url?: string | null;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['staff_contracts']['Insert']>;
        Relationships: [];
      };
      staff_messages: {
        Row: {
          id: string;
          organisation_id: string;
          from_id: string;
          to_id: string | null;
          visit_id: string | null;
          service_user_id: string | null;
          message: string;
          is_urgent: boolean;
          read_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          organisation_id: string;
          from_id: string;
          to_id?: string | null;
          visit_id?: string | null;
          service_user_id?: string | null;
          message: string;
          is_urgent?: boolean;
          read_at?: string | null;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['staff_messages']['Insert']>;
        Relationships: [];
      };
      staff_mileage_expenses: {
        Row: {
          id: string;
          organisation_id: string;
          carer_id: string;
          visit_id: string | null;
          miles: number | null;
          amount: number | null;
          approved_by: string | null;
          paid_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          organisation_id: string;
          carer_id: string;
          visit_id?: string | null;
          miles?: number | null;
          amount?: number | null;
          approved_by?: string | null;
          paid_at?: string | null;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['staff_mileage_expenses']['Insert']>;
        Relationships: [];
      };
      staff_onboarding_checklists: {
        Row: {
          id: string;
          organisation_id: string;
          carer_id: string;
          item: string;
          completed_at: string | null;
          completed_by: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          organisation_id: string;
          carer_id: string;
          item: string;
          completed_at?: string | null;
          completed_by?: string | null;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['staff_onboarding_checklists']['Insert']>;
        Relationships: [];
      };
      staff_supervision_actions: {
        Row: {
          id: string;
          organisation_id: string;
          supervision_id: string;
          action_agreed: string;
          due_date: string | null;
          completed_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          organisation_id: string;
          supervision_id: string;
          action_agreed: string;
          due_date?: string | null;
          completed_at?: string | null;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['staff_supervision_actions']['Insert']>;
        Relationships: [];
      };
      supervisions: {
        Row: {
          id: string;
          organisation_id: string;
          carer_id: string;
          supervisor_id: string | null;
          conducted_at: string | null;
          notes: string | null;
          next_due_at: string | null;
          signed_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          organisation_id: string;
          carer_id: string;
          supervisor_id?: string | null;
          conducted_at?: string | null;
          notes?: string | null;
          next_due_at?: string | null;
          signed_at?: string | null;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['supervisions']['Insert']>;
        Relationships: [];
      };
      tags: {
        Row: {
          id: string;
          organisation_id: string;
          entity_type: string;
          entity_id: string;
          tag: string;
          created_by: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          organisation_id: string;
          entity_type: string;
          entity_id: string;
          tag: string;
          created_by?: string | null;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['tags']['Insert']>;
        Relationships: [];
      };
      tenancies: {
        Row: {
          id: string;
          organisation_id: string;
          service_user_id: string;
          property_address: string;
          rent_amount: number | null;
          tenancy_start: string | null;
          tenancy_end: string | null;
          landlord_name: string | null;
          landlord_contact: string | null;
          agreement_url: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          organisation_id: string;
          service_user_id: string;
          property_address: string;
          rent_amount?: number | null;
          tenancy_start?: string | null;
          tenancy_end?: string | null;
          landlord_name?: string | null;
          landlord_contact?: string | null;
          agreement_url?: string | null;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['tenancies']['Insert']>;
        Relationships: [];
      };
      training_records: {
        Row: {
          id: string;
          organisation_id: string;
          carer_id: string;
          training_name: string;
          provider: string | null;
          completed_at: string | null;
          expiry_date: string | null;
          mandatory: boolean;
          document_url: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          organisation_id: string;
          carer_id: string;
          training_name: string;
          provider?: string | null;
          completed_at?: string | null;
          expiry_date?: string | null;
          mandatory?: boolean;
          document_url?: string | null;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['training_records']['Insert']>;
        Relationships: [];
      };
      users: {
        Row: {
          id: string;
          organisation_id: string;
          branch_id: string | null;
          email: string;
          first_name: string | null;
          last_name: string | null;
          role: 'admin' | 'manager' | 'coordinator' | 'carer' | 'family';
          phone: string | null;
          is_active: boolean;
          is_archive: boolean;
          created_at: string;
          dnd_start: string | null;
          dnd_end: string | null;
        };
        Insert: {
          id: string;
          organisation_id: string;
          branch_id?: string | null;
          email: string;
          first_name?: string | null;
          last_name?: string | null;
          role?: 'admin' | 'manager' | 'coordinator' | 'carer' | 'family';
          phone?: string | null;
          is_active?: boolean;
          is_archive?: boolean;
          created_at?: string;
          dnd_start?: string | null;
          dnd_end?: string | null;
        };
        Update: Partial<Database['public']['Tables']['users']['Insert']>;
        Relationships: [];
      };
      visit_attachments: {
        Row: {
          id: string;
          organisation_id: string;
          visit_id: string;
          carer_id: string | null;
          file_url: string;
          file_type: string | null;
          caption: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          organisation_id: string;
          visit_id: string;
          carer_id?: string | null;
          file_url: string;
          file_type?: string | null;
          caption?: string | null;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['visit_attachments']['Insert']>;
        Relationships: [];
      };
      visit_notes: {
        Row: {
          id: string;
          organisation_id: string;
          visit_id: string;
          carer_id: string | null;
          note_text: string;
          ai_transcribed: boolean;
          concerns: Json;
          flags: Json;
          is_active: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          organisation_id: string;
          visit_id: string;
          carer_id?: string | null;
          note_text: string;
          ai_transcribed?: boolean;
          concerns?: Json;
          flags?: Json;
          is_active?: boolean;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['visit_notes']['Insert']>;
        Relationships: [];
      };
      visit_recurrences: {
        Row: {
          id: string;
          organisation_id: string;
          service_user_id: string;
          carer_id: string | null;
          pattern: 'daily' | 'weekly' | 'biweekly' | 'monthly' | 'custom';
          start_date: string;
          end_date: string | null;
          duration_mins: number;
          visit_type: 'personal_care' | 'medication' | 'domestic' | 'social' | 'night_sit' | 'waking_night' | 'other';
          effective_from: string;
          effective_to: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          organisation_id: string;
          service_user_id: string;
          carer_id?: string | null;
          pattern?: 'daily' | 'weekly' | 'biweekly' | 'monthly' | 'custom';
          start_date: string;
          end_date?: string | null;
          duration_mins?: number;
          visit_type?: 'personal_care' | 'medication' | 'domestic' | 'social' | 'night_sit' | 'waking_night' | 'other';
          effective_from?: string;
          effective_to?: string | null;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['visit_recurrences']['Insert']>;
        Relationships: [];
      };
      visit_task_completions: {
        Row: {
          id: string;
          organisation_id: string;
          visit_id: string;
          task_id: string;
          completed: boolean;
          notes: string | null;
          completed_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          organisation_id: string;
          visit_id: string;
          task_id: string;
          completed?: boolean;
          notes?: string | null;
          completed_at?: string | null;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['visit_task_completions']['Insert']>;
        Relationships: [];
      };
      visit_travel_time: {
        Row: {
          id: string;
          organisation_id: string;
          visit_id: string;
          carer_id: string | null;
          estimated_minutes: number | null;
          actual_minutes: number | null;
          distance_km: number | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          organisation_id: string;
          visit_id: string;
          carer_id?: string | null;
          estimated_minutes?: number | null;
          actual_minutes?: number | null;
          distance_km?: number | null;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['visit_travel_time']['Insert']>;
        Relationships: [];
      };
      visits: {
        Row: {
          id: string;
          organisation_id: string;
          service_user_id: string;
          carer_id: string | null;
          scheduled_start: string;
          scheduled_end: string;
          actual_start: string | null;
          actual_end: string | null;
          status: 'scheduled' | 'in_progress' | 'completed' | 'missed' | 'cancelled';
          visit_type: 'personal_care' | 'medication' | 'domestic' | 'social' | 'night_sit' | 'waking_night' | 'other';
          check_in_lat: number | null;
          check_in_lng: number | null;
          check_out_lat: number | null;
          check_out_lng: number | null;
          distance_from_client: number | null;
          cancellation_reason: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          organisation_id: string;
          service_user_id: string;
          carer_id?: string | null;
          scheduled_start: string;
          scheduled_end: string;
          actual_start?: string | null;
          actual_end?: string | null;
          status?: 'scheduled' | 'in_progress' | 'completed' | 'missed' | 'cancelled';
          visit_type?: 'personal_care' | 'medication' | 'domestic' | 'social' | 'night_sit' | 'waking_night' | 'other';
          check_in_lat?: number | null;
          check_in_lng?: number | null;
          check_out_lat?: number | null;
          check_out_lng?: number | null;
          distance_from_client?: number | null;
          cancellation_reason?: string | null;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['visits']['Insert']>;
        Relationships: [];
      };
      webhooks: {
        Row: {
          id: string;
          organisation_id: string;
          url: string;
          events_subscribed: Json;
          secret: string;
          active: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          organisation_id: string;
          url: string;
          events_subscribed?: Json;
          secret: string;
          active?: boolean;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['webhooks']['Insert']>;
        Relationships: [];
      };
      xero_sync_logs: {
        Row: {
          id: string;
          organisation_id: string;
          entity_type: string;
          entity_id: string;
          synced_at: string;
          status: 'pending' | 'success' | 'failed';
          error_message: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          organisation_id: string;
          entity_type: string;
          entity_id: string;
          synced_at?: string;
          status?: 'pending' | 'success' | 'failed';
          error_message?: string | null;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['xero_sync_logs']['Insert']>;
        Relationships: [];
      };
    };
    Views: Record<never, never>;
    Functions: {
      get_organisation_compliance_score: {
        Args: { org_id: string };
        Returns: number;
      };
      get_storage_path: {
        Args: { bucket: string; org_id: string; entity_id: string; filename: string };
        Returns: string;
      };
      get_user_organisation_id: {
        Args: Record<never, never>;
        Returns: string;
      };
    };
    Enums: {
      ai_job_status: 'pending' | 'processing' | 'complete' | 'failed';
      ai_job_type: 'care_plan_generation' | 'risk_assessment_generation' | 'voice_to_note' | 'compliance_monitor' | 'smart_schedule' | 'anomaly_detection' | 'family_update' | 'reporting_query' | 'invoice_anomaly' | 'wellbeing_monitor' | 'onboarding_assistant' | 'expiry_predictor';
      alert_severity: 'low' | 'medium' | 'high' | 'critical';
      alert_type: 'late_visit' | 'missed_visit' | 'missed_medication' | 'medication_refusal' | 'safeguarding_concern' | 'dbs_expiry' | 'training_expiry' | 'right_to_work_expiry' | 'care_plan_review_due' | 'policy_acknowledgement_outstanding' | 'compliance_score_drop' | 'invoice_overdue' | 'incident_escalation' | 'ai_anomaly';
      billing_rate_type: 'standard' | 'weekend' | 'bank_holiday' | 'overnight' | 'double_up' | 'mileage';
      care_gender_preference: 'male' | 'female' | 'no_preference';
      care_plan_status: 'draft' | 'active' | 'archived' | 'under_review';
      care_task_category: 'personal_care' | 'medication' | 'meal_prep' | 'domestic' | 'social' | 'mobility' | 'wellbeing' | 'other';
      connect_enquiry_status: 'new' | 'assigned' | 'contacted' | 'converted' | 'closed';
      connect_source: 'organic' | 'paid_search' | 'paid_social' | 'social_worker' | 'hospital' | 'gp' | 'partner';
      contract_type: 'permanent' | 'fixed_term' | 'zero_hours' | 'casual' | 'agency';
      day_of_week: 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday' | 'saturday' | 'sunday';
      dbs_check_type: 'enhanced' | 'standard' | 'basic';
      dbs_status: 'pending' | 'clear' | 'barred' | 'expired' | 'renewal_in_progress';
      disciplinary_type: 'verbal_warning' | 'written_warning' | 'final_warning' | 'dismissal' | 'capability' | 'grievance';
      employment_type: 'full_time' | 'part_time' | 'bank' | 'self_employed';
      funding_type: 'council' | 'private' | 'nhs' | 'mixed' | 'self_funded';
      incident_category: 'fall' | 'medication_error' | 'safeguarding' | 'near_miss' | 'complaint' | 'injury' | 'behaviour' | 'missing_person' | 'abuse' | 'pressure_sore' | 'other';
      incident_status: 'open' | 'under_review' | 'resolved' | 'closed';
      invoice_status: 'draft' | 'sent' | 'paid' | 'overdue' | 'cancelled';
      maintenance_status: 'open' | 'in_progress' | 'resolved' | 'cancelled';
      medication_outcome: 'administered' | 'refused' | 'missed' | 'not_required';
      org_type: 'domiciliary' | 'supported_living' | 'both';
      outcome_status: 'not_started' | 'in_progress' | 'achieved' | 'paused' | 'discontinued';
      payment_method: 'bank_transfer' | 'card' | 'direct_debit' | 'cash' | 'cheque' | 'other';
      recurrence_pattern: 'daily' | 'weekly' | 'biweekly' | 'monthly' | 'custom';
      referral_partner_type: 'hospital' | 'social_worker' | 'gp' | 'discharge_team' | 'community_nurse' | 'local_authority' | 'other';
      risk_impact: 'minor' | 'moderate' | 'major' | 'severe' | 'catastrophic';
      risk_level: 'low' | 'medium' | 'high' | 'very_high';
      risk_likelihood: 'rare' | 'unlikely' | 'possible' | 'likely' | 'almost_certain';
      risk_type: 'falls' | 'environmental' | 'moving_handling' | 'coshh' | 'medication' | 'choking' | 'fire' | 'lone_working' | 'pressure_sore' | 'nutrition' | 'other';
      service_user_status: 'active' | 'on_hold' | 'discharged' | 'deceased';
      shift_swap_status: 'pending' | 'approved' | 'rejected' | 'cancelled';
      skill_level: 'beginner' | 'competent' | 'advanced' | 'expert';
      subscription_tier: 'basic' | 'business' | 'enterprise';
      unavailability_reason: 'sickness' | 'holiday' | 'training' | 'personal' | 'bereavement' | 'other';
      user_role: 'admin' | 'manager' | 'coordinator' | 'carer' | 'family';
      visit_status: 'scheduled' | 'in_progress' | 'completed' | 'missed' | 'cancelled';
      visit_type: 'personal_care' | 'medication' | 'domestic' | 'social' | 'night_sit' | 'waking_night' | 'other';
      xero_sync_status: 'pending' | 'success' | 'failed';
    };
    CompositeTypes: Record<never, never>;
  };
}
