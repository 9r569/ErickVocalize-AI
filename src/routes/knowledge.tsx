import { createFileRoute } from "@tanstack/react-router";
import { KnowledgeModule } from "@/components/evocore/operational-modules";
export const Route = createFileRoute("/knowledge")({
  head: () => ({ meta: [{ title: "Knowledge Memory | EVOCORE" }, { name: "description", content: "Versioned durable knowledge with provenance, search, tags and archive controls." }] }),
  component: KnowledgeModule,
});