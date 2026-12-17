# EVOCORE — Controlled AI Improvement Platform

EVOCORE is a research platform for orchestrating specialized AI stages, maintaining sourced knowledge, creating evaluation datasets, comparing candidate strategy configurations, monitoring behavior drift, and keeping an auditable release history.

> EVOCORE does not autonomously rewrite or deploy its own executable source code. Candidate changes are configuration data and releases require controlled operator action.

## Current implementation

- **Overview:** system posture, workflow history, release gates and audit activity.
- **Agent Orchestrator:** Planner, Researcher, Critic, Verifier and Synthesizer stages. Demo mode is deterministic and explicitly marked simulated; live mode requires server-side model credentials.
- **Knowledge Memory:** add, search and archive sourced knowledge records with tags and provenance.
- **Evaluation Lab:** create development, validation and holdout datasets, and add expected-output test cases.
- **Experiment evaluation runner:** run live model evaluations over validation and holdout suites (10 active cases maximum per suite), compare candidate outputs with baseline outputs, persist each attempt and per-case scores, calculate eligibility gates, and write drift snapshots. The current scoring is expected-token coverage plus explicit pattern checks; it is not semantic or factual verification.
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

## Setup and local development

Requirements: Node.js 22 and npm.

1. Copy `.env.example` to `.env` and set the Supabase project URL and publishable key.
2. Set `SUPABASE_SERVICE_ROLE_KEY` only in the server environment. Never expose it through a `VITE_` variable or commit it.
3. Link the Supabase project and apply the tracked migrations:

       npx supabase login
       npx supabase link --project-ref YOUR_PROJECT_REF
       npx supabase migration list
       npx supabase db push

   On an existing database, inspect migration history and current tables first. If the schema was previously applied manually, reconcile the migration history with `supabase migration repair`; do not blindly rerun the initial schema against existing tables.

4. Register the first user. The database trigger assigns the first registered account the administrator role; subsequent accounts are operators by default. Review this onboarding behavior before opening public registration.
5. Add `LOVABLE_API_KEY` as a server-side secret to enable live agent and evaluation calls. Without it, live evaluations are blocked; deterministic demo workflows remain separate.

Then install and run:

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
- Demo experiments, datasets, versions, and evaluation runs cannot authorize live deployment or rollback.
- Deployment and rollback transitions are serialized and re-check the latest validation and holdout run in the database.
- Do not deploy a candidate solely because drift was detected or a single score increased.
