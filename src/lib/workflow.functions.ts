import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { requireRole, recordAudit } from "./server-utils.server";
import type { Database } from "@/integrations/supabase/types";

const roles = ["Planner", "Researcher", "Critic", "Verifier", "Synthesizer"] as const;

function demoStage(role: typeof roles[number], objective: string, knowledgeIds: string[]) {
  const citations = role === "Planner" || role === "Verifier" ? [] : knowledgeIds.slice(0, 2);
  const text: Record<typeof roles[number], string> = {
    Planner: `Deterministic plan for “${objective}”: retrieve internal evidence, challenge the interpretation, verify constraints, then produce a cited synthesis.`,
    Researcher: "Deterministic retrieval completed against active durable knowledge. Relevant internal record IDs are attached; no external search was performed.",
    Critic: "Deterministic critique found no permission to treat output drift as a quality regression or to bypass release gates. Unsupported claims must be removed.",
    Verifier: "Deterministic checks passed: required citations are present, release gates remain mandatory, and no executable configuration is requested.",
    Synthesizer: `Deterministic synthesis: the objective was decomposed and grounded in internal knowledge. This is a simulated agent result, not a model-generated research conclusion.`,
  };
  return { text: text[role], citations, simulated: true };
}

export const runWorkflow = createServerFn({ method: "POST" })
  .inputValidator((data) => z.object({ objective: z.string().trim().min(10).max(1200), mode: z.enum(["demo", "live"]) }).parse(data))
  .middleware([requireSupabaseAuth])
  .handler(async ({ data, context }) => {
    await requireRole(context.supabase, context.userId, ["admin", "operator"]);
    if (data.mode === "live") {
      const { isLiveModelConfigured } = await import("./model.server");
      if (!isLiveModelConfigured()) throw new Error("No model credential is configured. Run deterministic demo mode instead.");
    }
    const traceId = `TR-${crypto.randomUUID()}`;
    const [{ data: agents, error: agentsError }, { data: activeVersion }, { data: knowledge }] = await Promise.all([
      context.supabase.from("agents").select("*").in("role", [...roles]),
      context.supabase.from("strategy_versions").select("*").eq("status", "active").order("created_at", { ascending: false }).limit(1).maybeSingle(),
      context.supabase.from("knowledge_records").select("id,title,content,source").eq("status", "active").eq("record_type", "durable").limit(6),
    ]);
    if (agentsError) throw new Error(agentsError.message);
    const orderedAgents = roles.map((role) => agents?.find((agent: Database["public"]["Tables"]["agents"]["Row"]) => agent.role === role));
    if (orderedAgents.some((agent) => !agent)) throw new Error("The five required agent roles are not all registered");
    const { data: workflow, error: workflowError } = await context.supabase.from("workflows").insert({
      name: data.objective.slice(0, 72), objective: data.objective, status: "running", mode: data.mode,
      active_version_id: activeVersion?.id ?? null, trace_id: traceId, created_by: context.userId, is_demo: false,
    }).select().single();
    if (workflowError || !workflow) throw new Error(workflowError?.message ?? "Workflow could not be created");

    const previousOutputs: string[] = [];
    const knowledgeIds = (knowledge ?? []).map((record: Pick<Database["public"]["Tables"]["knowledge_records"]["Row"], "id" | "title" | "content" | "source">) => record.id);
    try {
      for (const [index, agent] of orderedAgents.entries()) {
        if (!agent) continue;
        const role = roles[index] ?? "Planner";
        const input = { objective: data.objective, previousOutputs, knowledgeRecordIds: knowledgeIds, simulated: data.mode === "demo" };
        const { data: step, error: stepError } = await context.supabase.from("workflow_steps").insert({
          workflow_id: workflow.id, agent_id: agent.id, sequence: index + 1, status: "running", input,
          output: {}, trace_id: traceId, is_demo: false, started_at: new Date().toISOString(),
        }).select().single();
        if (stepError || !step) throw new Error(stepError?.message ?? "Workflow step could not be created");
        let output: { text: string; citations: string[]; simulated: boolean };
        if (data.mode === "demo") {
          output = demoStage(role, data.objective, knowledgeIds);
        } else {
          const { generateLiveText } = await import("./model.server");
          const evidence = (knowledge ?? []).map((record: Pick<Database["public"]["Tables"]["knowledge_records"]["Row"], "id" | "title" | "content" | "source">) => `ID ${record.id}\nTITLE ${record.title}\nSOURCE ${record.source}\nCONTENT ${record.content}`).join("\n\n");
          const text = await generateLiveText(
            `You are the ${role} in a controlled research workflow. Perform only this role. Be concise and explicit about uncertainty. Never claim to modify source code or deploy anything. Cite supplied internal knowledge record IDs in square brackets for claims based on them. If evidence is insufficient, say so.`,
            `OBJECTIVE:\n${data.objective}\n\nINTERNAL KNOWLEDGE:\n${evidence}\n\nPREVIOUS AGENT OUTPUTS:\n${previousOutputs.join("\n\n") || "None"}\n\nReturn a single ${role} result with internal record ID citations where relevant.`,
            role === "Critic" || role === "Verifier" ? "medium" : "low",
          );
          output = { text, citations: knowledgeIds.filter((id: string) => text.includes(id)), simulated: false };
        }
        const { error: updateError } = await context.supabase.from("workflow_steps").update({ status: "completed", output, completed_at: new Date().toISOString() }).eq("id", step.id);
        if (updateError) throw new Error(updateError.message);
        previousOutputs.push(`${role}: ${output.text}`);
      }
      await context.supabase.from("workflows").update({ status: "completed", completed_at: new Date().toISOString() }).eq("id", workflow.id);
      await recordAudit({ eventType: "workflow.completed", actorId: context.userId, actorLabel: context.userId, traceId, details: { workflowId: workflow.id, mode: data.mode, stages: roles.length, simulated: data.mode === "demo" } });
      return { workflowId: workflow.id, traceId, mode: data.mode };
    } catch (error) {
      const message = error instanceof Error ? error.message : "Workflow failed";
      await context.supabase.from("workflow_steps").update({ status: "failed", error: message, completed_at: new Date().toISOString() }).eq("workflow_id", workflow.id).eq("status", "running");
      await context.supabase.from("workflows").update({ status: "failed", completed_at: new Date().toISOString() }).eq("id", workflow.id);
      await recordAudit({ eventType: "workflow.failed", actorId: context.userId, actorLabel: context.userId, traceId, details: { workflowId: workflow.id, mode: data.mode, error: message } });
      throw error;
    }
  });