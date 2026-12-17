import { createFileRoute } from "@tanstack/react-router";
import { DriftModule } from "@/components/evocore/operational-modules";
export const Route = createFileRoute("/drift")({ head: () => ({ meta: [{ title: "Behavior & Drift | EVOCORE" }] }), component: DriftModule });