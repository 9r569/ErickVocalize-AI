import { createFileRoute } from "@tanstack/react-router";
import { workspaceQueryOptions } from "@/lib/workspace";
import { DriftModule } from "@/components/evocore/operational-modules";
export const Route = createFileRoute("/drift")({ loader: ({ context }) => context.queryClient.ensureQueryData(workspaceQueryOptions), head: () => ({ meta: [{ title: "Behavior & Drift | EVOCORE" }] }), component: DriftModule });