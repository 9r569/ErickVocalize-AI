import { createFileRoute } from "@tanstack/react-router";
import { workspaceQueryOptions } from "@/lib/workspace";
import { SettingsModule } from "@/components/evocore/operational-modules";
export const Route = createFileRoute("/settings")({ loader: ({ context }) => context.queryClient.ensureQueryData(workspaceQueryOptions), head: () => ({ meta: [{ title: "Settings | EVOCORE" }] }), component: SettingsModule });