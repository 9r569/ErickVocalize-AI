import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "Operator Sign In | EVOCORE" },
      { name: "description", content: "Authenticate an EVOCORE research operator or administrator." },
    ],
  }),
  component: LoginPage,
});

function LoginPage() {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!authLoading && user) void navigate({ to: "/" });
  }, [authLoading, user, navigate]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      if (mode === "signin") {
        const { error: authError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (authError) throw authError;
        await navigate({ to: "/" });
      } else {
        const { data, error: authError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { emailRedirectTo: window.location.origin },
        });
        if (authError) throw authError;
        if (data.session) {
          await navigate({ to: "/" });
        } else {
          setMessage("Account request received. Check your email to confirm the account, then sign in.");
        }
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Authentication failed. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-12">
      <section className="w-full max-w-md rounded-xl border border-border bg-card p-7 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">EVOCORE / CONTROL PLANE</p>
        <h1 className="mt-3 text-2xl font-semibold tracking-tight">{mode === "signin" ? "Operator sign in" : "Create operator account"}</h1>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          Controlled access to AI research, evaluation, and release operations.
        </p>

        <form onSubmit={submit} className="mt-7 space-y-5">
          <div className="space-y-2">
            <Label htmlFor="email">Email address</Label>
            <Input id="email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="name@company.com" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="password">Password</Label>
            <Input id="password" type="password" autoComplete={mode === "signin" ? "current-password" : "new-password"} minLength={8} required value={password} onChange={(event) => setPassword(event.target.value)} placeholder="At least 8 characters" />
          </div>
          {error && <p role="alert" className="rounded-md border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive">{error}</p>}
          {message && <p role="status" className="rounded-md border border-border bg-muted/40 p-3 text-sm">{message}</p>}
          <Button type="submit" className="w-full" disabled={busy || authLoading}>
            {busy ? "Please wait…" : mode === "signin" ? "Sign in" : "Create account"}
          </Button>
        </form>

        <div className="mt-6 border-t border-border pt-5 text-center text-sm">
          <span className="text-muted-foreground">{mode === "signin" ? "New to this workspace?" : "Already have an account?"}</span>{" "}
          <button type="button" className="font-medium text-primary underline-offset-4 hover:underline" onClick={() => { setMode(mode === "signin" ? "signup" : "signin"); setError(null); setMessage(null); }}>
            {mode === "signin" ? "Create account" : "Sign in"}
          </button>
        </div>
        <p className="mt-5 text-xs leading-5 text-muted-foreground">
          On a fresh database, the first registered account receives administrator access. Later accounts receive operator access by default. Restrict public registration in Supabase after onboarding the required team.
        </p>
      </section>
    </main>
  );
}
