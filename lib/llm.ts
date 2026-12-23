import OpenAI from "openai";
import { z } from "zod";
import type { Llm, TranscriptEntry } from "./engine";

// Única integración con el proveedor.

const MAX_OUTPUT_TOKENS = 300;
const TIMEOUT_MS = 20_000;

export class LlmError extends Error {}

type InputItem = OpenAI.Responses.ResponseInputItem;

function toInput(entry: TranscriptEntry): InputItem[] {
  switch (entry.type) {
    case "user":
      return [{ role: "user", content: entry.text }];
    case "model":
      return entry.raw as InputItem[];
    case "scripted":
      return [{ role: "assistant", content: entry.text }];
    case "tool":
      return [
        { type: "function_call_output", call_id: entry.callId, output: JSON.stringify(entry.output) },
      ];
  }
}

function toParameters(schema: z.ZodType): Record<string, unknown> {
  const { $schema: _, ...parameters } = z.toJSONSchema(schema);
  return parameters;
}

/** El modelo a veces devuelve varios mensajes seguidos, incluso repetidos. */
function joinMessages(output: OpenAI.Responses.ResponseOutputItem[]): string {
  const texts = output
    .filter((item) => item.type === "message")
    .map((item) => item.content.map((part) => (part.type === "output_text" ? part.text : "")).join("").trim());
  return [...new Set(texts)].filter(Boolean).join("\n");
}

let client: OpenAI | undefined;

export const callLlm: Llm = async ({ systemPrompt, transcript, tools, output }) => {
  try {
    client ??= new OpenAI({ timeout: TIMEOUT_MS, maxRetries: 1 });
    const response = await client.responses.create({
      model: process.env.LLM_MODEL || "gpt-6-luna",
      instructions: systemPrompt,
      input: transcript.flatMap(toInput),
      ...(tools.length > 0 && {
        tools: tools.map((tool) => ({
          type: "function" as const,
          name: tool.name,
          description: tool.description,
          parameters: toParameters(tool.schema),
          strict: true,
        })),
        parallel_tool_calls: false,
      }),
      ...(output && {
        text: {
          format: {
            type: "json_schema" as const,
            name: output.name,
            schema: toParameters(output.schema),
            strict: true,
          },
        },
      }),
      reasoning: { effort: "none" },
      max_output_tokens: MAX_OUTPUT_TOKENS,
      store: false,
    });
    return {
      text: joinMessages(response.output),
      toolCalls: response.output
        .filter((item) => item.type === "function_call")
        .map((item) => ({ callId: item.call_id, name: item.name, args: item.arguments })),
      raw: response.output,
      model: response.model,
      usage: {
        inputTokens: response.usage?.input_tokens ?? 0,
        cachedTokens: response.usage?.input_tokens_details?.cached_tokens ?? 0,
        cacheWriteTokens: response.usage?.input_tokens_details?.cache_write_tokens ?? 0,
        outputTokens: response.usage?.output_tokens ?? 0,
      },
    };
  } catch (cause) {
    throw new LlmError("Fallo del proveedor", { cause });
  }
};
