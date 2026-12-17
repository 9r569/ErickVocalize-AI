import { createFileRoute } from "@tanstack/react-router";
import { KnowledgeModule } from "@/components/evocore/operational-modules";
export const Route = createFileRoute("/knowledge")({ head: () => ({ meta: [{ title: "Knowledge Memory | EVOCORE" }] }), component: KnowledgeModule });