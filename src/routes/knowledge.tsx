import { createFileRoute } from "@tanstack/react-router";
import { workspaceQueryOptions } from "@/lib/workspace";
import { KnowledgeModule } from "@/components/evocore/operational-modules";
export const Route = createFileRoute("/knowledge")({ loader: ({ context }) => context.queryClient.ensureQueryData(workspaceQueryOptions), head: () => ({ meta: [{ title: "Knowledge Memory | EVOCORE" }] }), component: KnowledgeModule });