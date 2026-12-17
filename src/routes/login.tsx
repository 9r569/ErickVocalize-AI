import { createFileRoute } from "@tanstack/react-router";
import { ModulePending } from "@/components/evocore/module-pending";
export const Route = createFileRoute("/login")({
  head: () => ({ meta: [{ title: "Operator Sign In | EVOCORE" }, { name: "description", content: "Authenticate an EVOCORE research operator or administrator." }, { property: "og:title", content: "EVOCORE Operator Sign In" }, { property: "og:description", content: "Controlled access to research operations." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: () => <ModulePending eyebrow="Controlled access" title="Operator sign in" description="Email, Google, and Lovable providers are enabled in Cloud, but the sign-in interface is not complete in this build." />,
});