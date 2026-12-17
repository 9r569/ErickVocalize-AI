import { createFileRoute, Link, type ErrorComponentProps } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowRight, FlaskConical, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { workspaceQueryOptions, getSystemConfig } from "@/lib/workspace";
import { InlineError, MetricStrip, PageHeader, Section, StatusBadge, formatScore, formatTime, shortId, statusTone } from "@/components/evocore/primitives";

export const Route = createFileRoute("/")({
  loader: ({ context }) => context.queryClient.ensureQueryData(workspaceQueryOptions),
  head: () => ({ meta: [
    { title: "System Overview | EVOCORE" }, { name: "description", content: "Monitor EVOCORE system posture, active strategy, evaluation results, behavior drift, agents, releases, and audit activity." },
    { property: "og:title", content: "EVOCORE System Overview" }, { property: "og:description", content: "A measurable control plane for agent research, evaluation, and operator-gated releases." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: OverviewPage,
  errorComponent: ({ error }: ErrorComponentProps) => <InlineError message={error instanceof Error ? error.message : "Overview could not be loaded."} />,
  notFoundComponent: () => <InlineError message="Overview data was not found." />,
});

function OverviewPage() {
  const { data } = useSuspenseQuery(workspaceQueryOptions);
  const config = getSystemConfig(data);
  const activeVersion = data.versions.find((version) => version.status === "active");
  const latestRun = data.experimentRuns.find((run) => run.suite_type === "validation" && run.status === "passed") ?? data.experimentRuns[0];
  const latestDrift = data.driftSnapshots[0];
  const pending = data.experiments.filter((experiment) => ["draft", "queued", "running"].includes(experiment.status)).length;
  const latestWorkflow = data.workflows[0];
  const gates = [
    { label: "Validation quality", detail: `Minimum ${(config.minValidationScore * 100).toFixed(0)}%`, passed: Boolean(latestRun && latestRun.score !== null && latestRun.score >= config.minValidationScore) },
    { label: "Holdout regression", detail: "Independent reserved suite", passed: data.experimentRuns.some((run) => run.suite_type === "regression" && run.status === "passed") },
    { label: "Rule-based safety", detail: "Required before release", passed: config.safetyPassRequired },
    { label: "Operator confirmation", detail: "Administrator only", passed: true },
  ];
  return <>
    <PageHeader eyebrow="System posture / live workspace" title="Research operations, with evidence before evolution." description="Coordinate specialized agents, compare strategy versions against separated evaluation suites, and release only through measurable, reversible gates. This is controlled orchestration—not AGI or autonomous code modification." actions={<><Button asChild variant="outline"><Link to="/experiments"><FlaskConical />New experiment</Link></Button><Button asChild><Link to="/agents"><Play />Run workflow</Link></Button></>} />
    <MetricStrip items={[
      { label: "System health", value: "Operational", detail: "Database and policy engine", tone: "positive" },
      { label: "Active strategy", value: activeVersion?.version_label ?? "None", detail: activeVersion?.name ?? "No active version" },
      { label: "Latest evaluation", value: formatScore(latestRun?.score ?? null), detail: latestRun?.suite_type ?? "No runs" },
      { label: "Drift status", value: latestDrift?.threshold_breach ? "Review required" : "Within threshold", detail: latestDrift ? `${(Number(latestDrift.changed_output_ratio) * 100).toFixed(1)}% changed` : "No snapshots", tone: latestDrift?.threshold_breach ? "warning" : "positive" },
      { label: "Registered agents", value: String(data.agents.length), detail: "Five specialized roles" },
      { label: "Pending experiments", value: String(pending), detail: `${data.experiments.filter((item) => item.status === "eligible").length} deployment eligible` },
    ]} />
    <div className="mt-7 grid gap-7 xl:grid-cols-[minmax(0,1.65fr)_minmax(300px,1fr)]">
      <div className="space-y-7">
        <Section title="Active release gates" description="Current policy configuration. A passing signal here does not deploy anything by itself." action={<StatusBadge tone="info">Operator controlled</StatusBadge>}>
          <div className="grid gap-px overflow-hidden rounded-md border border-border bg-border sm:grid-cols-2">{gates.map((gate) => <div key={gate.label} className="flex items-center justify-between bg-card px-4 py-3"><div><p className="text-xs font-medium">{gate.label}</p><p className="mt-1 text-[11px] text-muted-foreground">{gate.detail}</p></div><StatusBadge tone={gate.passed ? "positive" : "negative"}>{gate.passed ? "Ready" : "Blocked"}</StatusBadge></div>)}</div>
          <div className="mt-4 flex flex-col gap-3 rounded-md border border-primary/20 bg-primary/5 p-4 sm:flex-row sm:items-center sm:justify-between"><div><p className="text-xs font-medium text-primary">Deployment remains a human decision</p><p className="mt-1 text-[11px] leading-5 text-muted-foreground">Candidate configurations are data. EVOCORE never deploys arbitrary executable code.</p></div><Button asChild variant="outline" size="sm"><Link to="/versions">Inspect versions<ArrowRight /></Link></Button></div>
        </Section>
        <Section title="Recent workflow" description={latestWorkflow ? `${latestWorkflow.trace_id} · ${latestWorkflow.mode === "demo" ? "Deterministic simulated stages" : "Live model stages"}` : "No workflow has run yet"} action={<Button asChild variant="ghost" size="sm"><Link to="/agents">Open orchestrator<ArrowRight /></Link></Button>}>
          {latestWorkflow ? <div className="rounded-md border border-border"><div className="flex flex-col gap-3 border-b border-border bg-card/50 p-4 sm:flex-row sm:items-center sm:justify-between"><div><p className="text-sm font-medium">{latestWorkflow.objective}</p><p className="mt-1 font-mono text-[10px] text-muted-foreground">{formatTime(latestWorkflow.created_at)}</p></div><StatusBadge tone={statusTone(latestWorkflow.status)} dot>{latestWorkflow.status}</StatusBadge></div><div className="divide-y divide-border">{data.workflowSteps.filter((step) => step.workflow_id === latestWorkflow.id).map((step) => { const agent = data.agents.find((item) => item.id === step.agent_id); return <div key={step.id} className="grid grid-cols-[28px_minmax(0,1fr)_auto] items-center gap-3 px-4 py-3"><span className="font-mono text-[10px] text-muted-foreground">{String(step.sequence).padStart(2, "0")}</span><div className="min-w-0"><p className="text-xs font-medium">{agent?.role ?? "Agent"}</p><p className="truncate text-[11px] text-muted-foreground">{shortId(step.trace_id, 18)}</p></div><StatusBadge tone={statusTone(step.status)}>{step.status}</StatusBadge></div>; })}</div></div> : <p className="text-sm text-muted-foreground">Run the orchestrator to create the first trace.</p>}
        </Section>
      </div>
      <div className="space-y-7">
        <Section title="Deployment history" description="Immutable configuration transitions" action={<Link to="/versions" className="text-xs text-primary">View all</Link>}>
          <div className="space-y-4">{data.deployments.slice(0, 4).map((deployment) => { const version = data.versions.find((item) => item.id === deployment.strategy_version_id); return <div key={deployment.id} className="border-l border-border pl-4"><div className="flex items-center justify-between gap-2"><p className="font-mono text-xs font-medium">{version?.version_label ?? shortId(deployment.strategy_version_id)}</p><StatusBadge tone={statusTone(deployment.status)}>{deployment.status}</StatusBadge></div><p className="mt-1 line-clamp-2 text-[11px] leading-5 text-muted-foreground">{deployment.reason}</p><p className="mt-1 text-[10px] text-muted-foreground">{deployment.actor_label} · {formatTime(deployment.created_at)}</p></div>; })}</div>
        </Section>
        <Section title="Recent audit events" description="Append-only, hash-chained records" action={<Link to="/audit" className="text-xs text-primary">Audit trail</Link>}>
          <div className="space-y-3">{data.auditEvents.slice(0, 6).map((event) => <div key={event.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 border-b border-border pb-3 last:border-0 last:pb-0"><div className="min-w-0"><p className="truncate font-mono text-[11px] text-foreground">{event.event_type}</p><p className="mt-1 truncate text-[10px] text-muted-foreground">{event.actor_label} · {event.trace_id ?? "No trace"}</p></div><time className="text-[10px] text-muted-foreground">{formatTime(event.created_at)}</time></div>)}</div>
        </Section>
      </div>
    </div>
  </>;
}