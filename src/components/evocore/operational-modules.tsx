import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { runExperimentEvaluation } from "@/lib/evaluation.functions";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Download, Plus, Search, RefreshCw, Archive, Save } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { workspaceQueryOptions, getSystemConfig } from "@/lib/workspace";
import { PageHeader, Section, StatusBadge, EmptyState, InlineError, formatTime, statusTone } from "@/components/evocore/primitives";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

function useRefresh() {
  const client = useQueryClient();
  return () => client.invalidateQueries({ queryKey: ["evocore", "workspace"] });
}

function ErrorText({ error }: { error: unknown }) {
  return error ? <InlineError message={error instanceof Error ? error.message : "The operation failed."} /> : null;
}

export function KnowledgeModule() {
  const { data } = useSuspenseQuery(workspaceQueryOptions);
  const { user, canOperate } = useAuth();
  const refresh = useRefresh();
  const [search, setSearch] = useState("");
  const [title, setTitle] = useState("");
  const [source, setSource] = useState("");
  const [content, setContent] = useState("");
  const [tags, setTags] = useState("");
  const [error, setError] = useState<unknown>(null);
  const rows = data.knowledge.filter((item) => [item.title, item.source, item.content, item.tags.join(" ")].join(" ").toLowerCase().includes(search.toLowerCase()));
  const add = async () => {
    setError(null);
    if (!title.trim() || !source.trim() || !content.trim()) { setError(new Error("Title, source and content are required.")); return; }
    const { error: issue } = await supabase.from("knowledge_records").insert({ title: title.trim(), source: source.trim(), content: content.trim(), tags: tags.split(",").map(x => x.trim()).filter(Boolean), created_by: user?.id ?? null, provenance: { source: source.trim(), capturedAt: new Date().toISOString() }, is_demo: false });
    if (issue) { setError(issue); return; }
    setTitle(""); setSource(""); setContent(""); setTags(""); toast.success("Knowledge record saved"); await refresh();
  };
  const archive = async (id: string) => {
    const { error: issue } = await supabase.from("knowledge_records").update({ status: "archived", updated_at: new Date().toISOString() }).eq("id", id);
    if (issue) { setError(issue); return; } toast.success("Record archived"); await refresh();
  };
  return <>
    <PageHeader eyebrow="Grounded context" title="Knowledge Memory" description="Store sourced records with provenance, tags and version history. Archived records remain available for audit but are excluded from active retrieval." />
    <Section title="Add knowledge" description="Add verified source material. Do not store secrets or credentials.">
      <div className="grid gap-3 md:grid-cols-2">
        <div><Label>Title</Label><Input value={title} onChange={e=>setTitle(e.target.value)} placeholder="Research finding title" className="mt-1"/></div>
        <div><Label>Source / reference</Label><Input value={source} onChange={e=>setSource(e.target.value)} placeholder="URL, document name or origin" className="mt-1"/></div>
        <div className="md:col-span-2"><Label>Content</Label><Textarea value={content} onChange={e=>setContent(e.target.value)} placeholder="Evidence or fact to retain..." className="mt-1 min-h-28"/></div>
        <div><Label>Tags (comma separated)</Label><Input value={tags} onChange={e=>setTags(e.target.value)} placeholder="research, verified, model" className="mt-1"/></div>
        <div className="flex items-end"><Button onClick={add} disabled={!canOperate}><Plus className="mr-2 size-4"/>Save record</Button></div>
      </div>
      <div className="mt-3"><ErrorText error={error}/></div>
    </Section>
    <Section title="Knowledge records" description={`${rows.length} records · Search title, source, content or tags`}>
      <div className="relative mb-4"><Search className="absolute left-3 top-3 size-4 text-muted-foreground"/><Input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search knowledge..." className="pl-9"/></div>
      {rows.length ? <div className="space-y-3">{rows.map(item=><article key={item.id} className="rounded-md border border-border p-4"><div className="flex flex-wrap items-start justify-between gap-3"><div className="min-w-0"><h3 className="text-sm font-semibold">{item.title}</h3><p className="mt-1 text-xs text-muted-foreground">{item.source} · v{item.version} · {formatTime(item.updated_at)}</p></div><div className="flex items-center gap-2"><StatusBadge tone={statusTone(item.status)}>{item.status}</StatusBadge>{item.status==="active" && <Button size="sm" variant="outline" disabled={!canOperate} onClick={()=>void archive(item.id)}><Archive className="mr-1 size-3"/>Archive</Button>}</div></div><p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-muted-foreground">{item.content}</p><div className="mt-3 flex flex-wrap gap-1">{item.tags.map(tag=><span key={tag} className="rounded border border-border px-2 py-1 text-xs text-muted-foreground">{tag}</span>)}</div><p className="mt-2 font-mono text-[10px] text-muted-foreground">ID: {item.id}</p></article>)}</div> : <EmptyState title="No matching records" description="Add a knowledge record or change your search."/>}
    </Section>
  </>;
}

export function EvaluationsModule() {
  const { data } = useSuspenseQuery(workspaceQueryOptions);
  const { user, canOperate } = useAuth();
  const refresh = useRefresh();
  const [datasetName,setDatasetName]=useState(""); const [kind,setKind]=useState("validation"); const [description,setDescription]=useState("");
  const [datasetId,setDatasetId]=useState(""); const [input,setInput]=useState(""); const [expected,setExpected]=useState(""); const [error,setError]=useState<unknown>(null);
  const createDataset=async()=>{setError(null);if(!datasetName.trim()||!description.trim()){setError(new Error("Dataset name and description are required."));return;}const {error:e}=await supabase.from("datasets").insert({name:datasetName.trim(),kind,description:description.trim(),created_by:user?.id??null,is_demo:false});if(e){setError(e);return;}setDatasetName("");setDescription("");toast.success("Dataset created");await refresh();};
  const createCase=async()=>{setError(null);if(!datasetId||!input.trim()||!expected.trim()){setError(new Error("Choose a dataset and provide input plus expected result."));return;}const {error:e}=await supabase.from("test_cases").insert({dataset_id:datasetId,input:input.trim(),expected_result:expected.trim(),created_by:user?.id??null,is_demo:false});if(e){setError(e);return;}setInput("");setExpected("");toast.success("Test case added");await refresh();};
  return <>
    <PageHeader eyebrow="Quality measurement" title="Evaluation Lab" description="Build separate development, validation and holdout datasets. Test cases define expected outcomes; evaluation scores are lexical rubric scores, not semantic truth or model confidence."/>
    <Section title="Create evaluation dataset">
      <div className="grid gap-3 md:grid-cols-3"><div><Label>Name</Label><Input className="mt-1" value={datasetName} onChange={e=>setDatasetName(e.target.value)} placeholder="Validation suite"/></div><div><Label>Suite type</Label><Select value={kind} onValueChange={setKind}><SelectTrigger className="mt-1"><SelectValue/></SelectTrigger><SelectContent><SelectItem value="development">Development</SelectItem><SelectItem value="validation">Validation</SelectItem><SelectItem value="regression">Holdout regression</SelectItem></SelectContent></Select></div><div><Label>Description</Label><Input className="mt-1" value={description} onChange={e=>setDescription(e.target.value)} placeholder="Purpose and coverage"/></div></div><Button className="mt-3" onClick={()=>void createDataset()} disabled={!canOperate}><Plus className="mr-2 size-4"/>Create dataset</Button>
    </Section>
    <Section title="Add test case" description="Keep validation and regression examples in separate datasets to reduce evaluation leakage.">
      <div className="grid gap-3 md:grid-cols-2"><div className="md:col-span-2"><Label>Dataset</Label><Select value={datasetId} onValueChange={setDatasetId}><SelectTrigger className="mt-1"><SelectValue placeholder="Select dataset"/></SelectTrigger><SelectContent>{data.datasets.map(d=><SelectItem key={d.id} value={d.id}>{d.name} · {d.kind}</SelectItem>)}</SelectContent></Select></div><div><Label>Input / prompt</Label><Textarea className="mt-1 min-h-24" value={input} onChange={e=>setInput(e.target.value)}/></div><div><Label>Expected result / required facts</Label><Textarea className="mt-1 min-h-24" value={expected} onChange={e=>setExpected(e.target.value)}/></div></div><Button className="mt-3" onClick={()=>void createCase()} disabled={!canOperate}><Plus className="mr-2 size-4"/>Add test case</Button><div className="mt-3"><ErrorText error={error}/></div>
    </Section>
    <Section title="Datasets and coverage" description={`${data.datasets.length} datasets · ${data.testCases.length} test cases`}>
      <div className="space-y-2">{data.datasets.map(d=>{const count=data.testCases.filter(t=>t.dataset_id===d.id).length;return <div key={d.id} className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-border p-3"><div><p className="text-sm font-medium">{d.name}</p><p className="text-xs text-muted-foreground">{d.description}</p></div><div className="flex items-center gap-3"><StatusBadge>{d.kind}</StatusBadge><span className="font-mono text-xs">{count} cases</span></div></div>})}</div>
    </Section>
    <Section title="Test cases" description="Active expected-output examples">
      <div className="space-y-2">{data.testCases.map((t,i)=><details key={t.id} className="rounded-md border border-border p-3"><summary className="cursor-pointer text-sm"><span className="font-mono text-muted-foreground">#{i+1}</span> {t.input.slice(0,140)}</summary><div className="mt-3 grid gap-3 md:grid-cols-2"><div><p className="text-xs font-semibold">Input</p><p className="mt-1 whitespace-pre-wrap text-xs text-muted-foreground">{t.input}</p></div><div><p className="text-xs font-semibold">Expected</p><p className="mt-1 whitespace-pre-wrap text-xs text-muted-foreground">{t.expected_result}</p></div></div></details>)}</div>
    </Section>
  </>;
}

export function ExperimentsModule() {
  const {data}=useSuspenseQuery(workspaceQueryOptions); const {user,canOperate}=useAuth(); const refresh=useRefresh();
  const runEvaluationFn = useServerFn(runExperimentEvaluation);
  const [name,setName]=useState("");const [hypothesis,setHypothesis]=useState("");const [strategyChange,setStrategyChange]=useState("");const [reasoningEffort,setReasoningEffort]=useState("medium");const [validation,setValidation]=useState("");const [regression,setRegression]=useState("");const [error,setError]=useState<unknown>(null);const [runningId,setRunningId]=useState<string|null>(null);const [runMessage,setRunMessage]=useState<string|null>(null);
  const active=data.versions.find(v=>v.status==="active");
  const create=async()=>{setError(null);if(!name.trim()||!hypothesis.trim()||!strategyChange.trim()||!validation||!regression||!active){setError(new Error("Complete all fields and ensure an active baseline version exists."));return;}if(validation===regression){setError(new Error("Validation and holdout regression datasets must be different."));return;}
    const versionLabel=`candidate-${new Date().toISOString().replace(/[-:.TZ]/g,"").slice(0,14)}-${crypto.randomUUID().slice(0,8)}`;
    const baseConfig = active.config && typeof active.config === "object" && !Array.isArray(active.config) ? active.config : {};
    const candidateConfig = { ...baseConfig, reasoningEffort, strategyInstructions: strategyChange.trim() };
    const {data:candidate,error:ve}=await supabase.from("strategy_versions").insert({version_label:versionLabel,name:`Candidate: ${name.trim()}`,config:candidateConfig,parent_id:active.id,status:"candidate",created_by:user?.id??null,is_demo:false}).select().single();
    if(ve||!candidate){setError(ve??new Error("Candidate version could not be created."));return;}
    const {error:ee}=await supabase.from("experiments").insert({name:name.trim(),hypothesis:hypothesis.trim(),strategy_changes:{description:strategyChange.trim()},success_criteria:{minValidationScore:0.8,maxRegressionDelta:0},validation_dataset_id:validation,regression_dataset_id:regression,baseline_version_id:active.id,candidate_version_id:candidate.id,created_by:user?.id??null,status:"draft",is_demo:false});
    if(ee){setError(ee);return;}setName("");setHypothesis("");setStrategyChange("");setReasoningEffort("medium");toast.success("Experiment created as draft");await refresh();};
  return <>
    <PageHeader eyebrow="Candidate research" title="Experiments" description="Create isolated candidate versions and define separate validation and holdout suites. Creating an experiment does not run tests or authorize deployment."/>
    <Section title="New experiment">
      {!active&&<InlineError message="No active strategy version exists. Create or seed an active baseline before starting experiments."/>}
      <div className="grid gap-3 md:grid-cols-2"><div><Label>Experiment name</Label><Input className="mt-1" value={name} onChange={e=>setName(e.target.value)} placeholder="Verifier-first reasoning"/></div><div><Label>Hypothesis</Label><Input className="mt-1" value={hypothesis} onChange={e=>setHypothesis(e.target.value)} placeholder="What measurable change do you expect?"/></div><div className="md:col-span-2"><Label>Candidate strategy instructions</Label><Textarea className="mt-1 min-h-24" value={strategyChange} onChange={e=>setStrategyChange(e.target.value)} placeholder="Describe exactly how the candidate should change its approach. This is applied to live model prompts, not model weights or executable code."/></div><div><Label>Reasoning effort</Label><Select value={reasoningEffort} onValueChange={setReasoningEffort}><SelectTrigger className="mt-1"><SelectValue/></SelectTrigger><SelectContent><SelectItem value="low">Low</SelectItem><SelectItem value="medium">Medium</SelectItem><SelectItem value="high">High</SelectItem></SelectContent></Select></div><div><Label>Validation dataset</Label><Select value={validation} onValueChange={setValidation}><SelectTrigger className="mt-1"><SelectValue placeholder="Select validation suite"/></SelectTrigger><SelectContent>{data.datasets.filter(d=>d.kind==="validation").map(d=><SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>)}</SelectContent></Select></div><div><Label>Holdout regression dataset</Label><Select value={regression} onValueChange={setRegression}><SelectTrigger className="mt-1"><SelectValue placeholder="Select holdout suite"/></SelectTrigger><SelectContent>{data.datasets.filter(d=>d.kind==="regression").map(d=><SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>)}</SelectContent></Select></div></div><p className="mt-3 text-xs text-muted-foreground">Baseline: {active?.version_label??"Not configured"}. The candidate uses the same immutable base configuration plus the strategy instructions above. Evaluation calls the configured live model and may incur provider usage charges. It does not change model weights or executable code.</p><Button className="mt-3" onClick={()=>void create()} disabled={!canOperate||!active}><Plus className="mr-2 size-4"/>Create draft experiment</Button><div className="mt-3"><ErrorText error={error}/></div>
    </Section>
    <Section title="Experiment register" description={`${data.experiments.length} recorded experiments`}>
      {data.experiments.length?<div className="space-y-3">{data.experiments.map(e=><article key={e.id} className="rounded-md border border-border p-4"><div className="flex flex-wrap items-center justify-between gap-2"><h3 className="text-sm font-semibold">{e.name}</h3><StatusBadge tone={statusTone(e.status)}>{e.status}</StatusBadge></div><p className="mt-2 text-sm text-muted-foreground">{e.hypothesis}</p><div className="mt-3 grid gap-2 text-xs sm:grid-cols-3"><p>Validation: {data.datasets.find(d=>d.id===e.validation_dataset_id)?.name??"Unknown"}</p><p>Holdout: {data.datasets.find(d=>d.id===e.regression_dataset_id)?.name??"Unknown"}</p><p>Runs: {data.experimentRuns.filter(r=>r.experiment_id===e.id).length}</p></div><div className="mt-3 flex flex-wrap items-center gap-3"><Button size="sm" disabled={!canOperate||runningId!==null||!["draft","failed","rejected"].includes(e.status)} onClick={async()=>{setRunningId(e.id);setRunMessage(null);setError(null);try{const result=await runEvaluationFn({data:{experimentId:e.id}});setRunMessage(`Evaluation ${result.status}: validation ${(result.validationScore*100).toFixed(1)}%, regression delta ${(result.regressionDelta*100).toFixed(1)}% (trace ${result.traceId}).`);toast.success(`Evaluation finished: ${result.status}`);await refresh();}catch(err){setError(err);toast.error(err instanceof Error?err.message:"Evaluation failed");}finally{setRunningId(null);}}}>{runningId===e.id?<><RefreshCw className="mr-2 size-4 animate-spin"/>Evaluating…</>:<>Run live evaluation</>}</Button><span className="text-xs text-muted-foreground">Uses up to 90 live model calls (30 validation + 30 baseline/candidate holdout); usage charges may apply. Lexical scoring is not semantic verification.</span></div>{data.experimentRuns.filter(r=>r.experiment_id===e.id).map(run=><div key={run.id} className="mt-3 rounded-md bg-muted/40 p-3"><div className="flex flex-wrap items-center justify-between gap-2"><span className="text-xs font-medium uppercase">{run.suite_type} suite</span><StatusBadge tone={statusTone(run.status)}>{run.status}</StatusBadge></div><div className="mt-2 grid gap-2 text-xs sm:grid-cols-3"><p>Candidate score: {run.score===null?"—":(run.score*100).toFixed(1)+"%"}</p><p>Baseline score: {run.baseline_score===null?"—":(run.baseline_score*100).toFixed(1)+"%"}</p><p>Regression delta: {run.regression_delta===null?"—":(run.regression_delta*100).toFixed(1)+"%"}</p></div>{run.error&&<p className="mt-2 text-xs text-destructive">{run.error}</p>}</div>)}{runMessage&&<p className="mt-2 text-xs text-muted-foreground">{runMessage}</p>}{error&&<div className="mt-2"><ErrorText error={error}/></div>}</article>)}</div>:<EmptyState title="No experiments yet" description="Create a draft experiment after preparing validation and regression datasets."/>}
    </Section>
  </>;
}

export function AuditModule() {
  const {data}=useSuspenseQuery(workspaceQueryOptions);const [query,setQuery]=useState("");
  const rows=data.auditEvents.filter(e=>[e.event_type,e.actor_label,e.trace_id??"",JSON.stringify(e.details)].join(" ").toLowerCase().includes(query.toLowerCase()));
  const exportCsv=()=>{const quote=(v:string)=>`"${v.replace(/"/g,'""')}"`;const csv=["sequence,event_type,actor,created_at,trace_id,hash,previous_hash,details",...rows.map(e=>[e.sequence,e.event_type,e.actor_label,e.created_at,e.trace_id??"",e.hash,e.previous_hash??"",JSON.stringify(e.details)].map(v=>quote(String(v))).join(","))].join("\n");const url=URL.createObjectURL(new Blob([csv],{type:"text/csv"}));const a=document.createElement("a");a.href=url;a.download="evocore-audit.csv";a.click();URL.revokeObjectURL(url);};
  return <><PageHeader eyebrow="Operational evidence" title="Audit Trail" description="Read-only operational history. Events are written through the database append function; this interface does not edit or delete audit records." actions={<Button variant="outline" onClick={exportCsv}><Download className="mr-2 size-4"/>Export CSV</Button>}/><Section title="Event history" description={`${rows.length} events shown`}><Input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Filter events, actor, trace or details..." className="mb-4"/>{rows.length?<div className="space-y-2">{rows.map(e=><article key={e.id} className="rounded-md border border-border p-3"><div className="flex flex-wrap items-center justify-between gap-2"><div><p className="font-mono text-xs font-semibold">{e.event_type}</p><p className="mt-1 text-xs text-muted-foreground">{e.actor_label} · {formatTime(e.created_at)} · #{e.sequence}</p></div><StatusBadge>{e.is_demo?"demo":"live"}</StatusBadge></div><p className="mt-2 break-all font-mono text-[10px] text-muted-foreground">Hash: {e.hash}</p><p className="break-all font-mono text-[10px] text-muted-foreground">Previous: {e.previous_hash??"GENESIS"}</p><details className="mt-2"><summary className="cursor-pointer text-xs text-primary">Event details</summary><pre className="mt-2 overflow-auto whitespace-pre-wrap text-xs text-muted-foreground">{JSON.stringify(e.details,null,2)}</pre></details></article>)}</div>:<EmptyState title="No audit events" description="System actions will appear here when recorded."/>}</Section></>;
}

export function DriftModule() {
  const {data}=useSuspenseQuery(workspaceQueryOptions);
  return <><PageHeader eyebrow="Behavior monitoring" title="Behavior & Drift" description="Inspect persisted output-signature comparisons. A drift alert means behavior changed; it does not by itself prove quality declined."/><Section title="Drift snapshots" description={`${data.driftSnapshots.length} comparisons recorded`}>{data.driftSnapshots.length?<div className="space-y-3">{data.driftSnapshots.map(s=><article key={s.id} className="rounded-md border border-border p-4"><div className="flex flex-wrap items-center justify-between gap-2"><div><p className="text-sm font-semibold">{(s.changed_output_ratio*100).toFixed(1)}% changed outputs</p><p className="mt-1 text-xs text-muted-foreground">{formatTime(s.created_at)} · {s.changed_cases}/{s.total_cases} cases</p></div><StatusBadge tone={s.threshold_breach?"warning":"positive"}>{s.threshold_breach?"Threshold breached":"Within threshold"}</StatusBadge></div><div className="mt-3 h-2 overflow-hidden rounded bg-secondary"><div className="h-full bg-primary" style={{width:`${Math.min(100,s.changed_output_ratio*100)}%`}}/></div><p className="mt-2 text-xs text-muted-foreground">Threshold {(s.threshold*100).toFixed(1)}% · dataset {s.dataset_id} · candidate {s.strategy_version_id}</p>{Array.isArray(s.examples)&&s.examples.length>0&&<details className="mt-3"><summary className="cursor-pointer text-xs text-primary">Inspect changed examples ({s.examples.length})</summary><pre className="mt-2 overflow-auto whitespace-pre-wrap text-xs text-muted-foreground">{JSON.stringify(s.examples,null,2)}</pre></details>}</article>)}</div>:<EmptyState title="No drift snapshots" description="Snapshots will appear after a comparison process has persisted baseline and candidate outputs."/>}</Section></>;
}

export function VersionsModule() {
  const {data}=useSuspenseQuery(workspaceQueryOptions);
  const {isAdmin}=useAuth();
  const refresh=useRefresh();
  const [experimentId,setExperimentId]=useState("");
  const [targetId,setTargetId]=useState("");
  const [reason,setReason]=useState("");
  const [confirmation,setConfirmation]=useState("");
  const [error,setError]=useState<unknown>(null);
  const eligible=data.experiments.filter(e=>e.status==="eligible");
  const rollbackTargets=data.versions.filter(v=>v.is_known_good&&v.status!=="active");
  const deploy=async()=>{
    setError(null);
    if(!experimentId||!reason.trim()){setError(new Error("Select an eligible experiment and enter a release reason."));return;}
    const {error:e}=await supabase.rpc("commit_deployment",{p_experiment_id:experimentId,p_reason:reason.trim(),p_confirmation:confirmation.trim()});
    if(e){setError(e);return;}
    toast.success("Candidate deployed; database release gates passed");setReason("");setConfirmation("");setExperimentId("");await refresh();
  };
  const rollback=async()=>{
    setError(null);
    if(!targetId||!reason.trim()){setError(new Error("Select a known-good target and enter a rollback reason."));return;}
    const {error:e}=await supabase.rpc("commit_rollback",{p_target_version_id:targetId,p_reason:reason.trim(),p_confirmation:confirmation.trim()});
    if(e){setError(e);return;}
    toast.success("Rollback completed");setReason("");setConfirmation("");setTargetId("");await refresh();
  };
  return <>
    <PageHeader eyebrow="Release control" title="Versions & Rollbacks" description="Immutable strategy configurations and administrator-confirmed release operations. The database enforces validation, holdout regression and safety gates."/>
    <Section title="Strategy versions" description={`${data.versions.length} immutable configuration versions`}>
      {data.versions.length?<div className="space-y-2">{data.versions.map(v=><article key={v.id} className="rounded-md border border-border p-4"><div className="flex flex-wrap items-center justify-between gap-2"><div><p className="font-mono text-sm font-semibold">{v.version_label}</p><p className="mt-1 text-xs text-muted-foreground">{v.name} · {formatTime(v.created_at)}</p></div><div className="flex gap-2"><StatusBadge tone={statusTone(v.status)}>{v.status}</StatusBadge>{v.is_known_good&&<StatusBadge tone="positive">Known good</StatusBadge>}</div></div><details className="mt-3"><summary className="cursor-pointer text-xs text-primary">View immutable configuration</summary><pre className="mt-2 overflow-auto whitespace-pre-wrap text-xs text-muted-foreground">{JSON.stringify(v.config,null,2)}</pre></details></article>)}</div>:<EmptyState title="No versions available" description="An initial strategy version must be seeded before controlled experiments can run."/>}
    </Section>
    <Section title="Deploy eligible candidate" description="Only an administrator can deploy. The database procedure independently rechecks validation and holdout regression gates.">
      {!isAdmin&&<InlineError message="Administrator role required for deployment and rollback."/>}
      <div className="grid gap-3 md:grid-cols-2">
        <div><Label>Eligible experiment</Label><Select value={experimentId} onValueChange={setExperimentId}><SelectTrigger className="mt-1"><SelectValue placeholder="Select eligible experiment"/></SelectTrigger><SelectContent>{eligible.map(e=><SelectItem key={e.id} value={e.id}>{e.name}</SelectItem>)}</SelectContent></Select></div>
        <div><Label>Reason for release</Label><Input className="mt-1" value={reason} onChange={e=>setReason(e.target.value)} placeholder="Document the reason"/></div>
        <div className="md:col-span-2"><Label>Exact confirmation text</Label><Input className="mt-1 font-mono" value={confirmation} onChange={e=>setConfirmation(e.target.value)} placeholder={experimentId?`DEPLOY ${data.versions.find(v=>v.id===data.experiments.find(x=>x.id===experimentId)?.candidate_version_id)?.version_label??"candidate-version"}`:"DEPLOY version-label"}/></div>
      </div>
      <Button className="mt-3" onClick={()=>void deploy()} disabled={!isAdmin||!experimentId||!reason.trim()}>Deploy candidate</Button>
    </Section>
    <Section title="Rollback to known-good version" description="Rollback is restricted to inactive versions previously marked known-good.">
      <div className="grid gap-3 md:grid-cols-2"><div><Label>Known-good target</Label><Select value={targetId} onValueChange={setTargetId}><SelectTrigger className="mt-1"><SelectValue placeholder="Select rollback target"/></SelectTrigger><SelectContent>{rollbackTargets.map(v=><SelectItem key={v.id} value={v.id}>{v.version_label} · {v.name}</SelectItem>)}</SelectContent></Select></div><div><Label>Exact confirmation text</Label><Input className="mt-1 font-mono" value={confirmation} onChange={e=>setConfirmation(e.target.value)} placeholder={targetId?`ROLLBACK ${data.versions.find(v=>v.id===targetId)?.version_label}`:"ROLLBACK version-label"}/></div></div>
      <Button className="mt-3" variant="outline" onClick={()=>void rollback()} disabled={!isAdmin||!targetId||!reason.trim()}>Confirm rollback</Button>
      <div className="mt-3"><ErrorText error={error}/></div>
    </Section>
    <Section title="Deployment history" description="Database-recorded successful transitions and rollbacks">
      <div className="space-y-2">{data.deployments.map(d=><div key={d.id} className="rounded-md border border-border p-3"><div className="flex justify-between gap-3"><p className="text-sm font-medium">{data.versions.find(v=>v.id===d.strategy_version_id)?.version_label??d.strategy_version_id}</p><StatusBadge tone={statusTone(d.status)}>{d.status}</StatusBadge></div><p className="mt-1 text-xs text-muted-foreground">{d.reason}</p><p className="mt-1 text-xs text-muted-foreground">{d.actor_label} · {formatTime(d.created_at)}</p></div>)}</div>
    </Section>
  </>;
}

export function SettingsModule() {
  const {data}=useSuspenseQuery(workspaceQueryOptions);const {user,isAdmin}=useAuth();const refresh=useRefresh();
  const setting=data.settings.find(s=>s.key==="system");const current=getSystemConfig(data);
  const [threshold,setThreshold]=useState(String(current.driftThreshold));const [minimum,setMinimum]=useState(String(current.minValidationScore));const [regression,setRegression]=useState(String(current.maxRegressionDelta));const [safety,setSafety]=useState(current.safetyPassRequired);const [error,setError]=useState<unknown>(null);
  const save=async()=>{setError(null);const d=Number(threshold),m=Number(minimum),r=Number(regression);if(![d,m,r].every(Number.isFinite)||d<0||d>1||m<0||m>1||r< -1||r>1){setError(new Error("Thresholds must be valid ratios between 0 and 1 (regression delta may be -1 to 1)."));return;}if(!setting){setError(new Error("System settings row is missing; seed the database before editing settings."));return;}const value={...((setting.value&&typeof setting.value==="object"&&!Array.isArray(setting.value))?setting.value:{}),driftThreshold:d,minValidationScore:m,maxRegressionDelta:r,safetyPassRequired:safety};const {error:e}=await supabase.from("app_settings").update({value,updated_at:new Date().toISOString(),updated_by:user?.id??null}).eq("key","system");if(e){setError(e);return;}toast.success("Safety settings saved");await refresh();};
  return <><PageHeader eyebrow="Runtime governance" title="System Settings" description="Tune evaluation and drift thresholds. Provider credentials are intentionally not displayed or stored in this interface."/><Section title="Quality and safety thresholds"><div className="grid gap-4 md:grid-cols-2"><div><Label>Drift threshold (0–1)</Label><Input type="number" min="0" max="1" step="0.01" className="mt-1" value={threshold} onChange={e=>setThreshold(e.target.value)}/></div><div><Label>Minimum validation score (0–1)</Label><Input type="number" min="0" max="1" step="0.01" className="mt-1" value={minimum} onChange={e=>setMinimum(e.target.value)}/></div><div><Label>Maximum regression delta (-1–1)</Label><Input type="number" min="-1" max="1" step="0.01" className="mt-1" value={regression} onChange={e=>setRegression(e.target.value)}/></div><label className="flex items-center gap-3 rounded-md border border-border p-3 text-sm"><input type="checkbox" checked={safety} onChange={e=>setSafety(e.target.checked)}/>Require safety checks before release</label></div><Button className="mt-4" onClick={()=>void save()} disabled={!isAdmin}><Save className="mr-2 size-4"/>Save settings</Button><div className="mt-3"><ErrorText error={error}/></div></Section><Section title="Runtime information"><div className="grid gap-3 sm:grid-cols-2"><div className="rounded-md border border-border p-3"><p className="text-xs text-muted-foreground">Provider</p><p className="mt-1 text-sm font-medium">{current.provider}</p></div><div className="rounded-md border border-border p-3"><p className="text-xs text-muted-foreground">Model identifier</p><p className="mt-1 text-sm font-medium">{current.model}</p></div></div><p className="mt-3 text-xs text-muted-foreground">Live model availability depends on server-side credentials. This screen does not reveal secrets or claim a provider connection is active.</p></Section></>;
}
