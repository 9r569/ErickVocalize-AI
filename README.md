# EVOCORE — Controlled AI Improvement Platform

EVOCORE is a research platform for orchestrating specialized AI stages, maintaining sourced knowledge, creating evaluation datasets, comparing candidate strategy configurations, monitoring behavior drift, and keeping an auditable release history.

> EVOCORE does not autonomously rewrite or deploy its own executable source code. Candidate changes are configuration data and releases require controlled operator action.

## Current implementation

- **Overview:** system posture, workflow history, release gates and audit activity.
- **Agent Orchestrator:** Planner, Researcher, Critic, Verifier and Synthesizer stages. Demo mode is deterministic and explicitly marked simulated; live mode requires server-side model credentials.
- **Knowledge Memory:** add, search and archive sourced knowledge records with tags and provenance.
- **Evaluation Lab:** create development, validation and holdout datasets, and add expected-output test cases.
- **Experiment evaluation runner:** run live model evaluations over validation and holdout suites, compare candidate outputs with baseline outputs, persist per-case scores, calculate eligibility gates, and write drift snapshots. The current scoring is expected-token coverage plus explicit pattern checks; it is not semantic or factual verification.
- **Experiments:** create candidate strategy versions and draft experiments with separate validation and regression datasets.
- **Behavior & Drift:** inspect persisted output-signature comparison snapshots.
- **Versions & Rollbacks:** inspect immutable strategy versions and deployment history.
- **Audit Trail:** inspect hash-chained events and export filtered events as CSV.
- **Settings:** configure validation, drift and regression thresholds.

## Important limitations

The evaluation runner is implemented but has not yet been certified by a successful CI run or against a configured Supabase project and live model credential. Production readiness still requires integration tests, migration/RLS verification, first-admin onboarding, monitoring, backup/restore, and deployment validation. Creating an experiment does not run it or deploy it.

The lexical scoring utility is a transparent word-overlap rubric. It is not a semantic evaluator, a measure of model confidence, or proof that an answer is factually correct.

## Stack

- React 19 + TypeScript
- TanStack Start / Router
- Tailwind CSS
- Supabase Auth + PostgreSQL
- Drizzle schema/migrations
- Vitest

## Local development

Requirements: Node.js compatible with the project toolchain and npm.

    npm install
    npm run dev

## Quality checks

    npm run lint
    npm test
    npm run build

Run these checks after configuring the required Supabase environment variables. A GitHub Actions workflow now runs these checks on pushes and pull requests. A successful run is still required before treating the build as verified.

## Security

- Never commit API keys, service-role keys, database passwords, or .env values.
- Live model credentials must remain server-side.
- Do not treat demo-mode output as a real model response.
- Do not deploy a candidate solely because drift was detected or a single score increased.
