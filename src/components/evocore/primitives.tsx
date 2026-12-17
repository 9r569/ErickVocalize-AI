import type { ReactNode } from "react";
import { AlertCircle, Inbox } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export function PageHeader({ eyebrow, title, description, actions }: { eyebrow?: string; title: string; description: string; actions?: ReactNode }) {
  return (
    <header className="mb-7 flex flex-col gap-5 border-b border-border pb-6 lg:flex-row lg:items-end lg:justify-between">
      <div className="max-w-3xl">
        {eyebrow && <p className="mb-2 font-mono text-[11px] font-medium uppercase tracking-[0.18em] text-primary">{eyebrow}</p>}
        <h1 className="text-balance text-2xl font-semibold tracking-[-0.025em] text-foreground sm:text-[28px]">{title}</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">{description}</p>
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}

export function Section({ title, description, action, children, className }: { title: string; description?: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cn("border-t border-border py-5 first:border-t-0 first:pt-0", className)}>
      <div className="mb-4 grid grid-cols-[minmax(0,1fr)_auto] items-start gap-4">
        <div className="min-w-0">
          <h2 className="text-sm font-semibold tracking-[-0.01em] text-foreground">{title}</h2>
          {description && <p className="mt-1 text-xs leading-5 text-muted-foreground">{description}</p>}
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </div>
      {children}
    </section>
  );
}

const statusStyles: Record<string, string> = {
  positive: "border-success/25 bg-success/10 text-success",
  negative: "border-destructive/30 bg-destructive/10 text-destructive",
  warning: "border-warning/30 bg-warning/10 text-warning",
  info: "border-info/30 bg-info/10 text-info",
  neutral: "border-border bg-secondary/70 text-muted-foreground",
};

export function StatusBadge({ children, tone = "neutral", dot = false }: { children: ReactNode; tone?: keyof typeof statusStyles | string; dot?: boolean }) {
  return <Badge variant="outline" className={cn("gap-1.5 rounded-sm px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-[0.08em]", statusStyles[tone] ?? statusStyles["neutral"])}>{dot && <span className="size-1.5 rounded-full bg-current" />}{children}</Badge>;
}

export function statusTone(status: string): string {
  if (["active", "completed", "passed", "eligible", "deployed", "healthy", "idle"].includes(status)) return "positive";
  if (["failed", "rolled_back", "breach", "error"].includes(status)) return "negative";
  if (["running", "queued", "draft", "candidate", "review"].includes(status)) return "warning";
  return "neutral";
}

export function MetricStrip({ items }: { items: Array<{ label: string; value: string; detail?: string; tone?: string }> }) {
  return (
    <dl className="grid grid-cols-2 overflow-hidden rounded-md border border-border bg-card/45 md:grid-cols-3 xl:grid-cols-6">
      {items.map((item, index) => (
        <div key={item.label} className={cn("min-w-0 px-4 py-4", index > 0 && "border-l border-border max-md:nth-[3]:border-l-0 max-md:border-t max-md:nth-[1]:border-t-0 max-md:nth-[2]:border-t-0")}>
          <dt className="truncate font-mono text-[10px] uppercase tracking-[0.1em] text-muted-foreground">{item.label}</dt>
          <dd className={cn("mt-2 truncate text-xl font-semibold tracking-[-0.03em]", item.tone === "positive" && "text-success", item.tone === "negative" && "text-destructive", item.tone === "warning" && "text-warning")}>{item.value}</dd>
          {item.detail && <dd className="mt-1 truncate text-[11px] text-muted-foreground">{item.detail}</dd>}
        </div>
      ))}
    </dl>
  );
}

export function EmptyState({ title, description, action }: { title: string; description: string; action?: ReactNode }) {
  return <div className="flex min-h-44 flex-col items-center justify-center rounded-md border border-dashed border-border px-6 text-center"><Inbox className="mb-3 size-5 text-muted-foreground" /><h3 className="text-sm font-medium">{title}</h3><p className="mt-1 max-w-md text-xs leading-5 text-muted-foreground">{description}</p>{action && <div className="mt-4">{action}</div>}</div>;
}

export function InlineError({ message }: { message: string }) {
  return <div role="alert" className="flex items-start gap-2 rounded-md border border-destructive/30 bg-destructive/10 p-3 text-xs leading-5 text-destructive"><AlertCircle className="mt-0.5 size-4 shrink-0" />{message}</div>;
}

export function formatTime(value: string | null) {
  if (!value) return "Not recorded";
  return new Intl.DateTimeFormat("en", { month: "short", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date(value));
}

export function formatScore(value: number | null) {
  return value === null ? "—" : `${(value * 100).toFixed(1)}%`;
}

export function shortId(value: string | null, length = 8) {
  return value ? value.slice(0, length) : "—";
}