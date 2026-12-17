import { createFileRoute } from "@tanstack/react-router";
import { EvaluationsModule } from "@/components/evocore/operational-modules";
export const Route = createFileRoute("/evaluations")({ head: () => ({ meta: [{ title: "Evaluation Lab | EVOCORE" }] }), component: EvaluationsModule });