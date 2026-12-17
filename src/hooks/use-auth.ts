import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

export type AppRole = "admin" | "operator" | "viewer" | null;

export function useAuth() {
  const queryClient = useQueryClient();
  const [user, setUser] = useState<User | null>(null);
  const [role, setRole] = useState<AppRole>(null);
  const [displayName, setDisplayName] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    const loadProfile = async (nextUser: User | null) => {
      if (!nextUser) {
        if (mounted) { setRole(null); setDisplayName(null); }
        return;
      }
      const [{ data: roles }, { data: profile }] = await Promise.all([
        supabase.from("user_roles").select("role").eq("user_id", nextUser.id),
        supabase.from("profiles").select("display_name").eq("id", nextUser.id).maybeSingle(),
      ]);
      if (!mounted) return;
      const roleNames = roles?.map((item) => item.role) ?? [];
      setRole(roleNames.includes("admin") ? "admin" : roleNames.includes("operator") ? "operator" : roleNames.includes("viewer") ? "viewer" : null);
      setDisplayName(profile?.display_name ?? nextUser.email?.split("@")[0] ?? "Operator");
    };
    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      setUser(data.session?.user ?? null);
      void loadProfile(data.session?.user ?? null).finally(() => { if (mounted) setLoading(false); });
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return;
      setUser(session?.user ?? null);
      setLoading(false);
      setTimeout(() => {
        void loadProfile(session?.user ?? null);
        void queryClient.invalidateQueries({ queryKey: ["evocore"] });
      }, 0);
    });
    return () => { mounted = false; listener.subscription.unsubscribe(); };
  }, [queryClient]);

  const signOut = async () => { await supabase.auth.signOut(); };
  return { user, role, displayName, loading, signOut, isAdmin: role === "admin", canOperate: role === "admin" || role === "operator" };
}