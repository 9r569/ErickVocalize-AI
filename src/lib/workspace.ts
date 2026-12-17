import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Database, Json } from "@/integrations/supabase/types";

type TableName = keyof Database["public"]["Tables"];
export type Row<T extends TableName> = Database["public"]["Tables"][T]["Row"];

export interface WorkspaceData {
  agents: Row<"agents">[];
  workflows: Row<"workflows">[];
  workflowSteps: Row<"workflow_steps">[];
  knowledge: Row<"knowledge_records">[];
  datasets: Row<"datasets">[];
  testCases: Row<"test_cases">[];
  experiments: Row<"experiments">[];
  experimentRuns: Row<"experiment_runs">[];
  evaluationResults: Row<"evaluation_results">[];
  versions: Row<"strategy_versions">[];
  deployments: Row<"deployments">[];
  driftSnapshots: Row<"drift_snapshots">[];
  auditEvents: Row<"audit_events">[];
  settings: Row<"app_settings">[];
}

async function fetchWorkspace(): Promise<WorkspaceData> {
  const [agents, workflows, workflowSteps, knowledge, datasets, testCases, experiments, experimentRuns, evaluationResults, versions, deployments, driftSnapshots, auditEvents, settings] = await Promise.all([
    supabase.from("agents").select("*").order("role"),
    supabase.from("workflows").select("*").order("created_at", { ascending: false }).limit(20),
    supabase.from("workflow_steps").select("*").order("sequence").limit(150),
    supabase.from("knowledge_records").select("*").order("updated_at", { ascending: false }).limit(200),
    supabase.from("datasets").select("*").order("kind"),
    supabase.from("test_cases").select("*").order("created_at").limit(500),
    supabase.from("experiments").select("*").order("created_at", { ascending: false }).limit(100),
    supabase.from("experiment_runs").select("*").order("started_at", { ascending: false }).limit(200),
    supabase.from("evaluation_results").select("*").order("created_at", { ascending: false }).limit(500),
    supabase.from("strategy_versions").select("*").order("created_at", { ascending: false }),
    supabase.from("deployments").select("*").order("created_at", { ascending: false }).limit(100),
    supabase.from("drift_snapshots").select("*").order("created_at", { ascending: false }).limit(100),
    supabase.from("audit_events").select("*").order("sequence", { ascending: false }).limit(200),
    supabase.from("app_settings").select("*"),
  ]);
  const responses = [agents, workflows, workflowSteps, knowledge, datasets, testCases, experiments, experimentRuns, evaluationResults, versions, deployments, driftSnapshots, auditEvents, settings];
  const failed = responses.find((response) => response.error);
  if (failed?.error) throw new Error(failed.error.message);
  return {
    agents: agents.data ?? [], workflows: workflows.data ?? [], workflowSteps: workflowSteps.data ?? [],
    knowledge: knowledge.data ?? [], datasets: datasets.data ?? [], testCases: testCases.data ?? [],
    experiments: experiments.data ?? [], experimentRuns: experimentRuns.data ?? [], evaluationResults: evaluationResults.data ?? [],
    versions: versions.data ?? [], deployments: deployments.data ?? [], driftSnapshots: driftSnapshots.data ?? [],
    auditEvents: auditEvents.data ?? [], settings: settings.data ?? [],
  };
}

export const workspaceQueryOptions = queryOptions({
  queryKey: ["evocore", "workspace"],
  queryFn: fetchWorkspace,
  staleTime: 4_000,
});

export interface SystemConfig {
  provider: string;
  model: string;
  driftThreshold: number;
  minValidationScore: number;
  maxRegressionDelta: number;
  safetyPassRequired: boolean;
}

export function getSystemConfig(data: WorkspaceData): SystemConfig {
  const value = data.settings.find((setting) => setting.key === "system")?.value;
  const config = (value && typeof value === "object" && !Array.isArray(value) ? value : {}) as Record<string, unknown>;
  return {
    provider: typeof config["provider"] === "string" ? config["provider"] : "lovable-ai-gateway",
    model: typeof config["model"] === "string" ? config["model"] : "openai/gpt-6-astra",
    driftThreshold: typeof config["driftThreshold"] === "number" ? config["driftThreshold"] : 0.25,
    minValidationScore: typeof config["minValidationScore"] === "number" ? config["minValidationScore"] : 0.8,
    maxRegressionDelta: typeof config["maxRegressionDelta"] === "number" ? config["maxRegressionDelta"] : 0,
    safetyPassRequired: config["safetyPassRequired"] !== false,
  };
}

export function asRecord(value: Json): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
}

export function outputText(value: Json): string {
  const record = asRecord(value);
  return typeof record["text"] === "string" ? record["text"] : JSON.stringify(value);
}

export function outputCitations(value: Json): string[] {
  const citations = asRecord(value)["citations"];
  return Array.isArray(citations) ? citations.filter((item): item is string => typeof item === "string") : [];
}