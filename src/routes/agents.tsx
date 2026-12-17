import { useEffect, useState } from "react";
import { createFileRoute, Link, type ErrorComponentProps } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { LoaderCircle, Play } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { workspaceQueryOptions, outputCitations, outputText } from "@/lib/workspace";
import { runWorkflow } from "@/lib/workflow.functions";
import { useAuth } from "@/hooks/use-auth";
import { InlineError, PageHeader, Section, StatusBadge, EmptyState, formatTime, statusTone } from "@/components/evocore/primitives";

export const Route = createFileRoute("/agents")({
  loader: ({ context }) => context.queryClient.ensureQueryData(workspaceQueryOptions),
  head: () => ({ meta: [
    { title: "Agent Orchestrator | EVOCORE" }, { name: "description", content: "Run Planner, Researcher, Critic, Verifier, and Synthesizer stages with persisted traces and transparent demo or live model execution." },
    { property: "og:title", content: "EVOCORE Agent Orchestrator" }, { property: "og:description", content: "Sequential specialized-agent workflows with auditable inputs, outputs, and trace IDs." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: AgentsPage,
  errorComponent: ({ error }: ErrorComponentProps) => <InlineError message={error instanceof Error ? error.message : "Agent data could not be loaded."} />,
  notFoundComponent: () => <InlineError message="Agent registry was not found." />,
});

function AgentsPage() {
  const { data } = useSuspenseQuery(workspaceQueryOptions);
  const { user, canOperate } = useAuth();
  const queryClient = useQueryClient();
  const runWorkflowFn = useServerFn(runWorkflow);
  const [objective, setObjective] = useState("Assess whether verifier-first synthesis improves grounding without weakening deployment safety.");
  const [mode, setMode] = useState<"demo" | "live">("demo");
  const [selectedId, setSelectedId] = useState<string | null>(data.workflows[0]?.id ?? null);
  useEffect(() => { if (!selectedId && data.workflows[0]) setSelectedId(data.workflows[0].id); }, [data.workflows, selectedId]);
  const mutation = useMutation({
    mutationFn: runWorkflowFn,
    onSuccess: (result) => {
      setSelectedId(result.workflowId);
      toast.success(result.mode === "demo" ? "Deterministic workflow recorded" : "Live model workflow recorded", { description: result.traceId });
      void queryClient.invalidateQueries({ queryKey: ["evocore", "workspace"] });
    },
  });
  const selected = data.workflows.find((workflow) => workflow.id === selectedId) ?? data.workflows[0];
  const steps = selected ? data.workflowSteps.filter((step) => step.workflow_id === selected.id).sort((a, b) => a.sequence - b.sequence) : [];
  const submit = () => {
    if (objective.trim().length < 10) { toast.error("Objective must contain at least 10 characters"); return; }
    mutation.mutate({ data: { objective, mode } });
  };
  return <>
    <PageHeader eyebrow="Controlled execution" title="Agent Orchestrator" description="Five specialized stages execute sequentially. Every stage persists its input, output, status, timestamps, and trace ID; demo stages are explicitly simulated." />
    <div className="grid gap-7 xl:grid-cols-[minmax(0,1.5fr)_minmax(340px,1fr)]">
      <div className="space-y-7">
        <Section title="New workflow" description="Choose deterministic demo execution or real Lovable AI Gateway calls. Live runs may incur model usage.">
          {!user && <div className="mb-4"><InlineError message="Sign in as an operator to run a workflow. Seeded traces remain available below." /></div>}
          <div className="space-y-4 rounded-md border border-border bg-card/40 p-4">
            <div><Label htmlFor="objective">Research objective</Label><Textarea id="objective" value={objective} onChange={(event) => setObjective(event.target.value)} className="mt-2 min-h-24 bg-background" maxLength={1200} /></div>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between"><div className="w-full sm:w-64"><Label>Execution mode</Label><Select value={mode} onValueChange={(value) => setMode(value as "demo" | "live")}><SelectTrigger className="mt-2 bg-background"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="demo">Deterministic demo · simulated</SelectItem><SelectItem value="live">Live model · real calls</SelectItem></SelectContent></Select></div><Button onClick={submit} disabled={!canOperate || mutation.isPending}>{mutation.isPending ? <LoaderCircle className="animate-spin" /> : <Play />}{mutation.isPending ? "Running stages…" : "Run five-stage workflow"}</Button></div>
            {mutation.isError && <InlineError message={mutation.error.message} />}
          </div>
        </Section>
        <Section title="Agent registry" description="Configuration is declarative; agents cannot modify application source code.">
          <div className="overflow-x-auto rounded-md border border-border scrollbar-subtle"><table className="w-full min-w-[720px] text-left"><thead className="bg-card/60 font-mono text-[10px] uppercase tracking-wider text-muted-foreground"><tr><th className="px-4 py-3 font-medium">Agent / role</th><th className="px-4 py-3 font-medium">Status</th><th className="px-4 py-3 font-medium">Current task</th><th className="px-4 py-3 font-medium">Last run</th><th className="px-4 py-3 font-medium">Configuration</th></tr></thead><tbody className="divide-y divide-border">{data.agents.map((agent) => <tr key={agent.id}><td className="px-4 py-3"><p className="text-xs font-medium">{agent.name}</p><p className="mt-0.5 font-mono text-[10px] text-primary">{agent.role}</p></td><td className="px-4 py-3"><StatusBadge tone={statusTone(agent.status)} dot>{agent.status}</StatusBadge></td><td className="max-w-52 px-4 py-3 text-xs text-muted-foreground">{agent.current_task ?? "Awaiting assignment"}</td><td className="px-4 py-3 text-[11px] text-muted-foreground">{formatTime(agent.last_run_at)}</td><td className="max-w-56 px-4 py-3"><code className="block truncate font-mono text-[10px] text-muted-foreground">{JSON.stringify(agent.config)}</code></td></tr>)}</tbody></table></div>
        </Section>
      </div>
      <div className="space-y-7">
        <Section title="Workflow traces" description={`${data.workflows.length} recent runs`}>
          {data.workflows.length ? <div className="max-h-72 space-y-1 overflow-y-auto scrollbar-subtle">{data.workflows.map((workflow) => <button key={workflow.id} onClick={() => setSelectedId(workflow.id)} className={`w-full rounded-md border p-3 text-left transition-colors ${selected?.id === workflow.id ? "border-primary/40 bg-primary/5" : "border-transparent hover:bg-card"}`}><div className="flex items-center justify-between gap-2"><p className="truncate text-xs font-medium">{workflow.name}</p><StatusBadge tone={statusTone(workflow.status)}>{workflow.status}</StatusBadge></div><p className="mt-1 truncate font-mono text-[9px] text-muted-foreground">{workflow.trace_id} · {workflow.mode.toUpperCase()}</p></button>)}</div> : <EmptyState title="No workflow traces" description="Run a workflow to create a durable trace." />}
        </Section>
        {selected && <Section title="Trace inspector" description={`${selected.trace_id} · ${selected.mode === "demo" ? "Simulated deterministic outputs" : "Real model outputs"}`}>
          <div className="space-y-0">{steps.length ? steps.map((step) => { const agent = data.agents.find((item) => item.id === step.agent_id); const citations = outputCitations(step.output); return <article key={step.id} className="relative border-l border-border pb-5 pl-5 last:pb-0"><span className={`absolute -left-[5px] top-1 size-2.5 rounded-full ${step.status === "completed" ? "bg-success" : step.status === "failed" ? "bg-destructive" : "bg-warning"}`} /><div className="flex items-center justify-between gap-2"><h3 className="text-xs font-medium">{step.sequence}. {agent?.role}</h3><StatusBadge tone={statusTone(step.status)}>{step.status}</StatusBadge></div><p className="mt-2 whitespace-pre-wrap text-[11px] leading-5 text-muted-foreground">{step.error ?? outputText(step.output)}</p>{citations.length > 0 && <div className="mt-2 flex flex-wrap gap-1">{citations.map((id) => <Link key={id} to="/knowledge" className="rounded border border-border px-1.5 py-0.5 font-mono text-[9px] text-primary">[{id.slice(0, 8)}…]</Link>)}</div>}<p className="mt-2 font-mono text-[9px] text-muted-foreground">{formatTime(step.started_at)} → {formatTime(step.completed_at)}</p></article>; }) : <p className="text-xs text-muted-foreground">Waiting for persisted stages.</p>}</div>
        </Section>}
      </div>
    </div>
  </>;
}