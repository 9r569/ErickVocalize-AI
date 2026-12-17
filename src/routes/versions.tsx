import { createFileRoute } from "@tanstack/react-router";
import { ModulePending } from "@/components/evocore/module-pending";
export const Route = createFileRoute("/versions")({
  head: () => ({ meta: [{ title: "Versions & Rollbacks | EVOCORE" }, { name: "description", content: "Immutable strategy versions, gated deployments, operator confirmation, and known-good rollback." }, { property: "og:title", content: "EVOCORE Versions & Rollbacks" }, { property: "og:description", content: "Operator-gated, reversible configuration releases." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: () => <ModulePending eyebrow="Release control" title="Versions & Rollbacks" description="Inspect immutable configurations and control administrator-confirmed deployment and known-good rollback." />,
});