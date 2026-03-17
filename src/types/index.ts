export interface Contact {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  job_title: string | null;
  company_name: string | null;
  linkedin_url: string | null;
  lead_source: string | null;
  lead_score: 'Hot' | 'Warm' | 'Cold' | null;
  notes: string | null;
  created_at: string;
  last_activity_at: string | null;
  archived: boolean | null;
  do_not_contact: boolean | null;
}

export interface Deal {
  id: string;
  contact_id: string | null;
  company_name: string;
  pipeline_stage: PipelineStage;
  deal_value: number | null;
  retainer_value: number | null;
  services: string[] | null;
  proposal_status: string | null;
  contract_status: string | null;
  next_action: string | null;
  next_follow_up_date: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
  last_activity_at: string | null;
  archived: boolean | null;
  stage_changed_at: string | null;
  do_not_contact: boolean | null;
  contact_name: string | null;
  contact_email: string | null;
  contact_phone: string | null;
  contact_linkedin: string | null;
  contact_job_title: string | null;
  company_website: string | null;
  assigned_to: string | null;
  deal_source: string | null;
  contact?: Contact;
}

export interface Activity {
  id: string;
  deal_id: string | null;
  contact_id: string | null;
  type: ActivityType;
  date: string;
  summary: string;
  outcome: 'Positive' | 'Neutral' | 'Negative' | null;
  created_at: string;
  deal?: Deal;
  contact?: Contact;
}

export type PipelineStage =
  | 'New Lead'
  | 'Qualified'
  | 'Discovery Booked'
  | 'Discovery Complete'
  | 'Proposal Sent'
  | 'Negotiation'
  | 'Closed Won'
  | 'Closed Lost';

export type ActivityType = 'Call' | 'Email' | 'Meeting' | 'WhatsApp' | 'Note';

export const PIPELINE_STAGES: PipelineStage[] = [
  'New Lead',
  'Qualified',
  'Discovery Booked',
  'Discovery Complete',
  'Proposal Sent',
  'Negotiation',
  'Closed Won',
  'Closed Lost',
];

export const ACTIVITY_TYPES: ActivityType[] = ['Call', 'Email', 'Meeting', 'WhatsApp', 'Note'];

export const LEAD_SCORES = ['Hot', 'Warm', 'Cold'] as const;
export const OUTCOMES = ['Positive', 'Neutral', 'Negative'] as const;

export interface Note {
  id: string;
  record_id: string;
  record_type: 'contact' | 'deal';
  body: string;
  created_at: string;
}

export interface PipelineStageData {
  id: string;
  name: string;
  position: number;
  section_id: string | null;
  created_at: string;
}

export interface PipelineSection {
  id: string;
  name: string;
  position: number;
  color: string;
  created_at: string;
  stages?: PipelineStageData[];
}

export interface DealCustomField {
  id: string;
  deal_id: string;
  label: string;
  value: string | null;
  created_at: string;
}

export const ASSIGNED_TO_OPTIONS = ['Raff', 'Louis', 'Shared'] as const;
export const DEAL_SOURCE_OPTIONS = ['LinkedIn', 'Referral', 'Inbound', 'Cold Outreach', 'Event', 'Other'] as const;
