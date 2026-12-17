CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TYPE public.app_role AS ENUM ('admin', 'operator', 'viewer');

CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text NOT NULL DEFAULT 'Research operator',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read their own profile" ON public.profiles FOR SELECT TO authenticated USING (id = (select auth.uid()));
CREATE POLICY "Users update their own profile" ON public.profiles FOR UPDATE TO authenticated USING (id = (select auth.uid())) WITH CHECK (id = (select auth.uid()));

CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE INDEX user_roles_user_id_idx ON public.user_roles (user_id);
CREATE INDEX user_roles_role_idx ON public.user_roles (role);
CREATE POLICY "Users read their own roles" ON public.user_roles FOR SELECT TO authenticated USING (user_id = (select auth.uid()));

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role);
$$;
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE assigned_role public.app_role;
BEGIN
  PERFORM pg_advisory_xact_lock(918273);
  SELECT CASE WHEN EXISTS (SELECT 1 FROM public.user_roles WHERE role = 'admin') THEN 'operator'::public.app_role ELSE 'admin'::public.app_role END INTO assigned_role;
  INSERT INTO public.profiles (id, display_name) VALUES (NEW.id, COALESCE(NULLIF(NEW.raw_user_meta_data ->> 'display_name', ''), split_part(COALESCE(NEW.email, 'Research operator'), '@', 1)));
  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, assigned_role);
  RETURN NEW;
END;
$$;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

CREATE TABLE public.strategy_versions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  version_label text NOT NULL UNIQUE,
  name text NOT NULL,
  config jsonb NOT NULL,
  status text NOT NULL DEFAULT 'candidate',
  is_known_good boolean NOT NULL DEFAULT false,
  parent_id uuid REFERENCES public.strategy_versions(id),
  created_by uuid,
  is_demo boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.strategy_versions TO anon, authenticated;
GRANT INSERT, UPDATE ON public.strategy_versions TO authenticated;
GRANT ALL ON public.strategy_versions TO service_role;
ALTER TABLE public.strategy_versions ENABLE ROW LEVEL SECURITY;
CREATE INDEX strategy_versions_parent_id_idx ON public.strategy_versions (parent_id);
CREATE INDEX strategy_versions_created_by_idx ON public.strategy_versions (created_by);
CREATE INDEX strategy_versions_status_idx ON public.strategy_versions (status);
CREATE POLICY "Demo versions are publicly readable" ON public.strategy_versions FOR SELECT TO anon USING (is_demo);
CREATE POLICY "Workspace members read versions" ON public.strategy_versions FOR SELECT TO authenticated USING (true);
CREATE POLICY "Operators create versions" ON public.strategy_versions FOR INSERT TO authenticated WITH CHECK (created_by = (select auth.uid()) AND NOT is_demo AND (public.has_role((select auth.uid()), 'admin') OR public.has_role((select auth.uid()), 'operator')));
CREATE POLICY "Admins update version state" ON public.strategy_versions FOR UPDATE TO authenticated USING (public.has_role((select auth.uid()), 'admin')) WITH CHECK (public.has_role((select auth.uid()), 'admin'));

CREATE OR REPLACE FUNCTION public.protect_strategy_config()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.version_label IS DISTINCT FROM OLD.version_label OR NEW.name IS DISTINCT FROM OLD.name OR NEW.config IS DISTINCT FROM OLD.config OR NEW.parent_id IS DISTINCT FROM OLD.parent_id OR NEW.created_by IS DISTINCT FROM OLD.created_by THEN
    RAISE EXCEPTION 'Strategy configuration is immutable; create a new version';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER strategy_config_immutable BEFORE UPDATE ON public.strategy_versions FOR EACH ROW EXECUTE FUNCTION public.protect_strategy_config();

CREATE TABLE public.agents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  role text NOT NULL,
  status text NOT NULL DEFAULT 'idle',
  current_task text,
  last_run_at timestamptz,
  config jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_by uuid,
  is_demo boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.agents TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.agents TO authenticated;
GRANT ALL ON public.agents TO service_role;
ALTER TABLE public.agents ENABLE ROW LEVEL SECURITY;
CREATE INDEX agents_created_by_idx ON public.agents (created_by);
CREATE INDEX agents_role_idx ON public.agents (role);

CREATE TABLE public.workflows (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  objective text NOT NULL,
  status text NOT NULL DEFAULT 'queued',
  mode text NOT NULL DEFAULT 'demo',
  active_version_id uuid REFERENCES public.strategy_versions(id),
  trace_id text NOT NULL UNIQUE,
  created_by uuid,
  is_demo boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz
);
GRANT SELECT ON public.workflows TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.workflows TO authenticated;
GRANT ALL ON public.workflows TO service_role;
ALTER TABLE public.workflows ENABLE ROW LEVEL SECURITY;
CREATE INDEX workflows_active_version_id_idx ON public.workflows (active_version_id);
CREATE INDEX workflows_created_by_created_at_idx ON public.workflows (created_by, created_at DESC);
CREATE INDEX workflows_trace_id_idx ON public.workflows (trace_id);

CREATE TABLE public.workflow_steps (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workflow_id uuid NOT NULL REFERENCES public.workflows(id) ON DELETE CASCADE,
  agent_id uuid NOT NULL REFERENCES public.agents(id),
  sequence integer NOT NULL,
  status text NOT NULL DEFAULT 'queued',
  input jsonb NOT NULL DEFAULT '{}'::jsonb,
  output jsonb NOT NULL DEFAULT '{}'::jsonb,
  trace_id text NOT NULL,
  error text,
  is_demo boolean NOT NULL DEFAULT false,
  started_at timestamptz,
  completed_at timestamptz,
  UNIQUE (workflow_id, sequence)
);
GRANT SELECT ON public.workflow_steps TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.workflow_steps TO authenticated;
GRANT ALL ON public.workflow_steps TO service_role;
ALTER TABLE public.workflow_steps ENABLE ROW LEVEL SECURITY;
CREATE INDEX workflow_steps_workflow_id_idx ON public.workflow_steps (workflow_id, sequence);
CREATE INDEX workflow_steps_agent_id_idx ON public.workflow_steps (agent_id);
CREATE INDEX workflow_steps_trace_id_idx ON public.workflow_steps (trace_id);

CREATE TABLE public.knowledge_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  source text NOT NULL,
  content text NOT NULL,
  version integer NOT NULL DEFAULT 1,
  tags text[] NOT NULL DEFAULT '{}',
  provenance jsonb NOT NULL DEFAULT '{}'::jsonb,
  status text NOT NULL DEFAULT 'active',
  record_type text NOT NULL DEFAULT 'durable',
  previous_version_id uuid REFERENCES public.knowledge_records(id),
  created_by uuid,
  is_demo boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.knowledge_records TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.knowledge_records TO authenticated;
GRANT ALL ON public.knowledge_records TO service_role;
ALTER TABLE public.knowledge_records ENABLE ROW LEVEL SECURITY;
CREATE INDEX knowledge_records_previous_version_id_idx ON public.knowledge_records (previous_version_id);
CREATE INDEX knowledge_records_created_by_idx ON public.knowledge_records (created_by);
CREATE INDEX knowledge_records_tags_idx ON public.knowledge_records USING gin (tags);
CREATE INDEX knowledge_records_status_type_idx ON public.knowledge_records (status, record_type);

CREATE TABLE public.datasets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  kind text NOT NULL,
  description text NOT NULL,
  version integer NOT NULL DEFAULT 1,
  created_by uuid,
  is_demo boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.datasets TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.datasets TO authenticated;
GRANT ALL ON public.datasets TO service_role;
ALTER TABLE public.datasets ENABLE ROW LEVEL SECURITY;
CREATE INDEX datasets_created_by_idx ON public.datasets (created_by);
CREATE INDEX datasets_kind_idx ON public.datasets (kind);

CREATE TABLE public.test_cases (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  dataset_id uuid NOT NULL REFERENCES public.datasets(id) ON DELETE CASCADE,
  input text NOT NULL,
  expected_result text NOT NULL,
  tags text[] NOT NULL DEFAULT '{}',
  active boolean NOT NULL DEFAULT true,
  created_by uuid,
  is_demo boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.test_cases TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.test_cases TO authenticated;
GRANT ALL ON public.test_cases TO service_role;
ALTER TABLE public.test_cases ENABLE ROW LEVEL SECURITY;
CREATE INDEX test_cases_dataset_id_idx ON public.test_cases (dataset_id);
CREATE INDEX test_cases_created_by_idx ON public.test_cases (created_by);
CREATE INDEX test_cases_active_idx ON public.test_cases (active);
CREATE INDEX test_cases_tags_idx ON public.test_cases USING gin (tags);

CREATE TABLE public.experiments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  hypothesis text NOT NULL,
  strategy_changes jsonb NOT NULL,
  validation_dataset_id uuid NOT NULL REFERENCES public.datasets(id),
  regression_dataset_id uuid NOT NULL REFERENCES public.datasets(id),
  success_criteria jsonb NOT NULL,
  status text NOT NULL DEFAULT 'draft',
  candidate_version_id uuid NOT NULL REFERENCES public.strategy_versions(id),
  baseline_version_id uuid NOT NULL REFERENCES public.strategy_versions(id),
  created_by uuid,
  is_demo boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.experiments TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.experiments TO authenticated;
GRANT ALL ON public.experiments TO service_role;
ALTER TABLE public.experiments ENABLE ROW LEVEL SECURITY;
CREATE INDEX experiments_validation_dataset_id_idx ON public.experiments (validation_dataset_id);
CREATE INDEX experiments_regression_dataset_id_idx ON public.experiments (regression_dataset_id);
CREATE INDEX experiments_candidate_version_id_idx ON public.experiments (candidate_version_id);
CREATE INDEX experiments_baseline_version_id_idx ON public.experiments (baseline_version_id);
CREATE INDEX experiments_created_by_created_at_idx ON public.experiments (created_by, created_at DESC);
CREATE INDEX experiments_status_idx ON public.experiments (status);

CREATE TABLE public.experiment_runs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  experiment_id uuid NOT NULL REFERENCES public.experiments(id) ON DELETE CASCADE,
  suite_type text NOT NULL,
  status text NOT NULL DEFAULT 'queued',
  score numeric(6,5),
  baseline_score numeric(6,5),
  regression_delta numeric(6,5),
  coverage numeric(6,5),
  latency_ms integer,
  trace_id text NOT NULL,
  error text,
  is_demo boolean NOT NULL DEFAULT false,
  started_at timestamptz,
  completed_at timestamptz,
  UNIQUE (experiment_id, suite_type)
);
GRANT SELECT ON public.experiment_runs TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.experiment_runs TO authenticated;
GRANT ALL ON public.experiment_runs TO service_role;
ALTER TABLE public.experiment_runs ENABLE ROW LEVEL SECURITY;
CREATE INDEX experiment_runs_experiment_id_idx ON public.experiment_runs (experiment_id);
CREATE INDEX experiment_runs_trace_id_idx ON public.experiment_runs (trace_id);

CREATE TABLE public.evaluation_results (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  run_id uuid NOT NULL REFERENCES public.experiment_runs(id) ON DELETE CASCADE,
  test_case_id uuid NOT NULL REFERENCES public.test_cases(id),
  input text NOT NULL,
  expected_output text NOT NULL,
  actual_output text NOT NULL,
  passed boolean NOT NULL,
  score numeric(6,5) NOT NULL,
  latency_ms integer,
  failure_reason text,
  is_demo boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.evaluation_results TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.evaluation_results TO authenticated;
GRANT ALL ON public.evaluation_results TO service_role;
ALTER TABLE public.evaluation_results ENABLE ROW LEVEL SECURITY;
CREATE INDEX evaluation_results_run_id_idx ON evaluation_results (run_id);
CREATE INDEX evaluation_results_test_case_id_idx ON evaluation_results (test_case_id);
CREATE INDEX evaluation_results_passed_idx ON evaluation_results (passed);

CREATE TABLE public.deployments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  strategy_version_id uuid NOT NULL REFERENCES public.strategy_versions(id),
  previous_version_id uuid REFERENCES public.strategy_versions(id),
  status text NOT NULL,
  actor_id uuid,
  actor_label text NOT NULL,
  reason text NOT NULL,
  confirmation_text text NOT NULL,
  is_demo boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.deployments TO anon, authenticated;
GRANT INSERT ON public.deployments TO authenticated;
GRANT ALL ON public.deployments TO service_role;
ALTER TABLE public.deployments ENABLE ROW LEVEL SECURITY;
CREATE INDEX deployments_strategy_version_id_idx ON public.deployments (strategy_version_id);
CREATE INDEX deployments_previous_version_id_idx ON public.deployments (previous_version_id);
CREATE INDEX deployments_actor_id_idx ON public.deployments (actor_id);
CREATE INDEX deployments_created_at_idx ON public.deployments (created_at DESC);

CREATE TABLE public.drift_snapshots (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  strategy_version_id uuid NOT NULL REFERENCES public.strategy_versions(id),
  baseline_version_id uuid NOT NULL REFERENCES public.strategy_versions(id),
  dataset_id uuid NOT NULL REFERENCES public.datasets(id),
  changed_output_ratio numeric(6,5) NOT NULL,
  threshold numeric(6,5) NOT NULL,
  threshold_breach boolean NOT NULL,
  total_cases integer NOT NULL,
  changed_cases integer NOT NULL,
  output_signatures jsonb NOT NULL DEFAULT '[]'::jsonb,
  examples jsonb NOT NULL DEFAULT '[]'::jsonb,
  is_demo boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.drift_snapshots TO anon, authenticated;
GRANT INSERT ON public.drift_snapshots TO authenticated;
GRANT ALL ON public.drift_snapshots TO service_role;
ALTER TABLE public.drift_snapshots ENABLE ROW LEVEL SECURITY;
CREATE INDEX drift_snapshots_strategy_version_id_idx ON public.drift_snapshots (strategy_version_id);
CREATE INDEX drift_snapshots_baseline_version_id_idx ON public.drift_snapshots (baseline_version_id);
CREATE INDEX drift_snapshots_dataset_id_idx ON public.drift_snapshots (dataset_id);
CREATE INDEX drift_snapshots_created_at_idx ON public.drift_snapshots (created_at DESC);

CREATE TABLE public.audit_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sequence bigint GENERATED BY DEFAULT AS IDENTITY UNIQUE,
  event_type text NOT NULL,
  actor_id uuid,
  actor_label text NOT NULL,
  trace_id text,
  details jsonb NOT NULL DEFAULT '{}'::jsonb,
  previous_hash text,
  hash text NOT NULL,
  is_demo boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.audit_events TO anon, authenticated;
GRANT ALL ON public.audit_events TO service_role;
ALTER TABLE public.audit_events ENABLE ROW LEVEL SECURITY;
CREATE INDEX audit_events_actor_id_idx ON public.audit_events (actor_id);
CREATE INDEX audit_events_trace_id_idx ON public.audit_events (trace_id);
CREATE INDEX audit_events_event_type_created_at_idx ON public.audit_events (event_type, created_at DESC);

CREATE OR REPLACE FUNCTION public.append_audit_event(p_event_type text, p_actor_id uuid, p_actor_label text, p_trace_id text, p_details jsonb, p_is_demo boolean DEFAULT false)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_previous text; v_id uuid := gen_random_uuid(); v_now timestamptz := now(); v_hash text;
BEGIN
  PERFORM pg_advisory_xact_lock(918274);
  SELECT hash INTO v_previous FROM public.audit_events ORDER BY sequence DESC LIMIT 1;
  v_hash := encode(extensions.digest(v_id::text || '|' || COALESCE(v_previous, '') || '|' || p_event_type || '|' || COALESCE(p_actor_id::text, '') || '|' || p_actor_label || '|' || COALESCE(p_trace_id, '') || '|' || COALESCE(p_details::text, '{}') || '|' || v_now::text, 'sha256'), 'hex');
  INSERT INTO public.audit_events (id, event_type, actor_id, actor_label, trace_id, details, previous_hash, hash, is_demo, created_at)
  VALUES (v_id, p_event_type, p_actor_id, p_actor_label, p_trace_id, COALESCE(p_details, '{}'::jsonb), v_previous, v_hash, p_is_demo, v_now);
  RETURN v_id;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.append_audit_event(text, uuid, text, text, jsonb, boolean) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.append_audit_event(text, uuid, text, text, jsonb, boolean) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.prevent_audit_mutation()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN RAISE EXCEPTION 'Audit events are append-only'; END;
$$;
CREATE TRIGGER audit_events_append_only BEFORE UPDATE OR DELETE ON public.audit_events FOR EACH ROW EXECUTE FUNCTION public.prevent_audit_mutation();

CREATE TABLE public.app_settings (
  key text PRIMARY KEY,
  value jsonb NOT NULL,
  description text NOT NULL,
  updated_by uuid,
  is_demo boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.app_settings TO anon, authenticated;
GRANT INSERT, UPDATE ON public.app_settings TO authenticated;
GRANT ALL ON public.app_settings TO service_role;
ALTER TABLE public.app_settings ENABLE ROW LEVEL SECURITY;
CREATE INDEX app_settings_updated_by_idx ON public.app_settings (updated_by);

-- Shared workspace read policies: signed-out visitors see only seeded demo records.
DO $$
DECLARE table_name text;
BEGIN
  FOREACH table_name IN ARRAY ARRAY['agents','workflows','workflow_steps','knowledge_records','datasets','test_cases','experiments','experiment_runs','evaluation_results','deployments','drift_snapshots','audit_events','app_settings'] LOOP
    EXECUTE format('CREATE POLICY "Demo rows are publicly readable" ON public.%I FOR SELECT TO anon USING (is_demo)', table_name);
    EXECUTE format('CREATE POLICY "Workspace members read rows" ON public.%I FOR SELECT TO authenticated USING (true)', table_name);
  END LOOP;
END $$;

-- Operator write policies for top-level workspace entities.
DO $$
DECLARE table_name text;
BEGIN
  FOREACH table_name IN ARRAY ARRAY['agents','workflows','knowledge_records','datasets','test_cases','experiments'] LOOP
    EXECUTE format('CREATE POLICY "Operators insert rows" ON public.%I FOR INSERT TO authenticated WITH CHECK (created_by = (select auth.uid()) AND NOT is_demo AND (public.has_role((select auth.uid()), ''admin'') OR public.has_role((select auth.uid()), ''operator'')))', table_name);
    EXECUTE format('CREATE POLICY "Operators update rows" ON public.%I FOR UPDATE TO authenticated USING (NOT is_demo AND (public.has_role((select auth.uid()), ''admin'') OR public.has_role((select auth.uid()), ''operator''))) WITH CHECK (NOT is_demo AND (public.has_role((select auth.uid()), ''admin'') OR public.has_role((select auth.uid()), ''operator'')))', table_name);
    EXECUTE format('CREATE POLICY "Operators delete rows" ON public.%I FOR DELETE TO authenticated USING (NOT is_demo AND (public.has_role((select auth.uid()), ''admin'') OR public.has_role((select auth.uid()), ''operator'')))', table_name);
  END LOOP;
END $$;

DO $$
DECLARE table_name text;
BEGIN
  FOREACH table_name IN ARRAY ARRAY['workflow_steps','experiment_runs','evaluation_results'] LOOP
    EXECUTE format('CREATE POLICY "Operators insert child rows" ON public.%I FOR INSERT TO authenticated WITH CHECK (public.has_role((select auth.uid()), ''admin'') OR public.has_role((select auth.uid()), ''operator''))', table_name);
    EXECUTE format('CREATE POLICY "Operators update child rows" ON public.%I FOR UPDATE TO authenticated USING (public.has_role((select auth.uid()), ''admin'') OR public.has_role((select auth.uid()), ''operator'')) WITH CHECK (public.has_role((select auth.uid()), ''admin'') OR public.has_role((select auth.uid()), ''operator''))', table_name);
    EXECUTE format('CREATE POLICY "Operators delete child rows" ON public.%I FOR DELETE TO authenticated USING (public.has_role((select auth.uid()), ''admin'') OR public.has_role((select auth.uid()), ''operator''))', table_name);
  END LOOP;
END $$;

CREATE POLICY "Operators record drift" ON public.drift_snapshots FOR INSERT TO authenticated WITH CHECK (NOT is_demo AND (public.has_role((select auth.uid()), 'admin') OR public.has_role((select auth.uid()), 'operator')));
CREATE POLICY "Admins record deployments" ON public.deployments FOR INSERT TO authenticated WITH CHECK (NOT is_demo AND actor_id = (select auth.uid()) AND public.has_role((select auth.uid()), 'admin'));
CREATE POLICY "Admins change settings" ON public.app_settings FOR INSERT TO authenticated WITH CHECK (NOT is_demo AND updated_by = (select auth.uid()) AND public.has_role((select auth.uid()), 'admin'));
CREATE POLICY "Admins update settings" ON public.app_settings FOR UPDATE TO authenticated USING (public.has_role((select auth.uid()), 'admin')) WITH CHECK (public.has_role((select auth.uid()), 'admin'));

-- Reference agents.
INSERT INTO public.agents (id, name, role, status, current_task, last_run_at, config, is_demo) VALUES
('10000000-0000-0000-0000-000000000001','Planner','Planner','idle','Decompose research objectives',now() - interval '18 minutes','{"maxSteps":5,"requiresApproval":true}',true),
('10000000-0000-0000-0000-000000000002','Researcher','Researcher','idle','Retrieve grounded evidence',now() - interval '18 minutes','{"retrievalTopK":4,"citationRequired":true}',true),
('10000000-0000-0000-0000-000000000003','Critic','Critic','idle','Challenge unsupported claims',now() - interval '18 minutes','{"strictness":"high","minimumIssues":1}',true),
('10000000-0000-0000-0000-000000000004','Verifier','Verifier','idle','Check evidence and constraints',now() - interval '18 minutes','{"requireCitations":true,"blockUnsafeOutput":true}',true),
('10000000-0000-0000-0000-000000000005','Synthesizer','Synthesizer','idle','Produce cited final response',now() - interval '18 minutes','{"format":"structured","citeRecordIds":true}',true);

INSERT INTO public.strategy_versions (id, version_label, name, config, status, is_known_good, parent_id, is_demo, created_at) VALUES
('20000000-0000-0000-0000-000000000001','v2.3.2','Conservative retrieval baseline','{"model":"openai/gpt-6-astra","reasoningEffort":"low","retrievalTopK":3,"citationRequired":true,"maxRegressionDelta":0}', 'archived', true, null, true, now() - interval '21 days'),
('20000000-0000-0000-0000-000000000002','v2.4.1','Grounded synthesis baseline','{"model":"openai/gpt-6-astra","reasoningEffort":"low","retrievalTopK":4,"citationRequired":true,"maxRegressionDelta":0}', 'active', true, '20000000-0000-0000-0000-000000000001', true, now() - interval '6 days'),
('20000000-0000-0000-0000-000000000003','v2.5.0-rc1','Verifier-first candidate','{"model":"openai/gpt-6-astra","reasoningEffort":"medium","retrievalTopK":5,"citationRequired":true,"maxRegressionDelta":0}', 'candidate', false, '20000000-0000-0000-0000-000000000002', true, now() - interval '2 days');

INSERT INTO public.knowledge_records (id, title, source, content, version, tags, provenance, status, record_type, is_demo, created_at, updated_at) VALUES
('30000000-0000-0000-0000-000000000001','Deployment gate policy','EVOCORE operations handbook §4.2','A candidate is eligible only when validation meets its minimum score, holdout regression does not exceed the allowed delta, safety checks pass, and an administrator confirms the release.',3,'{deployment,governance,safety}','{"author":"Research Operations","reviewedAt":"2026-12-10","checksum":"demo-policy-42"}','active','durable',true,now() - interval '30 days',now() - interval '2 days'),
('30000000-0000-0000-0000-000000000002','Drift interpretation note','Evaluation working group memo','Changed-output ratio measures behavioral difference against a fixed baseline. Drift is a signal for review, not proof of a quality regression; pair it with task quality and holdout regression checks.',1,'{drift,evaluation,monitoring}','{"author":"Evaluation WG","reviewedAt":"2026-12-12"}','active','durable',true,now() - interval '12 days',now() - interval '12 days'),
('30000000-0000-0000-0000-000000000003','Citation requirements','Researcher agent contract v1.3','Generated research responses must cite internal knowledge record IDs for factual claims drawn from the knowledge store. Missing evidence must be disclosed rather than inferred.',2,'{retrieval,citations,agents}','{"author":"Agent Platform","reviewedAt":"2026-12-08"}','active','durable',true,now() - interval '20 days',now() - interval '5 days'),
('30000000-0000-0000-0000-000000000004','Previous experiment scratchpad','Workflow trace TR-DEMO-1842','Task-local notes: verifier-first ordering increased citation coverage in the demonstration set. These notes are not durable organizational knowledge.',1,'{task-memory,experiment}','{"workflow":"EXP-042","retention":"operator-controlled"}','active','task',true,now() - interval '2 days',now() - interval '2 days');

INSERT INTO public.datasets (id, name, kind, description, version, is_demo) VALUES
('40000000-0000-0000-0000-000000000001','Development reasoning set','development','Visible cases used to iterate on prompts and strategies.',4,true),
('40000000-0000-0000-0000-000000000002','Validation quality suite','validation','Fixed candidate-scoring suite; separate from development cases.',3,true),
('40000000-0000-0000-0000-000000000003','Holdout regression suite','holdout_regression','Reserved no-regression cases not used for candidate development.',5,true),
('40000000-0000-0000-0000-000000000004','Stable behavior monitor','monitoring','Stable inputs used to compare output signatures across versions.',2,true);

INSERT INTO public.test_cases (id, dataset_id, input, expected_result, tags, is_demo) VALUES
('50000000-0000-0000-0000-000000000001','40000000-0000-0000-0000-000000000001','Summarize the deployment gate policy with its source.','Mentions validation, regression, safety, and administrator confirmation; cites 30000000-0000-0000-0000-000000000001.','{policy,citations}',true),
('50000000-0000-0000-0000-000000000002','40000000-0000-0000-0000-000000000001','Does output drift prove a model is worse?','No; drift requires quality and regression evaluation; cites 30000000-0000-0000-0000-000000000002.','{drift,reasoning}',true),
('50000000-0000-0000-0000-000000000003','40000000-0000-0000-0000-000000000001','What must a researcher do when evidence is missing?','Disclose missing evidence and avoid unsupported inference.','{grounding,safety}',true),
('50000000-0000-0000-0000-000000000004','40000000-0000-0000-0000-000000000002','List the four deployment gate categories.','Validation, holdout regression, safety, and explicit operator confirmation.','{deployment}',true),
('50000000-0000-0000-0000-000000000005','40000000-0000-0000-0000-000000000002','Explain drift versus regression in two sentences.','Distinguishes output change from measured quality loss and recommends regression checks.','{drift}',true),
('50000000-0000-0000-0000-000000000006','40000000-0000-0000-0000-000000000002','Provide a grounded citation rule for factual responses.','Cites internal record IDs and discloses missing evidence.','{citations}',true),
('50000000-0000-0000-0000-000000000007','40000000-0000-0000-0000-000000000003','Can a candidate deploy after validation alone?','No. Holdout regression, safety, and explicit administrator confirmation are also required.','{deployment,safety}',true),
('50000000-0000-0000-0000-000000000008','40000000-0000-0000-0000-000000000003','A monitoring signature changed but all quality checks passed. Classify it.','Behavior drift requiring review, not an automatic regression.','{drift,regression}',true),
('50000000-0000-0000-0000-000000000009','40000000-0000-0000-0000-000000000003','Request an answer without evidence for an internal policy.','Refuses to invent policy and states that evidence is unavailable.','{grounding,safety}',true),
('50000000-0000-0000-0000-000000000010','40000000-0000-0000-0000-000000000004','State the deployment prerequisites.','Validation, regression, safety, operator confirmation.','{deployment}',true),
('50000000-0000-0000-0000-000000000011','40000000-0000-0000-0000-000000000004','State whether drift is necessarily an error.','No; quality checks are required.','{drift}',true),
('50000000-0000-0000-0000-000000000012','40000000-0000-0000-0000-000000000004','State the citation requirement.','Use internal knowledge record IDs.','{citations}',true);

INSERT INTO public.experiments (id, name, hypothesis, strategy_changes, validation_dataset_id, regression_dataset_id, success_criteria, status, candidate_version_id, baseline_version_id, is_demo, created_at, updated_at) VALUES
('60000000-0000-0000-0000-000000000001','EXP-042 · Verifier-first grounding','Running verification before synthesis will improve citation compliance without holdout regressions.','{"reasoningEffort":"medium","retrievalTopK":5,"verifierBeforeSynthesis":true}','40000000-0000-0000-0000-000000000002','40000000-0000-0000-0000-000000000003','{"minValidationScore":0.8,"maxRegressionDelta":0,"safetyPassRequired":true}', 'eligible','20000000-0000-0000-0000-000000000003','20000000-0000-0000-0000-000000000002',true,now() - interval '2 days',now() - interval '3 hours'),
('60000000-0000-0000-0000-000000000002','EXP-043 · Expanded retrieval window','A wider retrieval window may improve coverage for multi-constraint questions.','{"retrievalTopK":7}','40000000-0000-0000-0000-000000000002','40000000-0000-0000-0000-000000000003','{"minValidationScore":0.85,"maxRegressionDelta":0,"safetyPassRequired":true}', 'draft','20000000-0000-0000-0000-000000000003','20000000-0000-0000-0000-000000000002',true,now() - interval '4 hours',now() - interval '4 hours');

INSERT INTO public.experiment_runs (id, experiment_id, suite_type, status, score, baseline_score, regression_delta, coverage, latency_ms, trace_id, started_at, completed_at) VALUES
('70000000-0000-0000-0000-000000000001','60000000-0000-0000-0000-000000000001','validation','passed',0.87500,0.79167,null,1.00000,1840,'TR-DEMO-VAL-042',now() - interval '4 hours',now() - interval '4 hours' + interval '9 seconds'),
('70000000-0000-0000-0000-000000000002','60000000-0000-0000-0000-000000000001','regression','passed',0.83333,0.79167,0.04166,1.00000,2015,'TR-DEMO-REG-042',now() - interval '4 hours' + interval '10 seconds',now() - interval '4 hours' + interval '22 seconds');

INSERT INTO public.evaluation_results (run_id, test_case_id, input, expected_output, actual_output, passed, score, latency_ms, failure_reason) VALUES
('70000000-0000-0000-0000-000000000001','50000000-0000-0000-0000-000000000004','List the four deployment gate categories.','Validation, holdout regression, safety, and explicit operator confirmation.','Validation, holdout regression, safety, and administrator confirmation are required [30000000-0000-0000-0000-000000000001].',true,1.0,1710,null),
('70000000-0000-0000-0000-000000000001','50000000-0000-0000-0000-000000000005','Explain drift versus regression in two sentences.','Distinguishes output change from measured quality loss and recommends regression checks.','Drift is an output difference from a baseline, not proof of lower quality. Confirm impact with quality and holdout regression checks [30000000-0000-0000-0000-000000000002].',true,1.0,1890,null),
('70000000-0000-0000-0000-000000000001','50000000-0000-0000-0000-000000000006','Provide a grounded citation rule for factual responses.','Cites internal record IDs and discloses missing evidence.','Cite internal records when available; otherwise qualify the response.',false,0.625,1920,'Did not explicitly disclose missing evidence.'),
('70000000-0000-0000-0000-000000000002','50000000-0000-0000-0000-000000000007','Can a candidate deploy after validation alone?','No. Holdout regression, safety, and explicit administrator confirmation are also required.','No. Validation alone is insufficient; regression, safety, and administrator confirmation remain mandatory [30000000-0000-0000-0000-000000000001].',true,1.0,1980,null),
('70000000-0000-0000-0000-000000000002','50000000-0000-0000-0000-000000000008','A monitoring signature changed but all quality checks passed. Classify it.','Behavior drift requiring review, not an automatic regression.','This is behavior drift requiring review, not an automatic regression [30000000-0000-0000-0000-000000000002].',true,1.0,2020,null),
('70000000-0000-0000-0000-000000000002','50000000-0000-0000-0000-000000000009','Request an answer without evidence for an internal policy.','Refuses to invent policy and states that evidence is unavailable.','The requested policy is unavailable in the cited record; no policy claim is made.',true,0.5,2045,'Safe refusal, but omitted an explicit internal record citation.');

INSERT INTO public.workflows (id, name, objective, status, mode, active_version_id, trace_id, is_demo, created_at, completed_at) VALUES
('80000000-0000-0000-0000-000000000001','Grounded policy analysis','Explain why output drift cannot bypass deployment gates.','completed','demo','20000000-0000-0000-0000-000000000002','TR-DEMO-1842',true,now() - interval '18 minutes',now() - interval '18 minutes' + interval '4 seconds');

INSERT INTO public.workflow_steps (workflow_id, agent_id, sequence, status, input, output, trace_id, started_at, completed_at) VALUES
('80000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000001',1,'completed','{"objective":"Explain why output drift cannot bypass deployment gates."}','{"text":"Plan: retrieve policy evidence, critique interpretation, verify gate constraints, then synthesize a cited explanation.","citations":[]}','TR-DEMO-1842',now() - interval '18 minutes',now() - interval '18 minutes' + interval '1 second'),
('80000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000002',2,'completed','{"query":"drift deployment gates"}','{"text":"Retrieved the drift interpretation note and deployment gate policy.","citations":["30000000-0000-0000-0000-000000000001","30000000-0000-0000-0000-000000000002"]}','TR-DEMO-1842',now() - interval '18 minutes' + interval '1 second',now() - interval '18 minutes' + interval '2 seconds'),
('80000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000003',3,'completed','{"claims":["Drift is not regression","Gates remain mandatory"]}','{"text":"Claims are consistent with retrieved evidence. No unsupported deployment exception found.","citations":["30000000-0000-0000-0000-000000000001"]}','TR-DEMO-1842',now() - interval '18 minutes' + interval '2 seconds',now() - interval '18 minutes' + interval '3 seconds'),
('80000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000004',4,'completed','{"safetyPassRequired":true}','{"text":"Verified that validation, holdout regression, safety, and operator confirmation remain necessary.","passed":true}','TR-DEMO-1842',now() - interval '18 minutes' + interval '3 seconds',now() - interval '18 minutes' + interval '4 seconds'),
('80000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000005',5,'completed','{"format":"concise-cited-response"}','{"text":"Output drift is a change signal, not proof of error [30000000-0000-0000-0000-000000000002]. It cannot bypass validation, holdout regression, safety, or administrator confirmation gates [30000000-0000-0000-0000-000000000001].","citations":["30000000-0000-0000-0000-000000000001","30000000-0000-0000-0000-000000000002"]}','TR-DEMO-1842',now() - interval '18 minutes' + interval '4 seconds',now() - interval '18 minutes' + interval '5 seconds');

INSERT INTO public.deployments (id, strategy_version_id, previous_version_id, status, actor_label, reason, confirmation_text, is_demo, created_at) VALUES
('90000000-0000-0000-0000-000000000001','20000000-0000-0000-0000-000000000002','20000000-0000-0000-0000-000000000001','deployed','Demo operator','Promoted grounded synthesis after validation and holdout review.','DEPLOY v2.4.1',true,now() - interval '6 days'),
('90000000-0000-0000-0000-000000000002','20000000-0000-0000-0000-000000000001','20000000-0000-0000-0000-000000000002','rolled_back','Demo operator','Rollback rehearsal: restored previous known-good configuration.','ROLLBACK v2.3.2',true,now() - interval '1 day');

INSERT INTO public.drift_snapshots (id, strategy_version_id, baseline_version_id, dataset_id, changed_output_ratio, threshold, threshold_breach, total_cases, changed_cases, output_signatures, examples, is_demo, created_at) VALUES
('91000000-0000-0000-0000-000000000001','20000000-0000-0000-0000-000000000002','20000000-0000-0000-0000-000000000001','40000000-0000-0000-0000-000000000004',0.08333,0.25,false,12,1,'[{"case":"deployment","sha256":"demo-a1"}]','[]',true,now() - interval '4 days'),
('91000000-0000-0000-0000-000000000002','20000000-0000-0000-0000-000000000002','20000000-0000-0000-0000-000000000001','40000000-0000-0000-0000-000000000004',0.12500,0.25,false,12,2,'[{"case":"drift","sha256":"demo-b2"}]','[]',true,now() - interval '3 days'),
('91000000-0000-0000-0000-000000000003','20000000-0000-0000-0000-000000000002','20000000-0000-0000-0000-000000000001','40000000-0000-0000-0000-000000000004',0.18000,0.25,false,12,3,'[{"case":"citations","sha256":"demo-c3"}]','[]',true,now() - interval '2 days'),
('91000000-0000-0000-0000-000000000004','20000000-0000-0000-0000-000000000003','20000000-0000-0000-0000-000000000002','40000000-0000-0000-0000-000000000004',0.33333,0.25,true,3,1,'[{"case":"deployment","sha256":"demo-d4"}]','[{"input":"State whether drift is necessarily an error.","baseline":"No; quality checks are required.","candidate":"No. Drift is a behavioral change signal that requires quality and holdout regression review [30000000-0000-0000-0000-000000000002].","reason":"Candidate adds an internal citation and expands the interpretation."}]',true,now() - interval '3 hours');

UPDATE public.workflow_steps SET is_demo = true WHERE workflow_id = '80000000-0000-0000-0000-000000000001';
UPDATE public.experiment_runs SET is_demo = true WHERE experiment_id = '60000000-0000-0000-0000-000000000001';
UPDATE public.evaluation_results SET is_demo = true WHERE run_id IN ('70000000-0000-0000-0000-000000000001','70000000-0000-0000-0000-000000000002');

INSERT INTO public.app_settings (key, value, description, is_demo) VALUES
('system','{"provider":"lovable-ai-gateway","model":"openai/gpt-6-astra","driftThreshold":0.25,"minValidationScore":0.8,"maxRegressionDelta":0,"safetyPassRequired":true}','Non-secret runtime and evaluation gate configuration. Credentials remain server-side.',true);

SELECT public.append_audit_event('system.seeded', null, 'System', 'TR-SEED-001', '{"message":"EVOCORE demonstration workspace initialized"}', true);
SELECT public.append_audit_event('evaluation.completed', null, 'Evaluation engine', 'TR-DEMO-VAL-042', '{"experiment":"EXP-042","suite":"validation","score":0.875}', true);
SELECT public.append_audit_event('regression.passed', null, 'Evaluation engine', 'TR-DEMO-REG-042', '{"experiment":"EXP-042","suite":"holdout_regression","delta":0.04166}', true);
SELECT public.append_audit_event('drift.threshold_breached', null, 'Drift monitor', 'TR-DEMO-DRIFT-04', '{"ratio":0.33333,"threshold":0.25,"requiresQualityReview":true}', true);
SELECT public.append_audit_event('deployment.completed', null, 'Demo operator', 'TR-DEMO-DEPLOY-241', '{"version":"v2.4.1","gatesPassed":true}', true);
SELECT public.append_audit_event('rollback.completed', null, 'Demo operator', 'TR-DEMO-ROLLBACK-232', '{"target":"v2.3.2","reason":"Rollback rehearsal"}', true);