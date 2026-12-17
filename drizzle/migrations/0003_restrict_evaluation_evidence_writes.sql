-- Evaluation evidence, drift snapshots and deployment history are written only by trusted server code.
REVOKE INSERT, UPDATE, DELETE ON public.experiment_runs FROM authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.evaluation_results FROM authenticated;
REVOKE INSERT ON public.drift_snapshots FROM authenticated;
REVOKE INSERT ON public.deployments FROM authenticated;

DROP POLICY IF EXISTS "Operators insert child rows" ON public.experiment_runs;
DROP POLICY IF EXISTS "Operators update child rows" ON public.experiment_runs;
DROP POLICY IF EXISTS "Operators delete child rows" ON public.experiment_runs;

DROP POLICY IF EXISTS "Operators insert child rows" ON public.evaluation_results;
DROP POLICY IF EXISTS "Operators update child rows" ON public.evaluation_results;
DROP POLICY IF EXISTS "Operators delete child rows" ON public.evaluation_results;

DROP POLICY IF EXISTS "Operators record drift" ON public.drift_snapshots;
DROP POLICY IF EXISTS "Admins record deployments" ON public.deployments;
