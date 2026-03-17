export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      contacts: {
        Row: {
          id: string
          name: string
          email: string | null
          phone: string | null
          job_title: string | null
          company_name: string | null
          linkedin_url: string | null
          lead_source: string | null
          lead_score: string | null
          notes: string | null
          created_at: string
          last_activity_at: string | null
          archived: boolean | null
        }
        Insert: {
          id?: string
          name: string
          email?: string | null
          phone?: string | null
          job_title?: string | null
          company_name?: string | null
          linkedin_url?: string | null
          lead_source?: string | null
          lead_score?: string | null
          notes?: string | null
          created_at?: string
          last_activity_at?: string | null
          archived?: boolean | null
        }
        Update: {
          id?: string
          name?: string
          email?: string | null
          phone?: string | null
          job_title?: string | null
          company_name?: string | null
          linkedin_url?: string | null
          lead_source?: string | null
          lead_score?: string | null
          notes?: string | null
          created_at?: string
          last_activity_at?: string | null
          archived?: boolean | null
        }
      }
      deals: {
        Row: {
          id: string
          contact_id: string | null
          company_name: string
          pipeline_stage: string | null
          deal_value: number | null
          retainer_value: number | null
          services: string[] | null
          proposal_status: string | null
          contract_status: string | null
          next_action: string | null
          next_follow_up_date: string | null
          notes: string | null
          created_at: string
          updated_at: string
          last_activity_at: string | null
          archived: boolean | null
          stage_changed_at: string | null
        }
        Insert: {
          id?: string
          contact_id?: string | null
          company_name: string
          pipeline_stage?: string | null
          deal_value?: number | null
          retainer_value?: number | null
          services?: string[] | null
          proposal_status?: string | null
          contract_status?: string | null
          next_action?: string | null
          next_follow_up_date?: string | null
          notes?: string | null
          created_at?: string
          updated_at?: string
          last_activity_at?: string | null
          archived?: boolean | null
          stage_changed_at?: string | null
        }
        Update: {
          id?: string
          contact_id?: string | null
          company_name?: string
          pipeline_stage?: string | null
          deal_value?: number | null
          retainer_value?: number | null
          services?: string[] | null
          proposal_status?: string | null
          contract_status?: string | null
          next_action?: string | null
          next_follow_up_date?: string | null
          notes?: string | null
          created_at?: string
          updated_at?: string
          last_activity_at?: string | null
          archived?: boolean | null
          stage_changed_at?: string | null
        }
      }
      activities: {
        Row: {
          id: string
          deal_id: string | null
          contact_id: string | null
          type: string
          date: string
          summary: string
          outcome: string | null
          created_at: string
        }
        Insert: {
          id?: string
          deal_id?: string | null
          contact_id?: string | null
          type: string
          date?: string
          summary: string
          outcome?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          deal_id?: string | null
          contact_id?: string | null
          type?: string
          date?: string
          summary?: string
          outcome?: string | null
          created_at?: string
        }
      }
    }
  }
}
