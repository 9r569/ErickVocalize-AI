import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Json } from "@/integrations/supabase/types";

export async function requireRole(supabase: SupabaseClient<Database>, userId: string, roles: Array<"admin" | "operator">) {
  for (const role of roles) {
    const { data, error } = await supabase.rpc("has_role", { _user_id: userId, _role: role });
    if (error) throw new Error("Unable to verify operator permissions");
    if (data) return role;
  }
  throw new Error(roles.includes("admin") && roles.length === 1 ? "Administrator role required" : "Operator role required");
}

export async function recordAudit(input: {
  eventType: string;
  actorId: string;
  actorLabel: string;
  traceId?: string;
  details: Json;
}) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { error } = await supabaseAdmin.rpc("append_audit_event", {
    p_event_type: input.eventType,
    p_actor_id: input.actorId,
    p_actor_label: input.actorLabel,
    p_trace_id: input.traceId ?? "",
    p_details: input.details,
    p_is_demo: false,
  });
  if (error) throw new Error("Operation completed, but audit recording failed");
}