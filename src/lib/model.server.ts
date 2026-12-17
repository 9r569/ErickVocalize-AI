import { GatewayError, streamResponse } from "@lovable.dev/ai-gateway";

export function isLiveModelConfigured() {
  return Boolean(process.env["LOVABLE_API_KEY"]);
}

export async function generateLiveText(instructions: string, input: string, reasoningEffort: "low" | "medium" | "high" = "low") {
  try {
    const stream = await streamResponse({
      model: "openai/gpt-6-astra",
      instructions,
      input,
      reasoning: { effort: reasoningEffort },
      max_output_tokens: 1200,
    });
    let text = "";
    let refusal = "";
    for await (const event of stream as AsyncIterable<unknown>) {
      if (typeof event !== "object" || event === null || !("type" in event)) continue;
      if (event.type === "response.output_text.delta" && "delta" in event && typeof event.delta === "string") text += event.delta;
      if (event.type === "response.refusal.delta" && "delta" in event && typeof event.delta === "string") refusal += event.delta;
    }
    if (refusal) throw new Error(`Model refused the request: ${refusal}`);
    if (!text.trim()) throw new Error("Model returned no text output");
    return text.trim();
  } catch (error) {
    if (error instanceof GatewayError) {
      console.error("AI Gateway request failed", { code: error.code, outcome: error.outcome, recovery: error.recovery, ids: error.ids });
      throw new Error("Live model request failed. No successful model call is being reported; use deterministic demo mode or inspect the server logs.");
    }
    throw error;
  }
}