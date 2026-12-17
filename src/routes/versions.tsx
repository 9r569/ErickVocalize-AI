import { createFileRoute } from "@tanstack/react-router";
import { VersionsModule } from "@/components/evocore/operational-modules";
export const Route = createFileRoute("/versions")({ head: () => ({ meta: [{ title: "Versions & Rollbacks | EVOCORE" }] }), component: VersionsModule });