import { createServerFn } from "@tanstack/react-start";

export const getRuntimeStatus = createServerFn({ method: "GET" }).handler(async () => ({
  liveModelConfigured: Boolean(process.env["LOVABLE_API_KEY"]),
  provider: "Lovable AI Gateway",
  model: "openai/gpt-6-astra",
}));