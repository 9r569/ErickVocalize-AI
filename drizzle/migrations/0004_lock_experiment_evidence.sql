-- Only the trusted evaluation service may move experiments through lifecycle states.
REVOKE UPDATE, DELETE ON public.experiments FROM authenticated;
DROP POLICY IF EXISTS "Operators update rows" ON public.experiments;
DROP POLICY IF EXISTS "Operators delete rows" ON public.experiments;

-- A dataset becomes immutable as soon as an experiment references it.
-- Create a new dataset version rather than changing the evidence behind an evaluation.
CREATE OR REPLACE FUNCTION public.prevent_mutation_of_referenced_dataset()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  v_dataset_id uuid;
BEGIN
  IF TG_OP = 'DELETE' THEN
    v_dataset_id := OLD.id;
  ELSE
    v_dataset_id := OLD.id;
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.experiments
    WHERE validation_dataset_id = v_dataset_id
       OR regression_dataset_id = v_dataset_id
  ) THEN
    RAISE EXCEPTION 'A dataset referenced by an experiment is immutable; create a new dataset version';
  END IF;

  IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.prevent_mutation_of_referenced_test_case()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF EXISTS (SELECT 1 FROM public.experiments WHERE validation_dataset_id = NEW.dataset_id OR regression_dataset_id = NEW.dataset_id) THEN
      RAISE EXCEPTION 'Test cases in a referenced dataset are immutable; create a new dataset version';
    END IF;
    RETURN NEW;
  ELSIF TG_OP = 'UPDATE' THEN
    IF EXISTS (SELECT 1 FROM public.experiments WHERE validation_dataset_id IN (OLD.dataset_id, NEW.dataset_id) OR regression_dataset_id IN (OLD.dataset_id, NEW.dataset_id)) THEN
      RAISE EXCEPTION 'Test cases in a referenced dataset are immutable; create a new dataset version';
    END IF;
    RETURN NEW;
  ELSE
    IF EXISTS (SELECT 1 FROM public.experiments WHERE validation_dataset_id = OLD.dataset_id OR regression_dataset_id = OLD.dataset_id) THEN
      RAISE EXCEPTION 'Test cases in a referenced dataset are immutable; create a new dataset version';
    END IF;
    RETURN OLD;
  END IF;
END;
$$;

DROP TRIGGER IF EXISTS datasets_immutable_after_experiment ON public.datasets;
CREATE TRIGGER datasets_immutable_after_experiment
BEFORE UPDATE OR DELETE ON public.datasets
FOR EACH ROW EXECUTE FUNCTION public.prevent_mutation_of_referenced_dataset();

DROP TRIGGER IF EXISTS test_cases_immutable_after_experiment ON public.test_cases;
CREATE TRIGGER test_cases_immutable_after_experiment
BEFORE INSERT OR UPDATE OR DELETE ON public.test_cases
FOR EACH ROW EXECUTE FUNCTION public.prevent_mutation_of_referenced_test_case();

-- Operators may create candidate versions only; only the release procedures can activate or mark them known-good.
DROP POLICY IF EXISTS "Operators create versions" ON public.strategy_versions;
CREATE POLICY "Operators create candidate versions" ON public.strategy_versions
FOR INSERT TO authenticated
WITH CHECK (
  created_by = (select auth.uid())
  AND NOT is_demo
  AND status = 'candidate'
  AND NOT is_known_good
  AND parent_id IS NOT NULL
  AND (public.has_role((select auth.uid()), 'admin') OR public.has_role((select auth.uid()), 'operator'))
);
