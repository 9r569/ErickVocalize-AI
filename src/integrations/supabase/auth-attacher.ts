import { createMiddleware } from "@tanstack/react-start";
import { supabase } from "./client";

// Attach the browser's current Supabase access token to server-function requests.
// The server-side requireSupabaseAuth middleware validates it with Supabase.
export const attachSupabaseAuth = createMiddleware({ type: "function" }).client(
  async ({ next }) => {
    const { data, error } = await supabase.auth.getSession();
    if (error) throw new Error("Could not read the current authentication session.");
    const token = data.session?.access_token;
    return next({
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
  },
);
