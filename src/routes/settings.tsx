import { createFileRoute } from "@tanstack/react-router";
import { SettingsModule } from "@/components/evocore/operational-modules";
export const Route = createFileRoute("/settings")({ head: () => ({ meta: [{ title: "Settings | EVOCORE" }] }), component: SettingsModule });