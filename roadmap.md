# EVOCORE delivery roadmap

## Implemented in the current repository

- [x] Shared dashboard shell and five-stage agent orchestrator UI.
- [x] Deterministic demo workflow and live-model execution path with explicit mode labeling.
- [x] Knowledge Memory: add, search, tag, provenance and archive records.
- [x] Evaluation Lab: create datasets and expected-output test cases.
- [x] Live experiment evaluation runner: execute candidate validation and baseline/candidate holdout calls, persist per-case outputs and lexical coverage, apply configured release thresholds, and calculate eligibility.
- [x] Generate and persist baseline-versus-candidate output drift snapshots during evaluation.
- [x] Preserve immutable evaluation attempts and make release procedures re-check the latest validation and regression runs.
- [x] Separate real baseline versions from demo seed records and block demo experiments, datasets, runs and versions from authorizing live releases.
- [x] Experiments: create candidate strategy versions and draft experiments with separate validation and holdout datasets.
- [x] Behavior & Drift: inspect persisted drift snapshots and examples.
- [x] Audit Trail: filter events and export CSV.
- [x] Versions: inspect immutable strategy versions and deployment history.
- [x] Administrator-only deployment and rollback UI calling database-enforced release procedures.
- [x] Settings: administrator-only validation, regression and drift threshold updates.

## Still required before production

- [ ] Expand evaluation metrics beyond lexical coverage with independently validated semantic and task-specific evaluators.
- [x] Implement experiment orchestration that runs validation and independent holdout suites (live model calls; capped at 10 active cases per suite).
- [x] Calculate experiment eligibility from completed validation, regression and configured obvious safety-pattern gates.
- [x] Generate and persist drift snapshots from real baseline/candidate output comparisons.
- [ ] Add end-to-end tests for knowledge CRUD, evaluation runs, experiment lifecycle, deployment and rollback.
- [ ] Run and fix lint, unit tests, type-check/build in a configured environment; GitHub Actions workflow added but no run result has been observed yet.
- [ ] Verify Supabase migrations, RLS policies and first-admin onboarding in a clean project.
- [ ] Add operational monitoring, backup/restore procedures and production deployment configuration.

## Safety boundaries

- Candidate versions are immutable configuration records, not executable code.
- Deployment and rollback are database-gated, serialized, and require an administrator.
- Demo records cannot authorize a real deployment or rollback.
- Demo workflow outputs are simulated and must never be presented as real model output.
- The current lexical scoring helper is a transparent word-overlap heuristic, not a semantic truth evaluator.
