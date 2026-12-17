import { createFileRoute } from "@tanstack/react-router";
import { workspaceQueryOptions } from "@/lib/workspace";
import { VersionsModule } from "@/components/evocore/operational-modules";
export const Route = createFileRoute("/versions")({ loader: ({ context }) => context.queryClient.ensureQueryData(workspaceQueryOptions), head: () => ({ meta: [{ title: "Versions & Rollbacks | EVOCORE" }] }), component: VersionsModule });