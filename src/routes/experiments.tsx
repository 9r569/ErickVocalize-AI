import { createFileRoute } from "@tanstack/react-router";
import { workspaceQueryOptions } from "@/lib/workspace";
import { ExperimentsModule } from "@/components/evocore/operational-modules";
export const Route = createFileRoute("/experiments")({ loader: ({ context }) => context.queryClient.ensureQueryData(workspaceQueryOptions), head: () => ({ meta: [{ title: "Experiments | EVOCORE" }] }), component: ExperimentsModule });