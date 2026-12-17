import { createFileRoute } from "@tanstack/react-router";
import { ExperimentsModule } from "@/components/evocore/operational-modules";
export const Route = createFileRoute("/experiments")({ head: () => ({ meta: [{ title: "Experiments | EVOCORE" }] }), component: ExperimentsModule });