import { createFileRoute } from "@tanstack/react-router";
import { AuditModule } from "@/components/evocore/operational-modules";
export const Route = createFileRoute("/audit")({ head: () => ({ meta: [{ title: "Audit Trail | EVOCORE" }] }), component: AuditModule });