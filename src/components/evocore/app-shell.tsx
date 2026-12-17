import { useState } from "react";
import { Link, Outlet, useLocation } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Activity, BookOpen, ChevronRight, FlaskConical, GitBranch, History, LayoutDashboard, Menu, Network, ScrollText, Settings, ShieldCheck, TestTube2 } from "lucide-react";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { getRuntimeStatus } from "@/lib/runtime.functions";
import { useAuth } from "@/hooks/use-auth";
import { cn } from "@/lib/utils";

const navigation = [
  { to: "/", label: "Overview", icon: LayoutDashboard },
  { to: "/agents", label: "Agent Orchestrator", icon: Network },
  { to: "/experiments", label: "Experiments", icon: FlaskConical },
  { to: "/evaluations", label: "Evaluations", icon: TestTube2 },
  { to: "/drift", label: "Behavior & Drift", icon: Activity },
  { to: "/knowledge", label: "Knowledge Memory", icon: BookOpen },
  { to: "/versions", label: "Versions & Rollbacks", icon: GitBranch },
  { to: "/audit", label: "Audit Trail", icon: ScrollText },
  { to: "/settings", label: "Settings", icon: Settings },
] as const;

function Brand() {
  return <Link to="/" className="flex items-center gap-3" aria-label="EVOCORE overview"><span className="grid size-8 place-items-center rounded-md border border-primary/30 bg-primary/10 font-mono text-sm font-semibold text-primary">E/</span><span><span className="block text-sm font-semibold tracking-[0.16em] text-foreground">EVOCORE</span><span className="block font-mono text-[9px] uppercase tracking-[0.13em] text-muted-foreground">Research control plane</span></span></Link>;
}

function Navigation({ onNavigate }: { onNavigate?: () => void }) {
  const location = useLocation();
  return <nav className="mt-8 space-y-1" aria-label="Main navigation">{navigation.map((item) => {
    const active = item.to === "/" ? location.pathname === "/" : location.pathname.startsWith(item.to);
    const Icon = item.icon;
    return <Link key={item.to} to={item.to} onClick={onNavigate} className={cn("flex h-9 items-center gap-3 rounded-md px-3 text-[13px] transition-colors", active ? "bg-sidebar-accent font-medium text-sidebar-accent-foreground" : "text-sidebar-foreground/75 hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground")}><Icon className={cn("size-4", active && "text-primary")} /><span>{item.label}</span>{active && <span className="ml-auto h-4 w-0.5 rounded-full bg-primary" />}</Link>;
  })}</nav>;
}

function RuntimeIndicator() {
  const getRuntimeStatusFn = useServerFn(getRuntimeStatus);
  const { data, isLoading } = useQuery({ queryKey: ["evocore", "runtime"], queryFn: () => getRuntimeStatusFn(), staleTime: 60_000 });
  return <div className="flex items-center gap-2" title={data ? `${data.provider} · ${data.model}` : "Checking model configuration"}><span className={cn("size-1.5 rounded-full", isLoading ? "bg-muted-foreground" : data?.liveModelConfigured ? "bg-success" : "bg-warning")} /><span className="font-mono text-[10px] uppercase tracking-[0.08em] text-muted-foreground">{isLoading ? "Checking runtime" : data?.liveModelConfigured ? "Live model configured" : "Demo mode · model unconfigured"}</span></div>;
}

export function AppShell() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, role, displayName, signOut } = useAuth();
  return (
    <div className="min-h-screen bg-background">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-sidebar-border bg-sidebar px-4 py-5 lg:flex">
        <div className="px-2"><Brand /></div>
        <Navigation />
        <div className="mt-auto px-2">
          <div className="border-t border-sidebar-border pt-4"><div className="flex items-start gap-2"><ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" /><p className="text-[11px] leading-5 text-muted-foreground">Controlled orchestration research. No autonomous source-code modification.</p></div></div>
        </div>
      </aside>
      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-14 items-center border-b border-border bg-background/95 px-4 backdrop-blur sm:px-6">
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}><SheetTrigger asChild><Button variant="ghost" size="icon" className="mr-2 lg:hidden" aria-label="Open navigation"><Menu className="size-5" /></Button></SheetTrigger><SheetContent side="left" className="w-72 bg-sidebar p-5"><Brand /><Navigation onNavigate={() => setMobileOpen(false)} /></SheetContent></Sheet>
          <div className="hidden min-w-0 items-center gap-2 text-xs text-muted-foreground md:flex"><span>EVOCORE</span><ChevronRight className="size-3" /><span className="truncate text-foreground">Self-Evolving Autonomous AI Platform</span></div>
          <div className="ml-auto flex items-center gap-4"><RuntimeIndicator />{user ? <div className="flex items-center gap-2"><span className="hidden text-right sm:block"><span className="block max-w-32 truncate text-xs font-medium">{displayName}</span><span className="block font-mono text-[9px] uppercase tracking-wider text-muted-foreground">{role ?? "member"}</span></span><Button variant="ghost" size="sm" onClick={() => void signOut()}>Sign out</Button></div> : <Button asChild size="sm" variant="outline"><Link to="/login">Operator sign in</Link></Button>}</div>
        </header>
        <main className="mx-auto w-full max-w-[1600px] p-4 sm:p-6 lg:p-8"><Outlet /></main>
        <footer className="mx-auto flex max-w-[1600px] flex-col gap-1 border-t border-border px-4 py-5 text-[11px] text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8"><span>EVOCORE research prototype · configuration versions only</span><span className="font-mono">AUDITABLE · REVERSIBLE · OPERATOR CONTROLLED</span></footer>
      </div>
    </div>
  );
}