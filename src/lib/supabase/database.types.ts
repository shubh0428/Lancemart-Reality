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
    PostgrestVersion: "17.2"
  }
  public: {
    Tables: {
      agents: {
        Row: {
          avatar_url: string | null
          created_at: string | null
          email: string | null
          id: string
          is_active: boolean | null
          languages: string[] | null
          max_leads_per_day: number | null
          name: string
          phone: string | null
          role: string | null
          specializations: string[] | null
          tenant_id: string
          updated_at: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          created_at?: string | null
          email?: string | null
          id?: string
          is_active?: boolean | null
          languages?: string[] | null
          max_leads_per_day?: number | null
          name: string
          phone?: string | null
          role?: string | null
          specializations?: string[] | null
          tenant_id: string
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          avatar_url?: string | null
          created_at?: string | null
          email?: string | null
          id?: string
          is_active?: boolean | null
          languages?: string[] | null
          max_leads_per_day?: number | null
          name?: string
          phone?: string | null
          role?: string | null
          specializations?: string[] | null
          tenant_id?: string
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "agents_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      consent_log: {
        Row: {
          action: string
          captured_at: string | null
          channel: string
          id: string
          ip_address: string | null
          lead_id: string
          source: string | null
          source_url: string | null
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          captured_at?: string | null
          channel: string
          id?: string
          ip_address?: string | null
          lead_id: string
          source?: string | null
          source_url?: string | null
          tenant_id: string
        }
        Update: {
          action?: string
          captured_at?: string | null
          channel?: string
          id?: string
          ip_address?: string | null
          lead_id?: string
          source?: string | null
          source_url?: string | null
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "consent_log_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "consent_log_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      conversations: {
        Row: {
          agent_id: string | null
          ai_generated: boolean | null
          ai_model: string | null
          channel: string
          consent_verified: boolean | null
          content: string | null
          content_type: string | null
          created_at: string | null
          direction: string
          id: string
          lead_id: string
          media_url: string | null
          quiet_hours_checked: boolean | null
          rera_number: string | null
          sentiment: string | null
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          agent_id?: string | null
          ai_generated?: boolean | null
          ai_model?: string | null
          channel: string
          consent_verified?: boolean | null
          content?: string | null
          content_type?: string | null
          created_at?: string | null
          direction: string
          id?: string
          lead_id: string
          media_url?: string | null
          quiet_hours_checked?: boolean | null
          rera_number?: string | null
          sentiment?: string | null
          tenant_id: string
        }
        Update: {
          agent_id?: string | null
          ai_generated?: boolean | null
          ai_model?: string | null
          channel?: string
          consent_verified?: boolean | null
          content?: string | null
          content_type?: string | null
          created_at?: string | null
          direction?: string
          id?: string
          lead_id?: string
          media_url?: string | null
          quiet_hours_checked?: boolean | null
          rera_number?: string | null
          sentiment?: string | null
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "conversations_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "agents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversations_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversations_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      events: {
        Row: {
          agent_id: string | null
          created_at: string | null
          event_data: Json | null
          event_type: string
          id: string
          lead_id: string | null
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          agent_id?: string | null
          created_at?: string | null
          event_data?: Json | null
          event_type: string
          id?: string
          lead_id?: string | null
          tenant_id: string
        }
        Update: {
          agent_id?: string | null
          created_at?: string | null
          event_data?: Json | null
          event_type?: string
          id?: string
          lead_id?: string | null
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "events_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "agents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "events_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "events_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      leads: {
        Row: {
          assigned_agent_id: string | null
          assigned_at: string | null
          brochure_opened: boolean | null
          budget_max: number | null
          budget_min: number | null
          city: string | null
          consent_call: boolean | null
          consent_captured_at: string | null
          consent_email: boolean | null
          consent_sms: boolean | null
          consent_source: string | null
          consent_whatsapp: boolean | null
          created_at: string | null
          email: string | null
          first_name: string | null
          id: string
          is_duplicate: boolean | null
          language: string | null
          last_name: string | null
          merged_into: string | null
          next_action: string | null
          next_action_at: string | null
          notes: string | null
          phone: string | null
          project_id: string | null
          purpose: string | null
          score: number | null
          source: string
          source_id: string | null
          source_url: string | null
          stage: string | null
          state: string | null
          tags: string[] | null
          tenant_id: string
          timeline: string | null
          unit_preference: string | null
          updated_at: string | null
          utm_campaign: string | null
          utm_medium: string | null
          utm_source: string | null
          walkthrough_opened: boolean | null
          walkthrough_rooms_viewed: Json | null
          walkthrough_time_seconds: number | null
        }
        ComputedFields: never
        Insert: {
          assigned_agent_id?: string | null
          assigned_at?: string | null
          brochure_opened?: boolean | null
          budget_max?: number | null
          budget_min?: number | null
          city?: string | null
          consent_call?: boolean | null
          consent_captured_at?: string | null
          consent_email?: boolean | null
          consent_sms?: boolean | null
          consent_source?: string | null
          consent_whatsapp?: boolean | null
          created_at?: string | null
          email?: string | null
          first_name?: string | null
          id?: string
          is_duplicate?: boolean | null
          language?: string | null
          last_name?: string | null
          merged_into?: string | null
          next_action?: string | null
          next_action_at?: string | null
          notes?: string | null
          phone?: string | null
          project_id?: string | null
          purpose?: string | null
          score?: number | null
          source: string
          source_id?: string | null
          source_url?: string | null
          stage?: string | null
          state?: string | null
          tags?: string[] | null
          tenant_id: string
          timeline?: string | null
          unit_preference?: string | null
          updated_at?: string | null
          utm_campaign?: string | null
          utm_medium?: string | null
          utm_source?: string | null
          walkthrough_opened?: boolean | null
          walkthrough_rooms_viewed?: Json | null
          walkthrough_time_seconds?: number | null
        }
        Update: {
          assigned_agent_id?: string | null
          assigned_at?: string | null
          brochure_opened?: boolean | null
          budget_max?: number | null
          budget_min?: number | null
          city?: string | null
          consent_call?: boolean | null
          consent_captured_at?: string | null
          consent_email?: boolean | null
          consent_sms?: boolean | null
          consent_source?: string | null
          consent_whatsapp?: boolean | null
          created_at?: string | null
          email?: string | null
          first_name?: string | null
          id?: string
          is_duplicate?: boolean | null
          language?: string | null
          last_name?: string | null
          merged_into?: string | null
          next_action?: string | null
          next_action_at?: string | null
          notes?: string | null
          phone?: string | null
          project_id?: string | null
          purpose?: string | null
          score?: number | null
          source?: string
          source_id?: string | null
          source_url?: string | null
          stage?: string | null
          state?: string | null
          tags?: string[] | null
          tenant_id?: string
          timeline?: string | null
          unit_preference?: string | null
          updated_at?: string | null
          utm_campaign?: string | null
          utm_medium?: string | null
          utm_source?: string | null
          walkthrough_opened?: boolean | null
          walkthrough_rooms_viewed?: Json | null
          walkthrough_time_seconds?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "leads_assigned_agent_id_fkey"
            columns: ["assigned_agent_id"]
            isOneToOne: false
            referencedRelation: "agents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leads_merged_into_fkey"
            columns: ["merged_into"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leads_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leads_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      projects: {
        Row: {
          brochure_url: string | null
          city: string | null
          created_at: string | null
          id: string
          location: string | null
          name: string
          possession_date: string | null
          price_max: number | null
          price_min: number | null
          rera_number: string | null
          sold_units: number | null
          state: string | null
          status: string | null
          tenant_id: string
          total_units: number | null
          unit_types: string[] | null
          updated_at: string | null
          walkthrough_url: string | null
        }
        ComputedFields: never
        Insert: {
          brochure_url?: string | null
          city?: string | null
          created_at?: string | null
          id?: string
          location?: string | null
          name: string
          possession_date?: string | null
          price_max?: number | null
          price_min?: number | null
          rera_number?: string | null
          sold_units?: number | null
          state?: string | null
          status?: string | null
          tenant_id: string
          total_units?: number | null
          unit_types?: string[] | null
          updated_at?: string | null
          walkthrough_url?: string | null
        }
        Update: {
          brochure_url?: string | null
          city?: string | null
          created_at?: string | null
          id?: string
          location?: string | null
          name?: string
          possession_date?: string | null
          price_max?: number | null
          price_min?: number | null
          rera_number?: string | null
          sold_units?: number | null
          state?: string | null
          status?: string | null
          tenant_id?: string
          total_units?: number | null
          unit_types?: string[] | null
          updated_at?: string | null
          walkthrough_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "projects_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      tenants: {
        Row: {
          created_at: string | null
          id: string
          logo_url: string | null
          name: string
          owner_id: string | null
          plan: string | null
          primary_color: string | null
          slug: string
          timezone: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          logo_url?: string | null
          name: string
          owner_id?: string | null
          plan?: string | null
          primary_color?: string | null
          slug: string
          timezone?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          logo_url?: string | null
          name?: string
          owner_id?: string | null
          plan?: string | null
          primary_color?: string | null
          slug?: string
          timezone?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      create_tenant_for_user: {
        Args: { p_full_name?: string; p_name: string; p_slug: string }
        Returns: string
      }
      current_tenant_id: { Args: Record<PropertyKey, never>; Returns: string }
      dashboard_metrics: { Args: Record<PropertyKey, never>; Returns: Json }
    }
    Enums: {
      [_ in never]: never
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
    Enums: {},
  },
} as const

