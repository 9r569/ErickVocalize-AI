import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Link, createRootRouteWithContext, useRouter, HeadContent, Scripts, type ErrorComponentProps } from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";
import { Toaster } from "@/components/ui/sonner";
import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { AppShell } from "@/components/evocore/app-shell";

function NotFoundComponent() {
  return <div className="flex min-h-[60vh] items-center justify-center px-4"><div className="max-w-md text-center"><p className="font-mono text-xs uppercase tracking-widest text-primary">404 · route not found</p><h1 className="mt-3 text-2xl font-semibold">This research view does not exist</h1><p className="mt-2 text-sm text-muted-foreground">Return to the system overview to inspect the current workspace.</p><Link to="/" className="mt-6 inline-flex rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground">Go to overview</Link></div></div>;
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => { reportLovableError(error, { boundary: "tanstack_root_error_component" }); }, [error]);
  return <div className="flex min-h-[60vh] items-center justify-center px-4"><div className="max-w-md text-center"><p className="font-mono text-xs uppercase tracking-widest text-destructive">Workspace read failed</p><h1 className="mt-3 text-xl font-semibold">This page did not load</h1><p className="mt-2 text-sm text-muted-foreground">The workspace may be temporarily unavailable. Retry the request or return to the overview.</p><div className="mt-6 flex justify-center gap-2"><button onClick={() => { void router.invalidate(); reset(); }} className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground">Retry</button><a href="/" className="rounded-md border border-input px-4 py-2 text-sm">Overview</a></div></div></div>;
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" }, { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "EVOCORE — Self-Evolving Autonomous AI Platform" },
      { name: "description", content: "A controlled research platform for agent orchestration, measurable evaluation, behavior drift, knowledge memory, and operator-gated releases." },
      { name: "author", content: "EVOCORE Research" },
      { property: "og:title", content: "EVOCORE Research Control Plane" },
      { property: "og:description", content: "Auditable agent experiments with evaluation gates, drift monitoring, and reversible configuration deployments." },
      { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "preconnect", href: "https://fonts.googleapis.com" }, { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500&family=Inter:wght@400;500;600;650;700&display=swap" },
      { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return <html lang="en" className="dark"><head><HeadContent /></head><body>{children}<Scripts /></body></html>;
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  return <QueryClientProvider client={queryClient}><AppShell /><Toaster position="bottom-right" theme="dark" /></QueryClientProvider>;
}