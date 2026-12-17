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
          config: NonNullable<Json>
          created_at: string
          created_by: string | null
          current_task: string | null
          id: string
          is_demo: boolean
          last_run_at: string | null
          name: string
          role: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          config?: NonNullable<Json>
          created_at?: string
          created_by?: string | null
          current_task?: string | null
          id?: string
          is_demo?: boolean
          last_run_at?: string | null
          name: string
          role: string
          status?: string
          updated_at?: string
        }
        Update: {
          config?: NonNullable<Json>
          created_at?: string
          created_by?: string | null
          current_task?: string | null
          id?: string
          is_demo?: boolean
          last_run_at?: string | null
          name?: string
          role?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      app_settings: {
        Row: {
          description: string
          is_demo: boolean
          key: string
          updated_at: string
          updated_by: string | null
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          description: string
          is_demo?: boolean
          key: string
          updated_at?: string
          updated_by?: string | null
          value: NonNullable<Json>
        }
        Update: {
          description?: string
          is_demo?: boolean
          key?: string
          updated_at?: string
          updated_by?: string | null
          value?: NonNullable<Json>
        }
        Relationships: []
      }
      audit_events: {
        Row: {
          actor_id: string | null
          actor_label: string
          created_at: string
          details: NonNullable<Json>
          event_type: string
          hash: string
          id: string
          is_demo: boolean
          previous_hash: string | null
          sequence: number
          trace_id: string | null
        }
        ComputedFields: never
        Insert: {
          actor_id?: string | null
          actor_label: string
          created_at?: string
          details?: NonNullable<Json>
          event_type: string
          hash: string
          id?: string
          is_demo?: boolean
          previous_hash?: string | null
          sequence?: number
          trace_id?: string | null
        }
        Update: {
          actor_id?: string | null
          actor_label?: string
          created_at?: string
          details?: NonNullable<Json>
          event_type?: string
          hash?: string
          id?: string
          is_demo?: boolean
          previous_hash?: string | null
          sequence?: number
          trace_id?: string | null
        }
        Relationships: []
      }
      datasets: {
        Row: {
          created_at: string
          created_by: string | null
          description: string
          id: string
          is_demo: boolean
          kind: string
          name: string
          updated_at: string
          version: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          description: string
          id?: string
          is_demo?: boolean
          kind: string
          name: string
          updated_at?: string
          version?: number
        }
        Update: {
          created_at?: string
          created_by?: string | null
          description?: string
          id?: string
          is_demo?: boolean
          kind?: string
          name?: string
          updated_at?: string
          version?: number
        }
        Relationships: []
      }
      deployments: {
        Row: {
          actor_id: string | null
          actor_label: string
          confirmation_text: string
          created_at: string
          id: string
          is_demo: boolean
          previous_version_id: string | null
          reason: string
          status: string
          strategy_version_id: string
        }
        ComputedFields: never
        Insert: {
          actor_id?: string | null
          actor_label: string
          confirmation_text: string
          created_at?: string
          id?: string
          is_demo?: boolean
          previous_version_id?: string | null
          reason: string
          status: string
          strategy_version_id: string
        }
        Update: {
          actor_id?: string | null
          actor_label?: string
          confirmation_text?: string
          created_at?: string
          id?: string
          is_demo?: boolean
          previous_version_id?: string | null
          reason?: string
          status?: string
          strategy_version_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "deployments_previous_version_id_fkey"
            columns: ["previous_version_id"]
            isOneToOne: false
            referencedRelation: "strategy_versions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deployments_strategy_version_id_fkey"
            columns: ["strategy_version_id"]
            isOneToOne: false
            referencedRelation: "strategy_versions"
            referencedColumns: ["id"]
          },
        ]
      }
      drift_snapshots: {
        Row: {
          baseline_version_id: string
          changed_cases: number
          changed_output_ratio: number
          created_at: string
          dataset_id: string
          examples: NonNullable<Json>
          id: string
          is_demo: boolean
          output_signatures: NonNullable<Json>
          strategy_version_id: string
          threshold: number
          threshold_breach: boolean
          total_cases: number
        }
        ComputedFields: never
        Insert: {
          baseline_version_id: string
          changed_cases: number
          changed_output_ratio: number
          created_at?: string
          dataset_id: string
          examples?: NonNullable<Json>
          id?: string
          is_demo?: boolean
          output_signatures?: NonNullable<Json>
          strategy_version_id: string
          threshold: number
          threshold_breach: boolean
          total_cases: number
        }
        Update: {
          baseline_version_id?: string
          changed_cases?: number
          changed_output_ratio?: number
          created_at?: string
          dataset_id?: string
          examples?: NonNullable<Json>
          id?: string
          is_demo?: boolean
          output_signatures?: NonNullable<Json>
          strategy_version_id?: string
          threshold?: number
          threshold_breach?: boolean
          total_cases?: number
        }
        Relationships: [
          {
            foreignKeyName: "drift_snapshots_baseline_version_id_fkey"
            columns: ["baseline_version_id"]
            isOneToOne: false
            referencedRelation: "strategy_versions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "drift_snapshots_dataset_id_fkey"
            columns: ["dataset_id"]
            isOneToOne: false
            referencedRelation: "datasets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "drift_snapshots_strategy_version_id_fkey"
            columns: ["strategy_version_id"]
            isOneToOne: false
            referencedRelation: "strategy_versions"
            referencedColumns: ["id"]
          },
        ]
      }
      evaluation_results: {
        Row: {
          actual_output: string
          created_at: string
          expected_output: string
          failure_reason: string | null
          id: string
          input: string
          is_demo: boolean
          latency_ms: number | null
          passed: boolean
          run_id: string
          score: number
          test_case_id: string
        }
        ComputedFields: never
        Insert: {
          actual_output: string
          created_at?: string
          expected_output: string
          failure_reason?: string | null
          id?: string
          input: string
          is_demo?: boolean
          latency_ms?: number | null
          passed: boolean
          run_id: string
          score: number
          test_case_id: string
        }
        Update: {
          actual_output?: string
          created_at?: string
          expected_output?: string
          failure_reason?: string | null
          id?: string
          input?: string
          is_demo?: boolean
          latency_ms?: number | null
          passed?: boolean
          run_id?: string
          score?: number
          test_case_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "evaluation_results_run_id_fkey"
            columns: ["run_id"]
            isOneToOne: false
            referencedRelation: "experiment_runs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "evaluation_results_test_case_id_fkey"
            columns: ["test_case_id"]
            isOneToOne: false
            referencedRelation: "test_cases"
            referencedColumns: ["id"]
          },
        ]
      }
      experiment_runs: {
        Row: {
          baseline_score: number | null
          completed_at: string | null
          coverage: number | null
          error: string | null
          experiment_id: string
          id: string
          is_demo: boolean
          latency_ms: number | null
          regression_delta: number | null
          score: number | null
          started_at: string | null
          status: string
          suite_type: string
          trace_id: string
        }
        ComputedFields: never
        Insert: {
          baseline_score?: number | null
          completed_at?: string | null
          coverage?: number | null
          error?: string | null
          experiment_id: string
          id?: string
          is_demo?: boolean
          latency_ms?: number | null
          regression_delta?: number | null
          score?: number | null
          started_at?: string | null
          status?: string
          suite_type: string
          trace_id: string
        }
        Update: {
          baseline_score?: number | null
          completed_at?: string | null
          coverage?: number | null
          error?: string | null
          experiment_id?: string
          id?: string
          is_demo?: boolean
          latency_ms?: number | null
          regression_delta?: number | null
          score?: number | null
          started_at?: string | null
          status?: string
          suite_type?: string
          trace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "experiment_runs_experiment_id_fkey"
            columns: ["experiment_id"]
            isOneToOne: false
            referencedRelation: "experiments"
            referencedColumns: ["id"]
          },
        ]
      }
      experiments: {
        Row: {
          baseline_version_id: string
          candidate_version_id: string
          created_at: string
          created_by: string | null
          hypothesis: string
          id: string
          is_demo: boolean
          name: string
          regression_dataset_id: string
          status: string
          strategy_changes: NonNullable<Json>
          success_criteria: NonNullable<Json>
          updated_at: string
          validation_dataset_id: string
        }
        ComputedFields: never
        Insert: {
          baseline_version_id: string
          candidate_version_id: string
          created_at?: string
          created_by?: string | null
          hypothesis: string
          id?: string
          is_demo?: boolean
          name: string
          regression_dataset_id: string
          status?: string
          strategy_changes: NonNullable<Json>
          success_criteria: NonNullable<Json>
          updated_at?: string
          validation_dataset_id: string
        }
        Update: {
          baseline_version_id?: string
          candidate_version_id?: string
          created_at?: string
          created_by?: string | null
          hypothesis?: string
          id?: string
          is_demo?: boolean
          name?: string
          regression_dataset_id?: string
          status?: string
          strategy_changes?: NonNullable<Json>
          success_criteria?: NonNullable<Json>
          updated_at?: string
          validation_dataset_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "experiments_baseline_version_id_fkey"
            columns: ["baseline_version_id"]
            isOneToOne: false
            referencedRelation: "strategy_versions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "experiments_candidate_version_id_fkey"
            columns: ["candidate_version_id"]
            isOneToOne: false
            referencedRelation: "strategy_versions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "experiments_regression_dataset_id_fkey"
            columns: ["regression_dataset_id"]
            isOneToOne: false
            referencedRelation: "datasets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "experiments_validation_dataset_id_fkey"
            columns: ["validation_dataset_id"]
            isOneToOne: false
            referencedRelation: "datasets"
            referencedColumns: ["id"]
          },
        ]
      }
      knowledge_records: {
        Row: {
          content: string
          created_at: string
          created_by: string | null
          id: string
          is_demo: boolean
          previous_version_id: string | null
          provenance: NonNullable<Json>
          record_type: string
          source: string
          status: string
          tags: string[]
          title: string
          updated_at: string
          version: number
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string
          created_by?: string | null
          id?: string
          is_demo?: boolean
          previous_version_id?: string | null
          provenance?: NonNullable<Json>
          record_type?: string
          source: string
          status?: string
          tags?: string[]
          title: string
          updated_at?: string
          version?: number
        }
        Update: {
          content?: string
          created_at?: string
          created_by?: string | null
          id?: string
          is_demo?: boolean
          previous_version_id?: string | null
          provenance?: NonNullable<Json>
          record_type?: string
          source?: string
          status?: string
          tags?: string[]
          title?: string
          updated_at?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "knowledge_records_previous_version_id_fkey"
            columns: ["previous_version_id"]
            isOneToOne: false
            referencedRelation: "knowledge_records"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          display_name: string
          id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_name?: string
          id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          display_name?: string
          id?: string
          updated_at?: string
        }
        Relationships: []
      }
      strategy_versions: {
        Row: {
          config: NonNullable<Json>
          created_at: string
          created_by: string | null
          id: string
          is_demo: boolean
          is_known_good: boolean
          name: string
          parent_id: string | null
          status: string
          version_label: string
        }
        ComputedFields: never
        Insert: {
          config: NonNullable<Json>
          created_at?: string
          created_by?: string | null
          id?: string
          is_demo?: boolean
          is_known_good?: boolean
          name: string
          parent_id?: string | null
          status?: string
          version_label: string
        }
        Update: {
          config?: NonNullable<Json>
          created_at?: string
          created_by?: string | null
          id?: string
          is_demo?: boolean
          is_known_good?: boolean
          name?: string
          parent_id?: string | null
          status?: string
          version_label?: string
        }
        Relationships: [
          {
            foreignKeyName: "strategy_versions_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "strategy_versions"
            referencedColumns: ["id"]
          },
        ]
      }
      test_cases: {
        Row: {
          active: boolean
          created_at: string
          created_by: string | null
          dataset_id: string
          expected_result: string
          id: string
          input: string
          is_demo: boolean
          tags: string[]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          created_by?: string | null
          dataset_id: string
          expected_result: string
          id?: string
          input: string
          is_demo?: boolean
          tags?: string[]
          updated_at?: string
        }
        Update: {
          active?: boolean
          created_at?: string
          created_by?: string | null
          dataset_id?: string
          expected_result?: string
          id?: string
          input?: string
          is_demo?: boolean
          tags?: string[]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "test_cases_dataset_id_fkey"
            columns: ["dataset_id"]
            isOneToOne: false
            referencedRelation: "datasets"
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
      workflow_steps: {
        Row: {
          agent_id: string
          completed_at: string | null
          error: string | null
          id: string
          input: NonNullable<Json>
          is_demo: boolean
          output: NonNullable<Json>
          sequence: number
          started_at: string | null
          status: string
          trace_id: string
          workflow_id: string
        }
        ComputedFields: never
        Insert: {
          agent_id: string
          completed_at?: string | null
          error?: string | null
          id?: string
          input?: NonNullable<Json>
          is_demo?: boolean
          output?: NonNullable<Json>
          sequence: number
          started_at?: string | null
          status?: string
          trace_id: string
          workflow_id: string
        }
        Update: {
          agent_id?: string
          completed_at?: string | null
          error?: string | null
          id?: string
          input?: NonNullable<Json>
          is_demo?: boolean
          output?: NonNullable<Json>
          sequence?: number
          started_at?: string | null
          status?: string
          trace_id?: string
          workflow_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "workflow_steps_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "agents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workflow_steps_workflow_id_fkey"
            columns: ["workflow_id"]
            isOneToOne: false
            referencedRelation: "workflows"
            referencedColumns: ["id"]
          },
        ]
      }
      workflows: {
        Row: {
          active_version_id: string | null
          completed_at: string | null
          created_at: string
          created_by: string | null
          id: string
          is_demo: boolean
          mode: string
          name: string
          objective: string
          status: string
          trace_id: string
        }
        ComputedFields: never
        Insert: {
          active_version_id?: string | null
          completed_at?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          is_demo?: boolean
          mode?: string
          name: string
          objective: string
          status?: string
          trace_id: string
        }
        Update: {
          active_version_id?: string | null
          completed_at?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          is_demo?: boolean
          mode?: string
          name?: string
          objective?: string
          status?: string
          trace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "workflows_active_version_id_fkey"
            columns: ["active_version_id"]
            isOneToOne: false
            referencedRelation: "strategy_versions"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      append_audit_event: {
        Args: {
          p_actor_id: string
          p_actor_label: string
          p_details: Json
          p_event_type: string
          p_is_demo?: boolean
          p_trace_id: string
        }
        Returns: string
      }
      commit_deployment: {
        Args: {
          p_confirmation: string
          p_experiment_id: string
          p_reason: string
        }
        Returns: string
      }
      commit_rollback: {
        Args: {
          p_confirmation: string
          p_reason: string
          p_target_version_id: string
        }
        Returns: string
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "operator" | "viewer"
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
      app_role: ["admin", "operator", "viewer"],
    },
  },
} as const