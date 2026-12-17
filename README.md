# EVOCORE — Controlled AI Improvement Platform

EVOCORE is a research platform for orchestrating specialized AI stages, maintaining sourced knowledge, creating evaluation datasets, comparing candidate strategy configurations, monitoring behavior drift, and keeping an auditable release history.

> EVOCORE does not autonomously rewrite or deploy its own executable source code. Candidate changes are configuration data and releases require controlled operator action.

## Current implementation

- **Overview:** system posture, workflow history, release gates and audit activity.
- **Agent Orchestrator:** Planner, Researcher, Critic, Verifier and Synthesizer stages. Demo mode is deterministic and explicitly marked simulated; live mode requires server-side model credentials.
- **Knowledge Memory:** add, search and archive sourced knowledge records with tags and provenance.
- **Evaluation Lab:** create development, validation and holdout datasets, and add expected-output test cases.
- **Experiments:** create candidate strategy versions and draft experiments with separate validation and regression datasets.
- **Behavior & Drift:** inspect persisted output-signature comparison snapshots.
- **Versions & Rollbacks:** inspect immutable strategy versions and deployment history.
- **Audit Trail:** inspect hash-chained events and export filtered events as CSV.
- **Settings:** configure validation, drift and regression thresholds.

## Important limitations

Not every workflow is fully automated yet: evaluation execution, end-to-end experiment scoring, automated drift snapshot generation, and end-to-end experiment scoring, automated drift snapshot generation, and production-level end-to-end verification still require implementation. Creating an experiment does not run it or deploy it.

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

Run these checks after configuring the required Supabase environment variables. They have not been certified as passing by this repository sync.

## Security

- Never commit API keys, service-role keys, database passwords, or .env values.
- Live model credentials must remain server-side.
- Do not treat demo-mode output as a real model response.
- Do not deploy a candidate solely because drift was detected or a single score increased.
