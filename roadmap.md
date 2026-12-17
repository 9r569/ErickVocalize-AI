# EVOCORE delivery roadmap

## Implemented in the current repository

- [x] Shared dashboard shell and five-stage agent orchestrator UI.
- [x] Deterministic demo workflow and live-model execution path with explicit mode labeling.
- [x] Knowledge Memory: add, search, tag, provenance and archive records.
- [x] Evaluation Lab: create datasets and expected-output test cases.
- [x] Experiments: create candidate strategy versions and draft experiments with separate validation and holdout datasets.
- [x] Behavior & Drift: inspect persisted drift snapshots and examples.
- [x] Audit Trail: filter events and export CSV.
- [x] Versions: inspect immutable strategy versions and deployment history.
- [x] Administrator-only deployment and rollback UI calling database-enforced release procedures.
- [x] Settings: administrator-only validation, regression and drift threshold updates.

## Still required before production

- [ ] Implement evaluation execution over every active test case and persist per-case results.
- [ ] Implement experiment orchestration that runs validation and independent holdout suites.
- [ ] Calculate experiment eligibility only from completed validation, regression and safety gates.
- [ ] Generate and persist drift snapshots from real baseline/candidate output comparisons.
- [ ] Add end-to-end tests for knowledge CRUD, evaluation runs, experiment lifecycle, deployment and rollback.
- [ ] Run and fix lint, unit tests, type-check/build in a configured environment.
- [ ] Verify Supabase migrations, RLS policies and first-admin onboarding in a clean project.
- [ ] Add operational monitoring, backup/restore procedures and production deployment configuration.

## Safety boundaries

- Candidate versions are immutable configuration records, not executable code.
- Deployment and rollback are database-gated and require an administrator.
- Demo workflow outputs are simulated and must never be presented as real model output.
- The current lexical scoring helper is a transparent word-overlap heuristic, not a semantic truth evaluator.
