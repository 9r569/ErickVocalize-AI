import { createFileRoute } from "@tanstack/react-router";
import { ModulePending } from "@/components/evocore/module-pending";
export const Route = createFileRoute("/experiments")({
  head: () => ({ meta: [{ title: "Experiments | EVOCORE" }, { name: "description", content: "Candidate strategy experiments and separated validation and regression suites." }, { property: "og:title", content: "EVOCORE Experiments" }, { property: "og:description", content: "Measurable candidate strategy experiments." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: () => <ModulePending eyebrow="Candidate research" title="Experiments" description="Create and assess isolated strategy candidates against validation and holdout regression suites." />,
});