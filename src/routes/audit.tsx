import { createFileRoute } from "@tanstack/react-router";
import { workspaceQueryOptions } from "@/lib/workspace";
import { AuditModule } from "@/components/evocore/operational-modules";
export const Route = createFileRoute("/audit")({ loader: ({ context }) => context.queryClient.ensureQueryData(workspaceQueryOptions), head: () => ({ meta: [{ title: "Audit Trail | EVOCORE" }] }), component: AuditModule });