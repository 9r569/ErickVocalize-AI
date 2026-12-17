import { createFileRoute } from "@tanstack/react-router";
import { workspaceQueryOptions } from "@/lib/workspace";
import { EvaluationsModule } from "@/components/evocore/operational-modules";
export const Route = createFileRoute("/evaluations")({ loader: ({ context }) => context.queryClient.ensureQueryData(workspaceQueryOptions), head: () => ({ meta: [{ title: "Evaluation Lab | EVOCORE" }] }), component: EvaluationsModule });