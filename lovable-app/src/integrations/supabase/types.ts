export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      action_calls: {
        Row: {
          action: string
          id: number
          kind: string
          ts: number
        }
        ComputedFields: never
        Insert: {
          action: string
          id?: number
          kind: string
          ts: number
        }
        Update: {
          action?: string
          id?: number
          kind?: string
          ts?: number
        }
        Relationships: []
      }
      activities: {
        Row: {
          body: string | null
          completed_at: string | null
          created_at: string
          created_by: string | null
          direction: string | null
          due_at: string | null
          entity_id: string
          entity_type: string
          id: string
          kind: string
          organization_id: string
          owner_user_id: string
          source: string
          subject: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          completed_at?: string | null
          created_at?: string
          created_by?: string | null
          direction?: string | null
          due_at?: string | null
          entity_id: string
          entity_type: string
          id?: string
          kind: string
          organization_id: string
          owner_user_id?: string
          source?: string
          subject?: string | null
          updated_at?: string
        }
        Update: {
          body?: string | null
          completed_at?: string | null
          created_at?: string
          created_by?: string | null
          direction?: string | null
          due_at?: string | null
          entity_id?: string
          entity_type?: string
          id?: string
          kind?: string
          organization_id?: string
          owner_user_id?: string
          source?: string
          subject?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "activities_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      activity_log: {
        Row: {
          action: string
          actor: string
          created_at: string
          created_by: string | null
          entity_id: string
          entity_type: string
          id: string
          organization_id: string
          result: string
          run_id: string
          summary: string
          ts_exact: number
        }
        ComputedFields: never
        Insert: {
          action: string
          actor?: string
          created_at?: string
          created_by?: string | null
          entity_id: string
          entity_type: string
          id?: string
          organization_id: string
          result?: string
          run_id?: string
          summary: string
          ts_exact?: number
        }
        Update: {
          action?: string
          actor?: string
          created_at?: string
          created_by?: string | null
          entity_id?: string
          entity_type?: string
          id?: string
          organization_id?: string
          result?: string
          run_id?: string
          summary?: string
          ts_exact?: number
        }
        Relationships: [
          {
            foreignKeyName: "activity_log_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      addresses: {
        Row: {
          city: string | null
          company_id: string | null
          country: string
          created_at: string
          created_by: string | null
          id: string
          line1: string
          line2: string | null
          organization_id: string
          owner_user_id: string
          person_id: string | null
          postal_code: string | null
          state: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          city?: string | null
          company_id?: string | null
          country?: string
          created_at?: string
          created_by?: string | null
          id?: string
          line1: string
          line2?: string | null
          organization_id: string
          owner_user_id?: string
          person_id?: string | null
          postal_code?: string | null
          state?: string | null
          updated_at?: string
        }
        Update: {
          city?: string | null
          company_id?: string | null
          country?: string
          created_at?: string
          created_by?: string | null
          id?: string
          line1?: string
          line2?: string | null
          organization_id?: string
          owner_user_id?: string
          person_id?: string | null
          postal_code?: string | null
          state?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "addresses_organization_id_company_id_fkey"
            columns: ["organization_id", "company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["organization_id", "id"]
          },
          {
            foreignKeyName: "addresses_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "addresses_organization_id_person_id_fkey"
            columns: ["organization_id", "person_id"]
            isOneToOne: false
            referencedRelation: "people"
            referencedColumns: ["organization_id", "id"]
          },
        ]
      }
      agent_grants: {
        Row: {
          actions: string[]
          active: boolean
          agent_id: string
          autonomy: string
          created_at: string
          created_by: string | null
          id: string
          organization_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          actions?: string[]
          active?: boolean
          agent_id: string
          autonomy?: string
          created_at?: string
          created_by?: string | null
          id?: string
          organization_id: string
          updated_at?: string
        }
        Update: {
          actions?: string[]
          active?: boolean
          agent_id?: string
          autonomy?: string
          created_at?: string
          created_by?: string | null
          id?: string
          organization_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "agent_grants_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      agent_runs: {
        Row: {
          agent: string
          asset: string | null
          detail: string | null
          id: number
          status: string
          ts: string
        }
        ComputedFields: never
        Insert: {
          agent: string
          asset?: string | null
          detail?: string | null
          id?: number
          status: string
          ts?: string
        }
        Update: {
          agent?: string
          asset?: string | null
          detail?: string | null
          id?: number
          status?: string
          ts?: string
        }
        Relationships: []
      }
      agent_settings: {
        Row: {
          agent: string
          max_tokens: number
          prompt: string
          temperature: number
        }
        ComputedFields: never
        Insert: {
          agent: string
          max_tokens?: number
          prompt?: string
          temperature?: number
        }
        Update: {
          agent?: string
          max_tokens?: number
          prompt?: string
          temperature?: number
        }
        Relationships: []
      }
      alerts: {
        Row: {
          asset: string
          id: number
          payload: NonNullable<Json>
          ts: string
        }
        ComputedFields: never
        Insert: {
          asset: string
          id?: number
          payload: NonNullable<Json>
          ts?: string
        }
        Update: {
          asset?: string
          id?: number
          payload?: NonNullable<Json>
          ts?: string
        }
        Relationships: []
      }
      approval_events: {
        Row: {
          actor: string
          approval_id: string
          created_at: string
          created_by: string | null
          event: string
          id: string
          organization_id: string
        }
        ComputedFields: never
        Insert: {
          actor?: string
          approval_id: string
          created_at?: string
          created_by?: string | null
          event: string
          id?: string
          organization_id: string
        }
        Update: {
          actor?: string
          approval_id?: string
          created_at?: string
          created_by?: string | null
          event?: string
          id?: string
          organization_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "approval_events_organization_id_approval_id_fkey"
            columns: ["organization_id", "approval_id"]
            isOneToOne: false
            referencedRelation: "commercial_approvals"
            referencedColumns: ["organization_id", "id"]
          },
          {
            foreignKeyName: "approval_events_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      approvals: {
        Row: {
          action: string
          actor: string
          created_ts: number
          decided_by: string | null
          decided_ts: number | null
          expires_ts: number
          id: number
          params_hash: string
          params_json: string
          result_json: string | null
          run_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor: string
          created_ts: number
          decided_by?: string | null
          decided_ts?: number | null
          expires_ts: number
          id?: number
          params_hash: string
          params_json: string
          result_json?: string | null
          run_id: string
          status: string
        }
        Update: {
          action?: string
          actor?: string
          created_ts?: number
          decided_by?: string | null
          decided_ts?: number | null
          expires_ts?: number
          id?: number
          params_hash?: string
          params_json?: string
          result_json?: string | null
          run_id?: string
          status?: string
        }
        Relationships: []
      }
      attachments: {
        Row: {
          created_at: string
          created_by: string | null
          entity_id: string
          entity_type: string
          id: string
          mime: string
          organization_id: string
          owner_user_id: string
          size_bytes: number
          storage_path: string
          updated_at: string
          uploaded_by: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          entity_id: string
          entity_type: string
          id?: string
          mime: string
          organization_id: string
          owner_user_id?: string
          size_bytes: number
          storage_path: string
          updated_at?: string
          uploaded_by?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          entity_id?: string
          entity_type?: string
          id?: string
          mime?: string
          organization_id?: string
          owner_user_id?: string
          size_bytes?: number
          storage_path?: string
          updated_at?: string
          uploaded_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "attachments_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_events: {
        Row: {
          action: string
          actor: string
          detail: string
          event: string
          hash: string
          id: number
          prev_hash: string
          run_id: string
          status: string
          ts: number
          ts_exact: number | null
        }
        ComputedFields: never
        Insert: {
          action?: string
          actor: string
          detail?: string
          event: string
          hash: string
          id?: number
          prev_hash: string
          run_id: string
          status?: string
          ts: number
          ts_exact?: number | null
        }
        Update: {
          action?: string
          actor?: string
          detail?: string
          event?: string
          hash?: string
          id?: number
          prev_hash?: string
          run_id?: string
          status?: string
          ts?: number
          ts_exact?: number | null
        }
        Relationships: []
      }
      capabilities: {
        Row: {
          agent: string
          tool: string
        }
        ComputedFields: never
        Insert: {
          agent: string
          tool: string
        }
        Update: {
          agent?: string
          tool?: string
        }
        Relationships: []
      }
      commercial_approvals: {
        Row: {
          action: string
          created_at: string
          created_by: string | null
          decided_at: string | null
          decided_by: string | null
          entity_id: string
          entity_type: string
          expires_at: string
          id: string
          organization_id: string
          params_hash: string
          requested_by: string
          status: string
          updated_at: string
          used_at: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          created_at?: string
          created_by?: string | null
          decided_at?: string | null
          decided_by?: string | null
          entity_id: string
          entity_type: string
          expires_at: string
          id?: string
          organization_id: string
          params_hash: string
          requested_by?: string
          status?: string
          updated_at?: string
          used_at?: string | null
        }
        Update: {
          action?: string
          created_at?: string
          created_by?: string | null
          decided_at?: string | null
          decided_by?: string | null
          entity_id?: string
          entity_type?: string
          expires_at?: string
          id?: string
          organization_id?: string
          params_hash?: string
          requested_by?: string
          status?: string
          updated_at?: string
          used_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "commercial_approvals_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      commercial_audit_events: {
        Row: {
          action: string
          actor: string
          created_at: string
          created_by: string | null
          entity_id: string
          entity_type: string
          hash: string
          id: string
          organization_id: string
          prev_hash: string
          result: string
          run_id: string
          summary: string
          ts_exact: number
        }
        ComputedFields: never
        Insert: {
          action: string
          actor?: string
          created_at?: string
          created_by?: string | null
          entity_id: string
          entity_type: string
          hash: string
          id?: string
          organization_id: string
          prev_hash: string
          result?: string
          run_id?: string
          summary: string
          ts_exact?: number
        }
        Update: {
          action?: string
          actor?: string
          created_at?: string
          created_by?: string | null
          entity_id?: string
          entity_type?: string
          hash?: string
          id?: string
          organization_id?: string
          prev_hash?: string
          result?: string
          run_id?: string
          summary?: string
          ts_exact?: number
        }
        Relationships: [
          {
            foreignKeyName: "commercial_audit_events_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      commercial_documents: {
        Row: {
          created_at: string
          id: string
          kind: string
          last4: string
          organization_id: string
          person_id: string
          token: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          kind: string
          last4: string
          organization_id: string
          person_id: string
          token: string
        }
        Update: {
          created_at?: string
          id?: string
          kind?: string
          last4?: string
          organization_id?: string
          person_id?: string
          token?: string
        }
        Relationships: [
          {
            foreignKeyName: "commercial_documents_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "commercial_documents_organization_id_person_id_fkey"
            columns: ["organization_id", "person_id"]
            isOneToOne: true
            referencedRelation: "people"
            referencedColumns: ["organization_id", "id"]
          },
        ]
      }
      companies: {
        Row: {
          created_at: string
          created_by: string | null
          document_last4: string | null
          document_token: string | null
          id: string
          name: string
          organization_id: string
          owner_user_id: string
          segment: string | null
          size_band: string | null
          updated_at: string
          website: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          document_last4?: string | null
          document_token?: string | null
          id?: string
          name: string
          organization_id: string
          owner_user_id?: string
          segment?: string | null
          size_band?: string | null
          updated_at?: string
          website?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          document_last4?: string | null
          document_token?: string | null
          id?: string
          name?: string
          organization_id?: string
          owner_user_id?: string
          segment?: string | null
          size_band?: string | null
          updated_at?: string
          website?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "companies_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      consent_events: {
        Row: {
          channel: string | null
          created_at: string
          created_by: string | null
          data_subject_ref: string
          evidence_ref: string | null
          granted_at: string | null
          id: string
          legal_basis: string
          organization_id: string
          purpose: string
          revoked_at: string | null
          source: string
          subject_kind: string
        }
        ComputedFields: never
        Insert: {
          channel?: string | null
          created_at?: string
          created_by?: string | null
          data_subject_ref: string
          evidence_ref?: string | null
          granted_at?: string | null
          id?: string
          legal_basis: string
          organization_id: string
          purpose: string
          revoked_at?: string | null
          source: string
          subject_kind: string
        }
        Update: {
          channel?: string | null
          created_at?: string
          created_by?: string | null
          data_subject_ref?: string
          evidence_ref?: string | null
          granted_at?: string | null
          id?: string
          legal_basis?: string
          organization_id?: string
          purpose?: string
          revoked_at?: string | null
          source?: string
          subject_kind?: string
        }
        Relationships: [
          {
            foreignKeyName: "consent_events_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      contacts: {
        Row: {
          company_id: string | null
          created_at: string
          created_by: string | null
          id: string
          kind: string
          locale: string
          opted_out: boolean
          organization_id: string
          owner_user_id: string
          person_id: string | null
          preferred_channel: boolean
          updated_at: string
          value: string
          verified_at: string | null
        }
        ComputedFields: never
        Insert: {
          company_id?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          kind: string
          locale?: string
          opted_out?: boolean
          organization_id: string
          owner_user_id?: string
          person_id?: string | null
          preferred_channel?: boolean
          updated_at?: string
          value: string
          verified_at?: string | null
        }
        Update: {
          company_id?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          kind?: string
          locale?: string
          opted_out?: boolean
          organization_id?: string
          owner_user_id?: string
          person_id?: string | null
          preferred_channel?: boolean
          updated_at?: string
          value?: string
          verified_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "contacts_organization_id_company_id_fkey"
            columns: ["organization_id", "company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["organization_id", "id"]
          },
          {
            foreignKeyName: "contacts_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contacts_organization_id_person_id_fkey"
            columns: ["organization_id", "person_id"]
            isOneToOne: false
            referencedRelation: "people"
            referencedColumns: ["organization_id", "id"]
          },
        ]
      }
      content_drafts: {
        Row: {
          caption: string
          content_hash: string
          created_at: string
          hashtags: string[]
          hook: string
          id: number
          language: string
          persona_id: string
          script: string
          tema: string
        }
        ComputedFields: never
        Insert: {
          caption: string
          content_hash: string
          created_at?: string
          hashtags?: string[]
          hook: string
          id?: number
          language: string
          persona_id: string
          script: string
          tema: string
        }
        Update: {
          caption?: string
          content_hash?: string
          created_at?: string
          hashtags?: string[]
          hook?: string
          id?: number
          language?: string
          persona_id?: string
          script?: string
          tema?: string
        }
        Relationships: []
      }
      conversations: {
        Row: {
          agent_id: string | null
          assignee_user_id: string
          channel: string
          contact_id: string
          created_at: string
          created_by: string | null
          id: string
          last_message_at: string | null
          organization_id: string
          owner_user_id: string
          priority: string
          status: string
          subject: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          agent_id?: string | null
          assignee_user_id?: string
          channel: string
          contact_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          last_message_at?: string | null
          organization_id: string
          owner_user_id?: string
          priority?: string
          status?: string
          subject?: string | null
          updated_at?: string
        }
        Update: {
          agent_id?: string | null
          assignee_user_id?: string
          channel?: string
          contact_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          last_message_at?: string | null
          organization_id?: string
          owner_user_id?: string
          priority?: string
          status?: string
          subject?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "conversations_organization_id_contact_id_fkey"
            columns: ["organization_id", "contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["organization_id", "id"]
          },
          {
            foreignKeyName: "conversations_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      data_subject_requests: {
        Row: {
          actor: string
          created_at: string
          created_by: string | null
          data_subject_ref: string
          due_at: string
          id: string
          kind: string
          organization_id: string
          resolved_at: string | null
          status: string
          subject_kind: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          actor?: string
          created_at?: string
          created_by?: string | null
          data_subject_ref: string
          due_at: string
          id?: string
          kind: string
          organization_id: string
          resolved_at?: string | null
          status?: string
          subject_kind: string
          updated_at?: string
        }
        Update: {
          actor?: string
          created_at?: string
          created_by?: string | null
          data_subject_ref?: string
          due_at?: string
          id?: string
          kind?: string
          organization_id?: string
          resolved_at?: string | null
          status?: string
          subject_kind?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "data_subject_requests_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      dev_outputs: {
        Row: {
          code: string
          created_at: string
          explanation: string
          filename: string
          id: number
          metrics: NonNullable<Json>
          warnings: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          explanation?: string
          filename: string
          id?: number
          metrics?: NonNullable<Json>
          warnings?: NonNullable<Json>
        }
        Update: {
          code?: string
          created_at?: string
          explanation?: string
          filename?: string
          id?: number
          metrics?: NonNullable<Json>
          warnings?: NonNullable<Json>
        }
        Relationships: []
      }
      entity_tags: {
        Row: {
          created_at: string
          created_by: string | null
          entity_id: string
          entity_type: string
          id: string
          organization_id: string
          tag_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          entity_id: string
          entity_type: string
          id?: string
          organization_id: string
          tag_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          entity_id?: string
          entity_type?: string
          id?: string
          organization_id?: string
          tag_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "entity_tags_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "entity_tags_organization_id_tag_id_fkey"
            columns: ["organization_id", "tag_id"]
            isOneToOne: false
            referencedRelation: "tags"
            referencedColumns: ["organization_id", "id"]
          },
        ]
      }
      event_logs: {
        Row: {
          event: string
          fields: NonNullable<Json>
          id: number
          run_id: string | null
          stream: string
          ts: string
        }
        ComputedFields: never
        Insert: {
          event: string
          fields?: NonNullable<Json>
          id?: number
          run_id?: string | null
          stream: string
          ts?: string
        }
        Update: {
          event?: string
          fields?: NonNullable<Json>
          id?: number
          run_id?: string | null
          stream?: string
          ts?: string
        }
        Relationships: []
      }
      forecasts: {
        Row: {
          computed_at: string
          confidence: number
          created_at: string
          created_by: string | null
          currency: string
          id: string
          inputs: NonNullable<Json>
          limitations: string
          organization_id: string
          period: string
          scope: string
          status: string
          updated_at: string
          value_cents: number | null
        }
        ComputedFields: never
        Insert: {
          computed_at?: string
          confidence?: number
          created_at?: string
          created_by?: string | null
          currency?: string
          id?: string
          inputs?: NonNullable<Json>
          limitations: string
          organization_id: string
          period: string
          scope: string
          status?: string
          updated_at?: string
          value_cents?: number | null
        }
        Update: {
          computed_at?: string
          confidence?: number
          created_at?: string
          created_by?: string | null
          currency?: string
          id?: string
          inputs?: NonNullable<Json>
          limitations?: string
          organization_id?: string
          period?: string
          scope?: string
          status?: string
          updated_at?: string
          value_cents?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "forecasts_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      integration_grants: {
        Row: {
          active: boolean
          created_at: string
          created_by: string | null
          expires_at: string | null
          id: string
          integration: string
          organization_id: string
          scopes: string[]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          created_by?: string | null
          expires_at?: string | null
          id?: string
          integration: string
          organization_id: string
          scopes?: string[]
          updated_at?: string
        }
        Update: {
          active?: boolean
          created_at?: string
          created_by?: string | null
          expires_at?: string | null
          id?: string
          integration?: string
          organization_id?: string
          scopes?: string[]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "integration_grants_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      kill_switch: {
        Row: {
          engaged: boolean
          id: number
          reason: string
          set_by: string
          ts: number
        }
        ComputedFields: never
        Insert: {
          engaged: boolean
          id: number
          reason: string
          set_by: string
          ts: number
        }
        Update: {
          engaged?: boolean
          id?: number
          reason?: string
          set_by?: string
          ts?: number
        }
        Relationships: []
      }
      lead_scores: {
        Row: {
          computed_at: string
          created_at: string
          created_by: string | null
          id: string
          lead_id: string
          model_version: string
          organization_id: string
          reasons: NonNullable<Json>
          snapshot: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          computed_at?: string
          created_at?: string
          created_by?: string | null
          id?: string
          lead_id: string
          model_version: string
          organization_id: string
          reasons?: NonNullable<Json>
          snapshot?: NonNullable<Json>
        }
        Update: {
          computed_at?: string
          created_at?: string
          created_by?: string | null
          id?: string
          lead_id?: string
          model_version?: string
          organization_id?: string
          reasons?: NonNullable<Json>
          snapshot?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "lead_scores_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lead_scores_organization_id_lead_id_fkey"
            columns: ["organization_id", "lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["organization_id", "id"]
          },
        ]
      }
      lead_sources: {
        Row: {
          authorized: boolean
          created_at: string
          created_by: string | null
          id: string
          key: string
          label: string
          legal_basis: string | null
          organization_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          authorized?: boolean
          created_at?: string
          created_by?: string | null
          id?: string
          key: string
          label: string
          legal_basis?: string | null
          organization_id: string
          updated_at?: string
        }
        Update: {
          authorized?: boolean
          created_at?: string
          created_by?: string | null
          id?: string
          key?: string
          label?: string
          legal_basis?: string | null
          organization_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "lead_sources_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      leads: {
        Row: {
          ability_score: number | null
          company_id: string | null
          created_at: string
          created_by: string | null
          fit_score: number | null
          id: string
          interaction_score: number | null
          interest_score: number | null
          next_action: string | null
          organization_id: string
          owner_user_id: string
          person_id: string | null
          score: number | null
          score_reason: string | null
          score_status: string
          source_id: string
          status: string
          updated_at: string
          urgency_score: number | null
        }
        ComputedFields: never
        Insert: {
          ability_score?: number | null
          company_id?: string | null
          created_at?: string
          created_by?: string | null
          fit_score?: number | null
          id?: string
          interaction_score?: number | null
          interest_score?: number | null
          next_action?: string | null
          organization_id: string
          owner_user_id?: string
          person_id?: string | null
          score?: number | null
          score_reason?: string | null
          score_status?: string
          source_id: string
          status?: string
          updated_at?: string
          urgency_score?: number | null
        }
        Update: {
          ability_score?: number | null
          company_id?: string | null
          created_at?: string
          created_by?: string | null
          fit_score?: number | null
          id?: string
          interaction_score?: number | null
          interest_score?: number | null
          next_action?: string | null
          organization_id?: string
          owner_user_id?: string
          person_id?: string | null
          score?: number | null
          score_reason?: string | null
          score_status?: string
          source_id?: string
          status?: string
          updated_at?: string
          urgency_score?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "leads_organization_id_company_id_fkey"
            columns: ["organization_id", "company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["organization_id", "id"]
          },
          {
            foreignKeyName: "leads_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leads_organization_id_person_id_fkey"
            columns: ["organization_id", "person_id"]
            isOneToOne: false
            referencedRelation: "people"
            referencedColumns: ["organization_id", "id"]
          },
          {
            foreignKeyName: "leads_organization_id_source_id_fkey"
            columns: ["organization_id", "source_id"]
            isOneToOne: false
            referencedRelation: "lead_sources"
            referencedColumns: ["organization_id", "id"]
          },
        ]
      }
      memberships: {
        Row: {
          active: boolean
          created_at: string
          created_by: string | null
          id: string
          organization_id: string
          role: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          created_by?: string | null
          id?: string
          organization_id: string
          role: string
          updated_at?: string
          user_id: string
        }
        Update: {
          active?: boolean
          created_at?: string
          created_by?: string | null
          id?: string
          organization_id?: string
          role?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "memberships_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      message_templates: {
        Row: {
          active: boolean
          approved_at: string | null
          body: string
          channel: string
          created_at: string
          created_by: string | null
          id: string
          key: string
          organization_id: string
          updated_at: string
          variables: string[]
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          approved_at?: string | null
          body: string
          channel: string
          created_at?: string
          created_by?: string | null
          id?: string
          key: string
          organization_id: string
          updated_at?: string
          variables?: string[]
        }
        Update: {
          active?: boolean
          approved_at?: string | null
          body?: string
          channel?: string
          created_at?: string
          created_by?: string | null
          id?: string
          key?: string
          organization_id?: string
          updated_at?: string
          variables?: string[]
        }
        Relationships: [
          {
            foreignKeyName: "message_templates_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      messages: {
        Row: {
          approved_by: string | null
          body: string
          conversation_id: string
          created_at: string
          created_by: string | null
          delivered_at: string | null
          direction: string
          id: string
          organization_id: string
          owner_user_id: string
          sent_at: string | null
          source_id: string | null
          template_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          approved_by?: string | null
          body: string
          conversation_id: string
          created_at?: string
          created_by?: string | null
          delivered_at?: string | null
          direction?: string
          id?: string
          organization_id: string
          owner_user_id?: string
          sent_at?: string | null
          source_id?: string | null
          template_id?: string | null
          updated_at?: string
        }
        Update: {
          approved_by?: string | null
          body?: string
          conversation_id?: string
          created_at?: string
          created_by?: string | null
          delivered_at?: string | null
          direction?: string
          id?: string
          organization_id?: string
          owner_user_id?: string
          sent_at?: string | null
          source_id?: string | null
          template_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "messages_organization_id_conversation_id_fkey"
            columns: ["organization_id", "conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["organization_id", "id"]
          },
          {
            foreignKeyName: "messages_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_organization_id_source_id_fkey"
            columns: ["organization_id", "source_id"]
            isOneToOne: false
            referencedRelation: "lead_sources"
            referencedColumns: ["organization_id", "id"]
          },
          {
            foreignKeyName: "messages_organization_id_template_id_fkey"
            columns: ["organization_id", "template_id"]
            isOneToOne: false
            referencedRelation: "message_templates"
            referencedColumns: ["organization_id", "id"]
          },
        ]
      }
      notes: {
        Row: {
          author: string
          body: string
          created_at: string
          created_by: string | null
          entity_id: string
          entity_type: string
          id: string
          organization_id: string
          owner_user_id: string
          updated_at: string
          visible_to_agent: boolean
        }
        ComputedFields: never
        Insert: {
          author?: string
          body: string
          created_at?: string
          created_by?: string | null
          entity_id: string
          entity_type: string
          id?: string
          organization_id: string
          owner_user_id?: string
          updated_at?: string
          visible_to_agent?: boolean
        }
        Update: {
          author?: string
          body?: string
          created_at?: string
          created_by?: string | null
          entity_id?: string
          entity_type?: string
          id?: string
          organization_id?: string
          owner_user_id?: string
          updated_at?: string
          visible_to_agent?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "notes_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      opportunities: {
        Row: {
          amount_cents: number
          company_id: string | null
          created_at: string
          created_by: string | null
          currency: string
          expected_close_date: string | null
          id: string
          lead_id: string | null
          loss_reason: string | null
          lost_at: string | null
          next_activity_at: string | null
          organization_id: string
          owner_user_id: string
          person_id: string | null
          probability: number
          stage_id: string
          title: string
          updated_at: string
          won_at: string | null
        }
        ComputedFields: never
        Insert: {
          amount_cents?: number
          company_id?: string | null
          created_at?: string
          created_by?: string | null
          currency?: string
          expected_close_date?: string | null
          id?: string
          lead_id?: string | null
          loss_reason?: string | null
          lost_at?: string | null
          next_activity_at?: string | null
          organization_id: string
          owner_user_id?: string
          person_id?: string | null
          probability?: number
          stage_id: string
          title: string
          updated_at?: string
          won_at?: string | null
        }
        Update: {
          amount_cents?: number
          company_id?: string | null
          created_at?: string
          created_by?: string | null
          currency?: string
          expected_close_date?: string | null
          id?: string
          lead_id?: string | null
          loss_reason?: string | null
          lost_at?: string | null
          next_activity_at?: string | null
          organization_id?: string
          owner_user_id?: string
          person_id?: string | null
          probability?: number
          stage_id?: string
          title?: string
          updated_at?: string
          won_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "opportunities_organization_id_company_id_fkey"
            columns: ["organization_id", "company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["organization_id", "id"]
          },
          {
            foreignKeyName: "opportunities_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "opportunities_organization_id_lead_id_fkey"
            columns: ["organization_id", "lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["organization_id", "id"]
          },
          {
            foreignKeyName: "opportunities_organization_id_person_id_fkey"
            columns: ["organization_id", "person_id"]
            isOneToOne: false
            referencedRelation: "people"
            referencedColumns: ["organization_id", "id"]
          },
          {
            foreignKeyName: "opportunities_organization_id_stage_id_fkey"
            columns: ["organization_id", "stage_id"]
            isOneToOne: false
            referencedRelation: "pipeline_stages"
            referencedColumns: ["organization_id", "id"]
          },
        ]
      }
      opportunity_moves: {
        Row: {
          actor: string
          approval_id: string | null
          created_at: string
          created_by: string | null
          from_stage_id: string | null
          id: string
          opportunity_id: string
          organization_id: string
          to_stage_id: string
        }
        ComputedFields: never
        Insert: {
          actor?: string
          approval_id?: string | null
          created_at?: string
          created_by?: string | null
          from_stage_id?: string | null
          id?: string
          opportunity_id: string
          organization_id: string
          to_stage_id: string
        }
        Update: {
          actor?: string
          approval_id?: string | null
          created_at?: string
          created_by?: string | null
          from_stage_id?: string | null
          id?: string
          opportunity_id?: string
          organization_id?: string
          to_stage_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "opportunity_moves_organization_id_approval_id_fkey"
            columns: ["organization_id", "approval_id"]
            isOneToOne: false
            referencedRelation: "commercial_approvals"
            referencedColumns: ["organization_id", "id"]
          },
          {
            foreignKeyName: "opportunity_moves_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "opportunity_moves_organization_id_from_stage_id_fkey"
            columns: ["organization_id", "from_stage_id"]
            isOneToOne: false
            referencedRelation: "pipeline_stages"
            referencedColumns: ["organization_id", "id"]
          },
          {
            foreignKeyName: "opportunity_moves_organization_id_opportunity_id_fkey"
            columns: ["organization_id", "opportunity_id"]
            isOneToOne: false
            referencedRelation: "opportunities"
            referencedColumns: ["organization_id", "id"]
          },
          {
            foreignKeyName: "opportunity_moves_organization_id_to_stage_id_fkey"
            columns: ["organization_id", "to_stage_id"]
            isOneToOne: false
            referencedRelation: "pipeline_stages"
            referencedColumns: ["organization_id", "id"]
          },
        ]
      }
      order_items: {
        Row: {
          amount_cents: number
          created_at: string
          created_by: string | null
          description: string
          id: string
          order_id: string
          organization_id: string
          owner_user_id: string
          product_id: string
          qty: number
          unit_price_cents: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount_cents: number
          created_at?: string
          created_by?: string | null
          description?: string
          id?: string
          order_id: string
          organization_id: string
          owner_user_id?: string
          product_id: string
          qty: number
          unit_price_cents: number
          updated_at?: string
        }
        Update: {
          amount_cents?: number
          created_at?: string
          created_by?: string | null
          description?: string
          id?: string
          order_id?: string
          organization_id?: string
          owner_user_id?: string
          product_id?: string
          qty?: number
          unit_price_cents?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "order_items_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_organization_id_order_id_fkey"
            columns: ["organization_id", "order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["organization_id", "id"]
          },
          {
            foreignKeyName: "order_items_organization_id_product_id_fkey"
            columns: ["organization_id", "product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["organization_id", "id"]
          },
        ]
      }
      orders: {
        Row: {
          amount_cents: number
          created_at: string
          created_by: string | null
          currency: string
          id: string
          organization_id: string
          owner_user_id: string
          paid_at: string | null
          proposal_id: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount_cents?: number
          created_at?: string
          created_by?: string | null
          currency?: string
          id?: string
          organization_id: string
          owner_user_id?: string
          paid_at?: string | null
          proposal_id: string
          status?: string
          updated_at?: string
        }
        Update: {
          amount_cents?: number
          created_at?: string
          created_by?: string | null
          currency?: string
          id?: string
          organization_id?: string
          owner_user_id?: string
          paid_at?: string | null
          proposal_id?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "orders_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_organization_id_proposal_id_fkey"
            columns: ["organization_id", "proposal_id"]
            isOneToOne: false
            referencedRelation: "proposals"
            referencedColumns: ["organization_id", "id"]
          },
        ]
      }
      organizations: {
        Row: {
          active: boolean
          created_at: string
          created_by: string | null
          currency: string
          id: string
          name: string
          organization_id: string
          slug: string
          timezone: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          created_by?: string | null
          currency?: string
          id?: string
          name: string
          organization_id?: never
          slug: string
          timezone?: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          created_at?: string
          created_by?: string | null
          currency?: string
          id?: string
          name?: string
          organization_id?: never
          slug?: string
          timezone?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "organizations_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      people: {
        Row: {
          consent_status: string
          created_at: string
          created_by: string | null
          display_name: string
          document_kind: string
          document_last4: string | null
          document_token: string | null
          id: string
          organization_id: string
          owner_user_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          consent_status?: string
          created_at?: string
          created_by?: string | null
          display_name: string
          document_kind?: string
          document_last4?: string | null
          document_token?: string | null
          id?: string
          organization_id: string
          owner_user_id?: string
          updated_at?: string
        }
        Update: {
          consent_status?: string
          created_at?: string
          created_by?: string | null
          display_name?: string
          document_kind?: string
          document_last4?: string | null
          document_token?: string | null
          id?: string
          organization_id?: string
          owner_user_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "people_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      personas: {
        Row: {
          accounts: string[]
          allowed_topics: string[]
          credential_reference: string | null
          editorial_identity: string
          enabled: boolean
          forbidden_topics: string[]
          language: string
          niche: string
          persona_id: string
          require_sources_for_factual_claims: boolean
          schema_version: number
          style: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          accounts?: string[]
          allowed_topics?: string[]
          credential_reference?: string | null
          editorial_identity?: string
          enabled?: boolean
          forbidden_topics?: string[]
          language: string
          niche?: string
          persona_id: string
          require_sources_for_factual_claims?: boolean
          schema_version?: number
          style?: string
          updated_at?: string
        }
        Update: {
          accounts?: string[]
          allowed_topics?: string[]
          credential_reference?: string | null
          editorial_identity?: string
          enabled?: boolean
          forbidden_topics?: string[]
          language?: string
          niche?: string
          persona_id?: string
          require_sources_for_factual_claims?: boolean
          schema_version?: number
          style?: string
          updated_at?: string
        }
        Relationships: []
      }
      pipeline_stages: {
        Row: {
          active: boolean
          created_at: string
          created_by: string | null
          id: string
          key: string
          label: string
          organization_id: string
          position: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          created_by?: string | null
          id?: string
          key: string
          label: string
          organization_id: string
          position: number
          updated_at?: string
        }
        Update: {
          active?: boolean
          created_at?: string
          created_by?: string | null
          id?: string
          key?: string
          label?: string
          organization_id?: string
          position?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "pipeline_stages_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      portfolio: {
        Row: {
          daily_pnl_pct: number | null
          equity: number | null
          equity_snapshot_consistent: boolean
          id: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          daily_pnl_pct?: number | null
          equity?: number | null
          equity_snapshot_consistent?: boolean
          id: number
          updated_at?: string
        }
        Update: {
          daily_pnl_pct?: number | null
          equity?: number | null
          equity_snapshot_consistent?: boolean
          id?: number
          updated_at?: string
        }
        Relationships: []
      }
      price_items: {
        Row: {
          amount_cents: number
          created_at: string
          created_by: string | null
          id: string
          max_discount_pct: number
          min_qty: number
          organization_id: string
          price_table_id: string
          product_id: string
          tax_pct: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount_cents: number
          created_at?: string
          created_by?: string | null
          id?: string
          max_discount_pct?: number
          min_qty?: number
          organization_id: string
          price_table_id: string
          product_id: string
          tax_pct?: number
          updated_at?: string
        }
        Update: {
          amount_cents?: number
          created_at?: string
          created_by?: string | null
          id?: string
          max_discount_pct?: number
          min_qty?: number
          organization_id?: string
          price_table_id?: string
          product_id?: string
          tax_pct?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "price_items_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "price_items_organization_id_price_table_id_fkey"
            columns: ["organization_id", "price_table_id"]
            isOneToOne: false
            referencedRelation: "price_tables"
            referencedColumns: ["organization_id", "id"]
          },
          {
            foreignKeyName: "price_items_organization_id_product_id_fkey"
            columns: ["organization_id", "product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["organization_id", "id"]
          },
        ]
      }
      price_tables: {
        Row: {
          active: boolean
          created_at: string
          created_by: string | null
          currency: string
          id: string
          name: string
          organization_id: string
          payment_terms: string
          updated_at: string
          valid_from: string
          valid_until: string | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          created_by?: string | null
          currency?: string
          id?: string
          name: string
          organization_id: string
          payment_terms?: string
          updated_at?: string
          valid_from?: string
          valid_until?: string | null
        }
        Update: {
          active?: boolean
          created_at?: string
          created_by?: string | null
          currency?: string
          id?: string
          name?: string
          organization_id?: string
          payment_terms?: string
          updated_at?: string
          valid_from?: string
          valid_until?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "price_tables_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          active: boolean
          category: string | null
          created_at: string
          created_by: string | null
          description: string
          id: string
          name: string
          organization_id: string
          rules: NonNullable<Json>
          sku: string
          unit: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          category?: string | null
          created_at?: string
          created_by?: string | null
          description?: string
          id?: string
          name: string
          organization_id: string
          rules?: NonNullable<Json>
          sku: string
          unit?: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          category?: string | null
          created_at?: string
          created_by?: string | null
          description?: string
          id?: string
          name?: string
          organization_id?: string
          rules?: NonNullable<Json>
          sku?: string
          unit?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "products_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      proposal_items: {
        Row: {
          approval_id: string | null
          created_at: string
          created_by: string | null
          description: string
          discount_pct: number
          id: string
          organization_id: string
          owner_user_id: string
          price_item_id: string
          product_id: string
          proposal_id: string
          qty: number
          tax_pct: number
          unit_price_cents: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          approval_id?: string | null
          created_at?: string
          created_by?: string | null
          description?: string
          discount_pct?: number
          id?: string
          organization_id: string
          owner_user_id?: string
          price_item_id: string
          product_id: string
          proposal_id: string
          qty?: number
          tax_pct?: number
          unit_price_cents: number
          updated_at?: string
        }
        Update: {
          approval_id?: string | null
          created_at?: string
          created_by?: string | null
          description?: string
          discount_pct?: number
          id?: string
          organization_id?: string
          owner_user_id?: string
          price_item_id?: string
          product_id?: string
          proposal_id?: string
          qty?: number
          tax_pct?: number
          unit_price_cents?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "proposal_items_organization_id_approval_id_fkey"
            columns: ["organization_id", "approval_id"]
            isOneToOne: false
            referencedRelation: "commercial_approvals"
            referencedColumns: ["organization_id", "id"]
          },
          {
            foreignKeyName: "proposal_items_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "proposal_items_organization_id_price_item_id_fkey"
            columns: ["organization_id", "price_item_id"]
            isOneToOne: false
            referencedRelation: "price_items"
            referencedColumns: ["organization_id", "id"]
          },
          {
            foreignKeyName: "proposal_items_organization_id_product_id_fkey"
            columns: ["organization_id", "product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["organization_id", "id"]
          },
          {
            foreignKeyName: "proposal_items_organization_id_proposal_id_fkey"
            columns: ["organization_id", "proposal_id"]
            isOneToOne: false
            referencedRelation: "proposals"
            referencedColumns: ["organization_id", "id"]
          },
        ]
      }
      proposal_versions: {
        Row: {
          actor: string
          created_at: string
          created_by: string | null
          id: string
          organization_id: string
          proposal_id: string
          snapshot: NonNullable<Json>
          version: number
        }
        ComputedFields: never
        Insert: {
          actor?: string
          created_at?: string
          created_by?: string | null
          id?: string
          organization_id: string
          proposal_id: string
          snapshot: NonNullable<Json>
          version: number
        }
        Update: {
          actor?: string
          created_at?: string
          created_by?: string | null
          id?: string
          organization_id?: string
          proposal_id?: string
          snapshot?: NonNullable<Json>
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "proposal_versions_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "proposal_versions_organization_id_proposal_id_fkey"
            columns: ["organization_id", "proposal_id"]
            isOneToOne: false
            referencedRelation: "proposals"
            referencedColumns: ["organization_id", "id"]
          },
        ]
      }
      proposals: {
        Row: {
          approval_id: string | null
          created_at: string
          created_by: string | null
          currency: string
          customer_id: string
          customer_kind: string
          discount_cents: number
          id: string
          opportunity_id: string
          organization_id: string
          owner_user_id: string
          payment_terms: string
          status: string
          subtotal_cents: number
          tax_cents: number
          total_cents: number
          updated_at: string
          valid_until: string | null
          version: number
        }
        ComputedFields: never
        Insert: {
          approval_id?: string | null
          created_at?: string
          created_by?: string | null
          currency?: string
          customer_id: string
          customer_kind?: string
          discount_cents?: number
          id?: string
          opportunity_id: string
          organization_id: string
          owner_user_id?: string
          payment_terms?: string
          status?: string
          subtotal_cents?: number
          tax_cents?: number
          total_cents?: number
          updated_at?: string
          valid_until?: string | null
          version?: number
        }
        Update: {
          approval_id?: string | null
          created_at?: string
          created_by?: string | null
          currency?: string
          customer_id?: string
          customer_kind?: string
          discount_cents?: number
          id?: string
          opportunity_id?: string
          organization_id?: string
          owner_user_id?: string
          payment_terms?: string
          status?: string
          subtotal_cents?: number
          tax_cents?: number
          total_cents?: number
          updated_at?: string
          valid_until?: string | null
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "proposals_organization_id_approval_id_fkey"
            columns: ["organization_id", "approval_id"]
            isOneToOne: false
            referencedRelation: "commercial_approvals"
            referencedColumns: ["organization_id", "id"]
          },
          {
            foreignKeyName: "proposals_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "proposals_organization_id_opportunity_id_fkey"
            columns: ["organization_id", "opportunity_id"]
            isOneToOne: false
            referencedRelation: "opportunities"
            referencedColumns: ["organization_id", "id"]
          },
        ]
      }
      publish_dryrun: {
        Row: {
          id: number
          line: string
          ts: string
        }
        ComputedFields: never
        Insert: {
          id?: number
          line: string
          ts?: string
        }
        Update: {
          id?: number
          line?: string
          ts?: string
        }
        Relationships: []
      }
      research_notes: {
        Row: {
          asset: string
          body: string
          created_at: string
          id: number
          name: string
        }
        ComputedFields: never
        Insert: {
          asset: string
          body: string
          created_at?: string
          id?: number
          name: string
        }
        Update: {
          asset?: string
          body?: string
          created_at?: string
          id?: number
          name?: string
        }
        Relationships: []
      }
      retention_policies: {
        Row: {
          active: boolean
          basis: string
          created_at: string
          created_by: string | null
          entity_type: string
          id: string
          organization_id: string
          retention_days: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          basis: string
          created_at?: string
          created_by?: string | null
          entity_type: string
          id?: string
          organization_id: string
          retention_days: number
          updated_at?: string
        }
        Update: {
          active?: boolean
          basis?: string
          created_at?: string
          created_by?: string | null
          entity_type?: string
          id?: string
          organization_id?: string
          retention_days?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "retention_policies_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      runtime_settings: {
        Row: {
          groq_model: string
          id: string
          llm_max_tokens: number
          studio_allowed_hosts: string[]
          studio_base_url: string
          studio_timeout_ms: number
        }
        ComputedFields: never
        Insert: {
          groq_model?: string
          id?: string
          llm_max_tokens?: number
          studio_allowed_hosts: string[]
          studio_base_url: string
          studio_timeout_ms?: number
        }
        Update: {
          groq_model?: string
          id?: string
          llm_max_tokens?: number
          studio_allowed_hosts?: string[]
          studio_base_url?: string
          studio_timeout_ms?: number
        }
        Relationships: []
      }
      site_publications: {
        Row: {
          approval_id: number
          audit_id: number
          caption: string
          draft_id: number
          hashtags: string[]
          hook: string
          id: number
          language: string
          published_at: string
          script: string
        }
        ComputedFields: never
        Insert: {
          approval_id: number
          audit_id: number
          caption: string
          draft_id: number
          hashtags: string[]
          hook: string
          id?: number
          language: string
          published_at?: string
          script: string
        }
        Update: {
          approval_id?: number
          audit_id?: number
          caption?: string
          draft_id?: number
          hashtags?: string[]
          hook?: string
          id?: number
          language?: string
          published_at?: string
          script?: string
        }
        Relationships: [
          {
            foreignKeyName: "site_publications_approval_id_fkey"
            columns: ["approval_id"]
            isOneToOne: true
            referencedRelation: "approvals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "site_publications_audit_id_fkey"
            columns: ["audit_id"]
            isOneToOne: false
            referencedRelation: "audit_events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "site_publications_draft_id_fkey"
            columns: ["draft_id"]
            isOneToOne: true
            referencedRelation: "content_drafts"
            referencedColumns: ["id"]
          },
        ]
      }
      tags: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          name: string
          organization_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          name: string
          organization_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          name?: string
          organization_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "tags_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      trend_observations: {
        Row: {
          collected_at: string
          id: number
          language: string
          metric: string
          published_at: string | null
          region: string
          source: string
          subject_id: string
          topic: string
          url: string
          views: number | null
        }
        ComputedFields: never
        Insert: {
          collected_at: string
          id?: number
          language: string
          metric: string
          published_at?: string | null
          region: string
          source: string
          subject_id: string
          topic: string
          url: string
          views?: number | null
        }
        Update: {
          collected_at?: string
          id?: number
          language?: string
          metric?: string
          published_at?: string | null
          region?: string
          source?: string
          subject_id?: string
          topic?: string
          url?: string
          views?: number | null
        }
        Relationships: []
      }
      usdc_receipts: {
        Row: {
          amount_micros: number
          confirmed_at: string
          confirmed_by: string | null
          created_at: string
          id: string
          network: string
          organization_id: string
          proposal_id: string | null
          transaction_hash: string
          wallet_address: string
        }
        ComputedFields: never
        Insert: {
          amount_micros: number
          confirmed_at?: string
          confirmed_by?: string | null
          created_at?: string
          id?: string
          network: string
          organization_id: string
          proposal_id?: string | null
          transaction_hash: string
          wallet_address: string
        }
        Update: {
          amount_micros?: number
          confirmed_at?: string
          confirmed_by?: string | null
          created_at?: string
          id?: string
          network?: string
          organization_id?: string
          proposal_id?: string | null
          transaction_hash?: string
          wallet_address?: string
        }
        Relationships: [
          {
            foreignKeyName: "usdc_receipts_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "usdc_receipts_organization_id_proposal_id_fkey"
            columns: ["organization_id", "proposal_id"]
            isOneToOne: false
            referencedRelation: "proposals"
            referencedColumns: ["organization_id", "id"]
          },
        ]
      }
      usdc_wallets: {
        Row: {
          address: string
          created_at: string
          network: string
          organization_id: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          address: string
          created_at?: string
          network: string
          organization_id: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          address?: string
          created_at?: string
          network?: string
          organization_id?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "usdc_wallets_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: true
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      workflow_runs: {
        Row: {
          attempts: number
          created_at: string
          created_by: string | null
          error_summary: string | null
          finished_at: string | null
          id: string
          max_attempts: number
          organization_id: string
          started_at: string | null
          status: string
          trigger_ref: string
          updated_at: string
          workflow_id: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          created_at?: string
          created_by?: string | null
          error_summary?: string | null
          finished_at?: string | null
          id?: string
          max_attempts?: number
          organization_id: string
          started_at?: string | null
          status?: string
          trigger_ref: string
          updated_at?: string
          workflow_id: string
        }
        Update: {
          attempts?: number
          created_at?: string
          created_by?: string | null
          error_summary?: string | null
          finished_at?: string | null
          id?: string
          max_attempts?: number
          organization_id?: string
          started_at?: string | null
          status?: string
          trigger_ref?: string
          updated_at?: string
          workflow_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "workflow_runs_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workflow_runs_organization_id_workflow_id_fkey"
            columns: ["organization_id", "workflow_id"]
            isOneToOne: false
            referencedRelation: "workflows"
            referencedColumns: ["organization_id", "id"]
          },
        ]
      }
      workflow_steps: {
        Row: {
          actor: string
          attempts: number
          created_at: string
          created_by: string | null
          detail: NonNullable<Json>
          error_summary: string | null
          id: string
          max_attempts: number
          organization_id: string
          run_id: string
          status: string
          step: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          actor?: string
          attempts?: number
          created_at?: string
          created_by?: string | null
          detail?: NonNullable<Json>
          error_summary?: string | null
          id?: string
          max_attempts?: number
          organization_id: string
          run_id: string
          status?: string
          step: string
          updated_at?: string
        }
        Update: {
          actor?: string
          attempts?: number
          created_at?: string
          created_by?: string | null
          detail?: NonNullable<Json>
          error_summary?: string | null
          id?: string
          max_attempts?: number
          organization_id?: string
          run_id?: string
          status?: string
          step?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "workflow_steps_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workflow_steps_organization_id_run_id_fkey"
            columns: ["organization_id", "run_id"]
            isOneToOne: false
            referencedRelation: "workflow_runs"
            referencedColumns: ["organization_id", "id"]
          },
        ]
      }
      workflows: {
        Row: {
          active: boolean
          conditions: NonNullable<Json>
          created_at: string
          created_by: string | null
          id: string
          key: string
          max_attempts: number
          organization_id: string
          steps: NonNullable<Json>
          trigger: string
          updated_at: string
          version: number
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          conditions?: NonNullable<Json>
          created_at?: string
          created_by?: string | null
          id?: string
          key: string
          max_attempts?: number
          organization_id: string
          steps?: NonNullable<Json>
          trigger: string
          updated_at?: string
          version?: number
        }
        Update: {
          active?: boolean
          conditions?: NonNullable<Json>
          created_at?: string
          created_by?: string | null
          id?: string
          key?: string
          max_attempts?: number
          organization_id?: string
          steps?: NonNullable<Json>
          trigger?: string
          updated_at?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "workflows_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      customer_360: {
        Row: {
          activities: Json | null
          consents: Json | null
          contacts: Json | null
          created_at: string | null
          id: string | null
          kind: string | null
          name: string | null
          opportunities: Json | null
          organization_id: string | null
          owner_user_id: string | null
          proposals: Json | null
        }
        ComputedFields: never
        Relationships: []
      }
    }
    Functions: {
      commercial_agent_allowed: {
        Args: { p_action: string; p_agent: string; p_org: string }
        Returns: boolean
      }
      commercial_agent_pipeline: {
        Args: { p_agent: string; p_org: string }
        Returns: Json
      }
      commercial_approval_hash: {
        Args: {
          p_action: string
          p_entity: string
          p_params?: Json
          p_type: string
        }
        Returns: string
      }
      commercial_authorize_export: {
        Args: { p_confirm: string; p_org: string }
        Returns: string
      }
      commercial_confirm_usdc_receipt: {
        Args: {
          p_amount_micros?: number
          p_confirm?: string
          p_org: string
          p_proposal?: string
          p_transaction_hash?: string
        }
        Returns: string
      }
      commercial_consume_approval: {
        Args: {
          p_action: string
          p_entity: string
          p_org: string
          p_params?: Json
          p_type: string
        }
        Returns: string
      }
      commercial_create_organization: {
        Args: { p_name: string; p_slug: string }
        Returns: string
      }
      commercial_decide_approval: {
        Args: {
          p_approve: boolean
          p_confirm: string
          p_id: string
          p_org: string
        }
        Returns: string
      }
      commercial_entity_exists: {
        Args: { p_entity: string; p_org: string; p_type: string }
        Returns: boolean
      }
      commercial_event: {
        Args: {
          p_action: string
          p_entity: string
          p_org: string
          p_result?: string
          p_type: string
        }
        Returns: string
      }
      commercial_has_role: {
        Args: { p_org: string; p_roles: string[] }
        Returns: boolean
      }
      commercial_integration_allowed: {
        Args: { p_integration: string; p_org: string; p_scope: string }
        Returns: boolean
      }
      commercial_kill_open: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      commercial_pipeline_insights: {
        Args: { p_agent: string; p_org: string }
        Returns: Json
      }
      commercial_record_consent: {
        Args: {
          p_channel: string
          p_evidence_ref?: string
          p_granted: boolean
          p_legal_basis: string
          p_org: string
          p_purpose: string
          p_source: string
          p_subject: string
          p_subject_kind: string
        }
        Returns: string
      }
      commercial_request_approval: {
        Args: {
          p_action: string
          p_entity_id: string
          p_entity_type: string
          p_org: string
          p_params?: Json
        }
        Returns: string
      }
      commercial_require_write: {
        Args: { p_org: string; p_roles: string[] }
        Returns: undefined
      }
      commercial_role: { Args: { p_org: string }; Returns: string }
      commercial_save_record: {
        Args: { p_data: Json; p_kind: string; p_org: string }
        Returns: string
      }
      commercial_set_usdc_wallet: {
        Args: {
          p_address: string
          p_confirm: string
          p_network: string
          p_org: string
        }
        Returns: string
      }
      commercial_storage_access: {
        Args: { p_owner?: string; p_path: string; p_write?: boolean }
        Returns: boolean
      }
      commercial_store_document: {
        Args: {
          p_actor: string
          p_kind: string
          p_last4: string
          p_org: string
          p_person: string
          p_token: string
        }
        Returns: string
      }
      ctl_append_audit: {
        Args: {
          p_action: string
          p_actor: string
          p_canon: string
          p_detail: string
          p_event: string
          p_run_id: string
          p_status: string
          p_ts: number
        }
        Returns: number
      }
      ctl_append_audit_exact: {
        Args: {
          p_action: string
          p_actor: string
          p_canon: string
          p_detail: string
          p_event: string
          p_run_id: string
          p_status: string
          p_ts: number
        }
        Returns: number
      }
      ctl_consume: { Args: { p_id: number }; Returns: boolean }
      ctl_create_approval: {
        Args: {
          p_action: string
          p_actor: string
          p_params_hash: string
          p_params_json: string
          p_run_id: string
          p_ttl: number
        }
        Returns: {
          action: string
          actor: string
          created_ts: number
          decided_by: string | null
          decided_ts: number | null
          expires_ts: number
          id: number
          params_hash: string
          params_json: string
          result_json: string | null
          run_id: string
          status: string
        }
        SetofOptions: {
          from: "*"
          to: "approvals"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      ctl_finish: {
        Args: { p_id: number; p_ok: boolean; p_result_json: string }
        Returns: undefined
      }
      ctl_human_decide: {
        Args: { p_approve: boolean; p_by: string; p_id: number }
        Returns: string
      }
      ctl_kill_engage: {
        Args: { p_by: string; p_reason: string }
        Returns: undefined
      }
      ctl_kill_release: { Args: { p_by: string }; Returns: undefined }
      ctl_now: { Args: Record<PropertyKey, never>; Returns: number }
      ctl_publish_site: {
        Args: {
          p_actor: string
          p_approval_id: number
          p_canon: string
          p_confirm: string
          p_detail: string
          p_draft_id: number
          p_params_hash: string
          p_run_id: string
          p_ts: number
        }
        Returns: number
      }
      ctl_try_record_call: {
        Args: {
          p_action: string
          p_kind: string
          p_limit: number
          p_window: number
        }
        Returns: boolean
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      require_operator: { Args: Record<PropertyKey, never>; Returns: undefined }
    }
    Enums: {
      app_role: "admin"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin"],
    },
  },
} as const
