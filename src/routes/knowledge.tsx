import { createFileRoute } from "@tanstack/react-router";
import { ModulePending } from "@/components/evocore/module-pending";
export const Route = createFileRoute("/knowledge")({
  head: () => ({ meta: [{ title: "Knowledge Memory | EVOCORE" }, { name: "description", content: "Versioned durable knowledge and task memory with provenance, citations, search, and status." }, { property: "og:title", content: "EVOCORE Knowledge Memory" }, { property: "og:description", content: "Versioned, cited research knowledge with provenance." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: () => <ModulePending eyebrow="Grounded context" title="Knowledge Memory" description="Search durable knowledge and task memory with source provenance, versions, and internal record citations." />,
});